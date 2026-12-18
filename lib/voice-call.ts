import { floatToPcm16, resampleLinear } from "./pcm";
import { SAMPLE_RATE } from "./voice-session";

export type VoiceSessionPayload = {
  token: string;
  url: string;
  session: Record<string, unknown>;
};

type ServerEvent = {
  type?: string;
  delta?: string;
  transcript?: string;
  name?: string;
  call_id?: string;
  arguments?: unknown;
};

type VoiceCallOptions = {
  onPhase: (phase: "listening" | "speaking") => void;
  onUserText: (text: string, final: boolean) => void;
  onAssistantText: (text: string, final: boolean) => void;
  onUnexpectedClose: () => void;
  saveMemory: (text: string) => Promise<boolean>;
};

function pcm16ToBase64(samples: Int16Array): string {
  const bytes = new Uint8Array(samples.buffer, samples.byteOffset, samples.byteLength);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

function base64ToPcm16(value: string): Int16Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  const length = bytes.byteLength - (bytes.byteLength % 2);
  const aligned = new ArrayBuffer(length);
  new Uint8Array(aligned).set(bytes.subarray(0, length));
  return new Int16Array(aligned);
}

function readArgs(raw: unknown): Record<string, unknown> {
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw) as unknown;
      return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }
  if (raw && typeof raw === "object") return raw as Record<string, unknown>;
  return {};
}

class PcmPlayer {
  private nextTime = 0;
  private sources: AudioBufferSourceNode[] = [];
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private ctx: AudioContext,
    private onDrain: () => void,
  ) {}

  enqueue(pcm: Int16Array) {
    if (pcm.length === 0) return;
    const buffer = this.ctx.createBuffer(1, pcm.length, SAMPLE_RATE);
    const channel = buffer.getChannelData(0);
    for (let i = 0; i < pcm.length; i++) channel[i] = (pcm[i] || 0) / 32768;
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(this.ctx.destination);
    source.onended = () => {
      this.sources = this.sources.filter((item) => item !== source);
    };
    const now = this.ctx.currentTime;
    if (this.nextTime < now + 0.02) this.nextTime = now + 0.05;
    source.start(this.nextTime);
    this.nextTime += buffer.duration;
    this.sources.push(source);
    this.armDrain();
  }

  private armDrain() {
    if (this.timer) clearTimeout(this.timer);
    const ms = Math.max(0, (this.nextTime - this.ctx.currentTime) * 1000) + 80;
    this.timer = setTimeout(() => this.onDrain(), ms);
  }

  stop() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    for (const source of this.sources) {
      try {
        source.stop();
      } catch {
        /* already ended */
      }
    }
    this.sources = [];
    this.nextTime = 0;
  }
}

export class VoiceCall {
  private ws: WebSocket | null = null;
  private processor: ScriptProcessorNode | null = null;
  private mute: GainNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private player: PcmPlayer | null = null;
  private sendMic = true;
  private dropAudio = false;
  private localStop = false;
  private assistant = "";
  private greeted = false;
  private greetTimer: ReturnType<typeof setTimeout> | null = null;
  private continueTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(private options: VoiceCallOptions) {}

  start(audioCtx: AudioContext, stream: MediaStream, payload: VoiceSessionPayload) {
    this.player = new PcmPlayer(audioCtx, () => {
      if (this.localStop) return;
      this.sendMic = true;
      this.options.onPhase("listening");
    });

    const source = audioCtx.createMediaStreamSource(stream);
    const processor = audioCtx.createScriptProcessor(4096, 1, 1);
    const mute = audioCtx.createGain();
    mute.gain.value = 0;
    source.connect(processor);
    processor.connect(mute);
    mute.connect(audioCtx.destination);
    this.source = source;
    this.processor = processor;
    this.mute = mute;

    processor.onaudioprocess = (event) => {
      if (!this.sendMic || this.ws?.readyState !== WebSocket.OPEN) return;
      const input = event.inputBuffer.getChannelData(0);
      const pcm = floatToPcm16(resampleLinear(input, audioCtx.sampleRate, SAMPLE_RATE));
      if (pcm.length === 0) return;
      this.send({ type: "input_audio_buffer.append", audio: pcm16ToBase64(pcm) });
    };

    const ws = new WebSocket(payload.url, [`xai-client-secret.${payload.token}`]);
    this.ws = ws;
    ws.onopen = () => {
      this.send({ type: "session.update", session: payload.session });
      this.greetTimer = setTimeout(() => this.greet(), 1500);
    };
    ws.onmessage = (message) => {
      if (typeof message.data !== "string") return;
      let event: ServerEvent;
      try {
        event = JSON.parse(message.data) as ServerEvent;
      } catch {
        return;
      }
      this.onEvent(event);
    };
    ws.onerror = () => {
      if (!this.localStop) this.options.onUnexpectedClose();
    };
    ws.onclose = () => {
      if (!this.localStop) this.options.onUnexpectedClose();
    };
  }

