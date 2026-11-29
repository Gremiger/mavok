# Mavok

PWA para el teléfono que lleva la ficha de Mavok, un Bárbaro de D&D 5.5e (reglas 2024 / XPHB): ficha, combate, inventario, notas, enciclopedia y ajustes.

- **Sin backend:** todo se guarda en el LocalStorage del navegador. Backup opcional en Google Drive y export/import en JSON desde Ajustes.
- **Funciona sin conexión:** un service worker guarda la app, los dados 3D y las fuentes después de la primera visita.
- **Reglas desde 5etools:** los datos de `src/data/` se extraen de `../dnd/5etools-src` (solo XPHB/XDMG) con `npx tsx scripts/extract-5etools.ts`.

## Desarrollo

```bash
npm install
npm run dev          # servidor de desarrollo en http://localhost:3000
npm run build        # export estático a out/ (regenera public/sw.js antes)
npm run lint
npm test
```

Antes de commitear: `npx tsc --noEmit && npm run build && npm run lint && npm test`.

Google Drive necesita `NEXT_PUBLIC_GOOGLE_CLIENT_ID` en `.env.local`; sin esa variable, la app funciona igual y Ajustes avisa que falta configurarla.

## Deploy

Export estático en Vercel: cada push a `main` despliega. `vercel.json` sirve `sw.js` sin caché para que las actualizaciones lleguen.

**No cambiar de dominio a la ligera:** LocalStorage es por origen, así que en un dominio nuevo cada teléfono arranca sin sus datos. Antes de cualquier mudanza, exportá o hacé backup en Drive desde cada dispositivo.

Las guías para trabajar en el código (arquitectura, migraciones, reglas de hooks) están en [`CLAUDE.md`](CLAUDE.md).
