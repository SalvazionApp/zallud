# Zallud

Acompañante de voz para adultos mayores. La persona toca **Hablar**, Zallud saluda despacio y la conversación queda escrita en letras grandes. Si le pide que recuerde algo, lo guarda.

Zallud acompaña. No es un médico ni un servicio de emergencia.

## Cómo está armado

- **Grok Voice** (`grok-voice-latest`) por WebSocket en `wss://api.grok.com/v1/realtime`. El navegador entra con un token efímero. La llave `XAI_API_KEY` se queda en el servidor.
- **Supabase** guarda el nombre, los recuerdos y el texto de cada llamada. El navegador no habla con Supabase. El esquema está en `supabase/schema.sql`.
- **Vercel** despliega esta app de Next.js.
- **GitHub** guarda este repositorio, separado de Salvazion, Kaenz y Mapucoin.

Sin Supabase, la voz igual funciona: el nombre y los recuerdos quedan en el aparato. Sin la llave de Grok, el botón explica que la voz todavía no está lista.

## Puesta en marcha

1. Crea un proyecto de Supabase solo para Zallud y ejecuta `supabase/schema.sql` en el editor SQL.
2. En Vercel, importa el repositorio y define:

   - `XAI_API_KEY`
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`

3. El micrófono necesita HTTPS. En local, `npm run dev` y abre `http://localhost:3000`.

Copia `.env.example` a `.env.local`. No subas `.env.local`.

## Scripts

```bash
npm test
npm run dev
npm run build
```
