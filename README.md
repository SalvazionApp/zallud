# Zallud

Acompañante de voz para adultos mayores, en https://www.zallud.com. La persona toca **Hablar**, Zallud saluda despacio y la conversación queda escrita en letras grandes. Si le pide que recuerde algo, lo guarda.

Zallud acompaña. No es un médico ni un servicio de emergencia.

## Cómo está armado

- **Grok Voice** (`grok-voice-latest`) por WebSocket en `wss://api.grok.com/v1/realtime`. El navegador entra con un token efímero. La llave `XAI_API_KEY` se queda en el servidor.
- **Supabase** guarda la cuenta, el nombre, los recuerdos y el texto de cada llamada. Se puede entrar con Gmail, o con correo y contraseña. El navegador no habla con Supabase. El esquema está en `supabase/schema.sql`.
- El tablero de la familia está en `/cuidado`. La persona mayor comparte un código desde `/account`. El tablero muestra resúmenes, temas, datos dichos, recuerdos y notas de cuidado. Zallud no diagnostica.
- **Vercel** despliega esta app de Next.js.
- **GitHub** guarda este repositorio, separado de Salvazion, Kaenz y Mapucoin.

Sin Supabase, la voz igual funciona: el nombre y los recuerdos quedan en el aparato. Sin la llave de Grok, el botón explica que la voz todavía no está lista.

## Puesta en marcha

1. Crea un proyecto de Supabase solo para Zallud y ejecuta `supabase/schema.sql` en el editor SQL.
2. En Authentication, activa Google y el ingreso con correo y contraseña. La vuelta de Gmail es `https://www.zallud.com/auth/callback`.
3. En Vercel, importa el repositorio y define:

   - `XAI_API_KEY`
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`

4. El micrófono necesita HTTPS. En local, `npm run dev` y abre `http://localhost:3000`. La cuenta está en `/account`. El tablero familiar está en `/cuidado`.

Copia `.env.example` a `.env.local`. No subas `.env.local`.

## Scripts

```bash
npm test
npm run dev
npm run build
```
