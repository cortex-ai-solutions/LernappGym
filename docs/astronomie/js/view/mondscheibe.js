// Der Mond, wie man ihn von der Erde aus sieht (Canvas, ohne three.js): Mondkarte, Licht der Sonne (Phase) und
// Erdschatten Punkt für Punkt in km (Halbschatten kaum merklich, Kernschatten kupferrot). Norden der Erdbahn oben.
import { zuThree, erdLage, skalar } from './geometrie.js';

const N = 240; // Rechenauflösung, die Darstellung skaliert per CSS
const glatt = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const norm = (v) => { const l = Math.hypot(v.x, v.y, v.z); return { x: v.x / l, y: v.y / l, z: v.z / l }; };
const kreuz = (a, b) => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });

export async function erstelleMondscheibe(canvas, bildUrl) {
  canvas.width = canvas.height = N;
  const ctx = canvas.getContext('2d');
  const bild = new Image();
  bild.src = bildUrl;
  await bild.decode();
  const TW = 1024, TH = 512;
  const tc = document.createElement('canvas');
  tc.width = TW; tc.height = TH;
  const tctx = tc.getContext('2d');
  tctx.drawImage(bild, 0, 0, TW, TH);
  const karte = tctx.getImageData(0, 0, TW, TH).data;
  const ausgabe = ctx.createImageData(N, N);
  const px = ausgabe.data;

  return {
    // mondKm, sonne (Einheitsvektor), schatten: schattenGeometrie – alles Ekliptik aus core/
    zeige({ mondKm, sonne, schatten }) {
      const d = norm(zuThree(mondKm));
      const Y = { x: 0, y: 1, z: 0 };
      const dY = skalar(d, Y);
      const u = norm({ x: Y.x - d.x * dY, y: Y.y - d.y * dY, z: Y.z - d.z * dY });
      const r = kreuz(d, u);
      const e = { x: -d.x, y: -d.y, z: -d.z };
      const R = erdLage(Y, e, 0).matrix; // dieselbe Lage wie die 3D-Kugel: Vorderseite zur Erde
      const s = zuThree(sonne), a = zuThree(schatten.achse), q = zuThree(schatten.senkrecht);
      const { kern, halb, mondradius: RM } = schatten;
      const hinter = schatten.along > 0;
      for (let j = 0; j < N; j++) {
        const y = 1 - ((j + 0.5) / N) * 2;
        for (let i = 0; i < N; i++) {
          const x = ((i + 0.5) / N) * 2 - 1;
          const rr = x * x + y * y, o = (j * N + i) * 4;
          if (rr > 1.02) { px[o + 3] = 0; continue; }
          const z = Math.sqrt(Math.max(0, 1 - rr));
          const P = { x: r.x * x + u.x * y + e.x * z, y: r.y * x + u.y * y + e.y * z, z: r.z * x + u.z * y + e.z * z };
          // Mondkarte: Punkt in Mondkoordinaten (Rᵀ·P), dann Breite/Länge wie geometrie.js erdfest
          const lx = R[0][0] * P.x + R[1][0] * P.y + R[2][0] * P.z;
          const ly = R[0][1] * P.x + R[1][1] * P.y + R[2][1] * P.z;
          const lz = R[0][2] * P.x + R[1][2] * P.y + R[2][2] * P.z;
          const lat = Math.asin(Math.max(-1, Math.min(1, ly))), lon = Math.atan2(-lz, lx);
          const tu = Math.min(TW - 1, Math.floor((lon / (2 * Math.PI) + 0.5) * TW));
          const tv = Math.min(TH - 1, Math.floor((0.5 - lat / Math.PI) * TH));
          const t = (tv * TW + tu) * 4;
          let cr = karte[t] / 255, cg = karte[t + 1] / 255, cb = karte[t + 2] / 255;
          const licht = P.x * s.x + P.y * s.y + P.z * s.z;
          const hell = glatt(-0.03, 0.06, licht) * (0.6 + 0.4 * Math.max(licht, 0)) + 0.035;
          let fr = cr * hell, fg = cg * hell, fb = cb * hell;
          if (hinter) {
            const dp = a.x * P.x + a.y * P.y + a.z * P.z;
            const abstand = Math.hypot(q.x + (P.x - a.x * dp) * RM, q.y + (P.y - a.y * dp) * RM, q.z + (P.z - a.z * dp) * RM);
            const imKern = 1 - glatt(kern - 180, kern + 180, abstand);
            const halbDunkel = 1 - 0.3 * (1 - glatt(kern, halb, abstand));
            const grau = (cr + cg + cb) / 3;
            fr = fr * halbDunkel * (1 - imKern) + grau * 0.62 * 0.8 * imKern;
            fg = fg * halbDunkel * (1 - imKern) + grau * 0.25 * 0.8 * imKern;
            fb = fb * halbDunkel * (1 - imKern) + grau * 0.12 * 0.8 * imKern;
          }
          px[o] = Math.min(255, fr * 255); px[o + 1] = Math.min(255, fg * 255); px[o + 2] = Math.min(255, fb * 255);
          px[o + 3] = rr > 1 ? Math.max(0, 255 * (1 - (Math.sqrt(rr) - 1) * N / 2)) : 255; // weicher Rand
        }
      }
      ctx.putImageData(ausgabe, 0, 0);
    },
  };
}
