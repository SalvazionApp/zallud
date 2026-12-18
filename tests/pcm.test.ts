import assert from "node:assert/strict";
import test from "node:test";
import { floatToPcm16, resampleLinear } from "../lib/pcm";

test("pcm16 clamps and keeps silence at zero", () => {
  const pcm = floatToPcm16(new Float32Array([0, 1, -1, 2]));
  assert.equal(pcm[0], 0);
  assert.equal(pcm[1], 32767);
  assert.equal(pcm[2], -32768);
  assert.equal(pcm[3], 32767);
});

test("resample halves a 48 kHz buffer into 24 kHz", () => {
  const input = new Float32Array([0, 0.5, 1, 0.5]);
  const output = resampleLinear(input, 48000, 24000);
  assert.equal(output.length, 2);
  assert.ok(output[0] < output[1]);
});

test("resample keeps the same rate as a copy", () => {
  const input = new Float32Array([0.25, 0.5]);
  const output = resampleLinear(input, 24000, 24000);
  assert.deepEqual(Array.from(output), [0.25, 0.5]);
  assert.notEqual(output, input);
});
