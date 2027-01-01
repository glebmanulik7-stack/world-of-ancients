// Программный рендер персонажей в PNG без браузера: node tools/preview.js <раса> <пол> <head|body> <файл>
const vm = require('vm'), fs = require('fs'), zlib = require('zlib'), path = require('path');
global.window = global;
for (const f of ['data', 'mesh', 'hair', 'model', 'options'])
  vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../src/character', f + '.js'), 'utf8'), { filename: f });
const [race, gender, mode = 'head', out = 'preview.png', vary = 'style'] = process.argv.slice(2);
const list = { style: WOA.characters[race][gender], face: WOA.characters[race].faces, tattoo: WOA.tattoos, scar: WOA.scars }[vary];
const cw = mode === 'head' ? 300 : 260, ch = mode === 'head' ? 380 : 620, cols = 5;
const W = cw * cols, H = ch * Math.ceil(list.length / cols);
const img = Buffer.alloc(W * H * 3, 46), zb = new Float32Array(W * H).fill(-1e9);
list.forEach((_, n) => {
  const look = WOA.normalize({ race, gender, [vary]: n });
  if (vary !== 'style') look.style = race === 'dwarf' ? 0 : 1;
  const m = WOA.buildCharacter(race, gender, look.style, look);
  const pal = WOA.palette(race, look);
  const yaw = -.35, scale = mode === 'head' ? 92 : 68, cy = mode === 'head' ? -.75 : (m.floor + 1.4) / 2;
  const ox = (n % cols) * cw, oy = Math.floor(n / cols) * ch;
  for (const [key, p] of Object.entries(m.parts)) {
    const col = [1, 3, 5].map(i => parseInt(pal[key.split('|')[1]].slice(i, i + 2), 16));
    const v = [];
    for (let i = 0; i < p.pos.length; i += 3) {
      const x = p.pos[i], y = p.pos[i + 1], z = p.pos[i + 2];
      v.push([cw / 2 + (x * Math.cos(yaw) + z * Math.sin(yaw)) * scale, ch / 2 - (y - cy) * scale, -x * Math.sin(yaw) + z * Math.cos(yaw)]);
    }
    for (let i = 0; i < p.idx.length; i += 3) {
      const [a, b, c] = [v[p.idx[i]], v[p.idx[i + 1]], v[p.idx[i + 2]]];
      const ux = b[0] - a[0], uy = -(b[1] - a[1]), uz = (b[2] - a[2]) * scale;
      const wx = c[0] - a[0], wy = -(c[1] - a[1]), wz = (c[2] - a[2]) * scale;
      let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
      const l = Math.hypot(nx, ny, nz); if (!l) continue;
      if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
      const light = .45 + .65 * Math.max(0, (-.4 * nx + .55 * ny + .73 * nz) / l);
      const den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (!den) continue;
      for (let y = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))); y <= Math.min(ch - 1, Math.max(a[1], b[1], c[1])); y++)
        for (let x = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))); x <= Math.min(cw - 1, Math.max(a[0], b[0], c[0])); x++) {
          const s = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / den;
          const t = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / den;
          if (s < -.001 || t < -.001 || s + t > 1.001) continue;
          const z = s * a[2] + t * b[2] + (1 - s - t) * c[2], k = (oy + y) * W + ox + x;
          if (z <= zb[k]) continue;
          zb[k] = z;
          for (let q = 0; q < 3; q++) img[k * 3 + q] = Math.min(255, col[q] * light);
        }
    }
  }
});
const crc = b => { let c = ~0; for (const x of b) { c ^= x; for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); } return ~c >>> 0; };
const chunk = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4); d.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + d.length)), 8 + d.length); return b; };
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
const raw = Buffer.alloc((W * 3 + 1) * H);
for (let y = 0; y < H; y++) img.copy(raw, y * (W * 3 + 1) + 1, y * W * 3, (y + 1) * W * 3);
fs.writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