  interrupt() {
    this.player?.stop();
    this.dropAudio = true;
    this.sendMic = true;
    this.send({ type: "response.cancel" });
    this.options.onPhase("listening");
  }

  sendText(text: string) {
    this.player?.stop();
    this.dropAudio = true;
    this.sendMic = true;
    this.send({ type: "response.cancel" });
    this.send({
      type: "conversation.item.create",
      item: {
        type: "message",
        role: "user",
        content: [{ type: "input_text", text }],
      },
    });
    this.send({ type: "response.create" });
  }

  stop() {
    this.localStop = true;
    this.sendMic = false;
    if (this.greetTimer) clearTimeout(this.greetTimer);
    if (this.continueTimer) clearTimeout(this.continueTimer);
    this.processor?.disconnect();
    this.mute?.disconnect();
    this.source?.disconnect();
    this.player?.stop();
    this.ws?.close();
  }

  private send(body: unknown) {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(body));
  }

  private greet() {
    if (this.greeted || this.localStop) return;
    this.greeted = true;
    if (this.greetTimer) clearTimeout(this.greetTimer);
    this.greetTimer = null;
    this.send({
      type: "conversation.item.create",
      item: {
        type: "message",
        role: "user",
        content: [
          {
            type: "input_text",
            text: "Acabo de entrar. Salúdame en una frase corta y pregúntame cómo estoy.",
          },
        ],
      },
    });
    this.send({ type: "response.create" });
  }

  private scheduleContinue() {
    if (this.continueTimer) clearTimeout(this.continueTimer);
    this.continueTimer = setTimeout(() => {
      this.send({ type: "response.create" });
    }, 40);
  }

  private async finishTool(event: ServerEvent) {
    if (!event.call_id) return;
    const args = readArgs(event.arguments);
    let ok = false;
    if (event.name === "guardar_recuerdo" && typeof args.texto === "string") {
      ok = await this.options.saveMemory(args.texto);
    }
    this.send({
      type: "conversation.item.create",
      item: {
        type: "function_call_output",
        call_id: event.call_id,
        output: JSON.stringify({ ok }),
      },
    });
    this.scheduleContinue();
  }

  private onEvent(event: ServerEvent) {
    switch (event.type) {
      case "session.updated":
        this.greet();
        break;
      case "input_audio_buffer.speech_started":
        this.player?.stop();
        this.dropAudio = true;
        this.sendMic = true;
        this.options.onPhase("listening");
        break;
      case "response.created":
        this.dropAudio = false;
        this.assistant = "";
        this.options.onPhase("speaking");
        break;
      case "response.output_audio.delta":
      case "response.audio.delta":
        if (this.dropAudio || typeof event.delta !== "string" || !event.delta) break;
        this.sendMic = false;
        this.player?.enqueue(base64ToPcm16(event.delta));
        this.options.onPhase("speaking");
        break;
      case "response.output_audio_transcript.delta":
      case "response.audio_transcript.delta":
        this.assistant += event.delta || "";
        if (this.assistant.trim()) this.options.onAssistantText(this.assistant, false);
        break;
      case "response.output_audio_transcript.done":
        if (event.transcript) this.assistant = event.transcript;
        if (this.assistant.trim()) this.options.onAssistantText(this.assistant, true);
        this.assistant = "";
        break;
      case "conversation.item.input_audio_transcription.updated":
        if (event.transcript) this.options.onUserText(event.transcript, false);
        break;
      case "conversation.item.input_audio_transcription.completed":
        if (event.transcript) this.options.onUserText(event.transcript, true);
        break;
      case "response.function_call_arguments.done":
        void this.finishTool(event);
        break;
      case "response.done":
        break;
      default:
        break;
    }
  }
}
