// deck-lib: Figma Plugin API builder for a 1920x1080 portfolio deck. Paste the whole file at the top of a use_figma call,
// set PAGE_ID and FAM, then define ICONS (only the names you use, markup from icons.json) and IMGS ({ name: [imageHash, w, h] }),
// build or edit slides, call done(), and return { created, warn }. Read references/figma.md first.
// Type scale lives in the V4/* text styles (IBM Plex Sans KR). Colours are the v4/* variables.
const PAGE_ID = "<PAGE_ID>"; // the deck page in your file
const page = await figma.getNodeByIdAsync(PAGE_ID); if (!page || page.type !== 'PAGE') return { error: 'no page' };
await figma.setCurrentPageAsync(page);
const FAM = 'IBM Plex Sans KR'; // one family; the V4/* text styles must use it
await Promise.all(['Regular', 'Medium', 'SemiBold'].map(style => figma.loadFontAsync({ family: FAM, style })));
const V = {}; for (const v of await figma.variables.getLocalVariablesAsync()) if (v.name.indexOf('v4/') === 0) V[v.name.slice(3)] = v;
const S = {}; for (const s of await figma.getLocalTextStylesAsync()) if (s.name.indexOf('V4/') === 0) S[s.name.slice(3)] = s;
// opacity must be on the paint BEFORE binding: Object.assign onto a bound paint silently drops it (found 2026-11-28)
const P = (n, o) => figma.variables.setBoundVariableForPaint({ type: 'SOLID', color: { r: 0, g: 0, b: 0 }, opacity: o === undefined ? 1 : o }, 'color', V[n]);
const created = []; const MEAS = {}; const WC = {}; const warn = [];
async function ww(style, word) { const k = style + '|' + word; if (WC[k] !== undefined) return WC[k]; let mm = MEAS[style]; if (!mm) { mm = figma.createText(); await mm.setTextStyleIdAsync(S[style].id); MEAS[style] = mm; } mm.characters = word; return (WC[k] = mm.width); }
// keep-all Korean wrapping: hard line breaks at word boundaries, never inside a word
async function wrapStr(src, style, maxW, k) {
  if (src.indexOf(' ') < 0) return src; const lim = maxW * (k || 0.985); const sp = (await ww(style, '가 가')) - 2 * (await ww(style, '가')); const out = [];
  for (const para of src.split('\n')) { const words = para.split(' '); const lines = []; let cur = [words[0]], cw = await ww(style, words[0]);
    for (let i = 1; i < words.length; i++) { const w1 = await ww(style, words[i]); if (cw + sp + w1 <= lim) { cur.push(words[i]); cw += sp + w1; } else { lines.push(cur); cur = [words[i]]; cw = w1; } }
    lines.push(cur);
    if (lines.length > 1) { const a = lines[lines.length - 2], b = lines[lines.length - 1]; if (b.length === 1 && a.length >= 3) b.unshift(a.pop()); }
    out.push(lines.map(l => l.join(' ')).join('\n')); }
  return out.join('\n'); }
const LH = st => S[st].fontSize * S[st].lineHeight.value / 100;
// T: text node. **bold** and [[accent]] markers. o: {x,y | rx,y | cx,y, w | fill, c, align, link, ac}
// Order matters: characters first, then resize, then append, then wrap (see NOTES for the bugs this avoids).
async function T(parent, str, style, o = {}) {
  const t = figma.createText(); await t.setTextStyleIdAsync(S[style].id);
  const segs = []; let plain = ''; const re = /\*\*(.+?)\*\*|\[\[(.+?)\]\]/gs; let last = 0, m;
  while ((m = re.exec(str))) { plain += str.slice(last, m.index); const s = plain.length; plain += (m[1] || m[2]); segs.push([s, plain.length, m[1] ? 'b' : 'a']); last = re.lastIndex; }
  plain += str.slice(last); t.characters = plain;
  if (o.w) { t.resize(o.w, t.height); t.textAutoResize = 'HEIGHT'; }
  if (parent) { parent.appendChild(t); if (o.fill) { t.textAutoResize = 'HEIGHT'; t.layoutSizingHorizontal = 'FILL'; } }
  const W = o.w || (o.fill ? t.width : 0);
  if (W) { let k = 0.985, txt = await wrapStr(plain, style, W, k); if (txt !== plain) t.characters = txt;
    while (t.height > txt.split('\n').length * LH(style) + 2 && k > 0.88 && plain.indexOf(' ') >= 0) { k -= 0.03; txt = await wrapStr(plain, style, W, k); t.characters = txt; } }
  t.fills = [P(o.c || 'ink')]; if (o.align) t.textAlignHorizontal = o.align;
  for (const [s, e, kind] of segs) { if (kind === 'b') t.setRangeFontName(s, e, { family: FAM, style: 'SemiBold' }); else t.setRangeFills(s, e, [P(o.ac || 'accent-text')]); }
  if (o.link) { t.hyperlink = { type: 'URL', value: o.link }; t.textDecoration = 'UNDERLINE'; }
  if (parent) { if (o.x !== undefined) { t.x = o.x; t.y = o.y; } if (o.rx !== undefined) { t.x = o.rx - t.width; t.y = o.y; } if (o.cx !== undefined) { t.x = Math.round(o.cx - t.width / 2); t.y = o.y; }
    if (parent.layoutMode === 'HORIZONTAL' && parent.counterAxisAlignItems === 'BASELINE') { parent.counterAxisAlignItems = 'MIN'; parent.counterAxisAlignItems = 'BASELINE'; } }
  return t; }
function AL(parent, dir, o = {}) {
  const f = figma.createAutoLayout(dir === 'H' ? 'HORIZONTAL' : 'VERTICAL'); f.name = o.name || (dir === 'H' ? 'row' : 'stack'); f.itemSpacing = o.gap || 0; f.fills = o.bg ? [P(o.bg)] : [];
  if (o.pad !== undefined) { const p = Array.isArray(o.pad) ? o.pad : [o.pad, o.pad, o.pad, o.pad]; f.paddingTop = p[0]; f.paddingRight = p[1]; f.paddingBottom = p[2]; f.paddingLeft = p[3]; }
  if (o.w || o.h) { f.resize(o.w || 100, o.h || 100); if (dir === 'H') { f.primaryAxisSizingMode = o.w ? 'FIXED' : 'AUTO'; f.counterAxisSizingMode = o.h ? 'FIXED' : 'AUTO'; } else { f.primaryAxisSizingMode = o.h ? 'FIXED' : 'AUTO'; f.counterAxisSizingMode = o.w ? 'FIXED' : 'AUTO'; } }
  if (o.align) f.counterAxisAlignItems = o.align; if (o.justify) f.primaryAxisAlignItems = o.justify;
  if (o.stroke) { f.strokes = [P(o.stroke, o.so)]; f.strokeAlign = 'INSIDE'; const s = o.sides || [1, 1, 1, 1]; f.strokeTopWeight = s[0]; f.strokeRightWeight = s[1]; f.strokeBottomWeight = s[2]; f.strokeLeftWeight = s[3]; if (o.dash) f.dashPattern = o.dash; }
  if (o.r) f.cornerRadius = o.r;
  if (parent) { parent.appendChild(f); if (o.x !== undefined) { f.x = o.x; f.y = o.y; } if (o.fillW) f.layoutSizingHorizontal = 'FILL'; }
  return f; }
function R(parent, o) { const r = figma.createRectangle(); r.resize(Math.max(o.w, 0.01), Math.max(o.h, 0.01)); r.fills = o.fill ? [P(o.fill, o.fo)] : []; if (o.r) r.cornerRadius = o.r; r.name = o.name || 'rule'; parent.appendChild(r); r.x = o.x || 0; r.y = o.y || 0; return r; }
const HL = (p, x, y, w, c, h, fo) => R(p, { x, y, w, h: h || 1, fill: c || 'line', fo });
const hx = c => '#' + [c.r, c.g, c.b].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
const CM = { '#111111': 'ink', '#555555': 'ink-2', '#777777': 'ink-3', '#CCCCCC': 'line', '#0E6B62': 'accent', '#FFFFFF': 'bg' };
function SVG(parent, w, h, body, o = {}) {
  const n = figma.createNodeFromSvg('<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" fill="none" xmlns="http://www.w3.org/2000/svg">' + body + '</svg>');
  n.name = o.name || 'vector'; n.clipsContent = false;
  for (const x of n.findAll(() => true)) for (const k of ['fills', 'strokes']) if (k in x && Array.isArray(x[k]) && x[k].length) x[k] = x[k].map(p => (p.type === 'SOLID' && CM[hx(p.color)]) ? P(CM[hx(p.color)]) : p);
  if (parent) { parent.appendChild(n); if (o.x !== undefined) { n.x = o.x; n.y = o.y; } }
  return n; }
const HEAD = (x1, y1, x2, y2, c) => { const a = Math.atan2(y2 - y1, x2 - x1), s = 9; const q = d => (x2 - s * Math.cos(a - d)).toFixed(1) + ' ' + (y2 - s * Math.sin(a - d)).toFixed(1); return '<path d="M' + q(0.5) + 'L' + x2 + ' ' + y2 + 'L' + q(-0.5) + '" stroke="' + (c || '#555555') + '" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>'; };
function elbow(par, pts, o = {}) { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); const minx = Math.min(...xs) - 12, miny = Math.min(...ys) - 12; const w = Math.max(...xs) - minx + 12, h = Math.max(...ys) - miny + 12; const q = pts.map(p => [p[0] - minx, p[1] - miny]); const n = q.length; const body = '<path d="M' + q.map(p => p.join(' ')).join('L') + '" stroke="' + (o.c || '#555555') + '" stroke-width="1.75" stroke-linejoin="round"' + (o.dash ? ' stroke-dasharray="6 5"' : '') + '/>' + (o.nohead ? '' : HEAD(q[n - 2][0], q[n - 2][1], q[n - 1][0], q[n - 1][1], o.c)); return SVG(par, w, h, body, { x: minx, y: miny, name: 'connector' }); }
function conn(par, a, b, o = {}) { const g = o.pad === undefined ? 7 : o.pad; return elbow(par, [[a.x + a.width + g, a.y + a.height / 2], [b.x - g, b.y + b.height / 2]], o); }
// ICON: Lucide markup from ICONS[name] (24 viewBox), stroke bound to a colour variable
function ICON(parent, name, size, color) { const n = figma.createNodeFromSvg('<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="#111111" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">' + ICONS[name].replace(/currentColor/g, '#111111') + '</svg>'); n.name = 'icon/' + name; for (const x of n.findAll(() => true)) { if ('strokes' in x && x.strokes.length) x.strokes = [P(color || 'ink-2')]; if ('fills' in x && Array.isArray(x.fills) && x.fills.length && x.type !== 'FRAME') x.fills = [P(color || 'ink-2')]; } if (parent) parent.appendChild(n); return n; }
// node kinds: base (gray step), tint (step done by a person), focus (the page's focal step), line, ghost (dashed)
async function node(par, x, y, w, title, note, kind, o = {}) {
  const st = { base: { bg: 'surface' }, focus: { bg: 'accent' }, tint: { bg: 'accent-soft' }, line: { bg: 'bg', stroke: 'line' }, ghost: { stroke: 'ink-3', dash: [6, 5] } }[kind || 'base']; const on = kind === 'focus';
  const f = AL(par, 'V', Object.assign({ x, y, w, gap: o.gap || 10, pad: o.pad || [24, 26, 26, 26], r: 6, name: title.replace(/\n/g, ' ') }, st));
  if (o.icon) { const hr = AL(f, 'H', { gap: 12, align: 'CENTER', fillW: true, name: 'head' }); ICON(hr, o.icon, o.is || 26, on ? 'on-accent' : (kind === 'tint' ? 'accent-text' : 'ink-2')); await T(hr, title, o.ts || 'Label/L', { c: on ? 'on-accent' : 'ink' }); }
  else await T(f, title, o.ts || 'Label/L', { fill: true, c: on ? 'on-accent' : 'ink' });
  if (note) await T(f, note, o.ns || 'Body/S', { fill: true, c: on ? 'on-accent' : 'ink-2' });
  if (o.tag) await T(f, o.tag, 'Label/M', { fill: true, c: on ? 'on-accent' : (kind === 'tint' ? 'accent-text' : 'ink-3') });
  return f; }
// outline: dashed group frame behind nodes
function outline(par, x, y, w, h, name) { const r = R(par, { x, y, w, h, r: 10, name: name || '묶음' }); r.strokes = [P('ink-3')]; r.strokeWeight = 1.5; r.dashPattern = [6, 5]; par.insertChild(0, r); return r; }
const eqH = (ns, hh) => { const mh = Math.max(hh || 0, ...ns.map(n => n.height)); for (const n of ns) { n.resize(n.width, mh); n.primaryAxisSizingMode = 'FIXED'; } return mh; };
// flow: evenly spaced row of nodes with arrows. items: [title, note, kind, icon]
async function flow(par, y, items, o = {}) { const x0 = o.x || 0, W = o.w || par.width, gp = o.gap || 44, n = items.length, w = Math.floor((W - gp * (n - 1)) / n); const ns = []; for (let i = 0; i < n; i++) { const d = items[i]; ns.push(await node(par, x0 + i * (w + gp), y, w, d[0], d[1], d[2], Object.assign({ icon: d[3] }, o.node || {}))); } eqH(ns, o.h); if (!o.noarrow) for (let i = 0; i < n - 1; i++) conn(par, ns[i], ns[i + 1]); return ns; }
function IMG(parent, key, o = {}) { const d = IMGS[key]; const f = figma.createFrame(); f.name = 'img/' + key; let w = o.w, h = o.h; if (!h) h = Math.round(w * d[2] / d[1]); if (!w) w = Math.round(h * d[1] / d[2]); f.resize(w, h); f.fills = [{ type: 'IMAGE', imageHash: d[0], scaleMode: 'FILL' }]; f.strokes = [o.zoom ? P('accent') : (o.deep ? P('on-deep', 0.25) : P('line'))]; f.strokeWeight = o.zoom ? 2 : 1; f.strokeAlign = 'INSIDE'; f.cornerRadius = 4; if (parent) { parent.appendChild(f); if (o.x !== undefined) { f.x = o.x; f.y = o.y; } } return f; }
// slide: o = { sec, row, i, bg ('accent-deep' for cover / openers / closing), foot: [project, section] }
async function slide(no, name, o = {}) {
  let sec = page.children.find(n => n.type === 'SECTION' && n.name === o.sec);
  if (!sec) { sec = figma.createSection(); sec.name = o.sec; page.appendChild(sec); sec.x = 0; sec.y = (o.row || 0) * 1560; sec.resizeWithoutConstraints(2160, 1400); }
  const pre = name.slice(0, 3); for (const old of sec.children.filter(n => n.name.slice(0, 3) === pre)) old.remove();
  const f = figma.createFrame(); f.name = name; f.resize(1920, 1080); f.clipsContent = true; f.fills = [P(o.bg || 'bg')];
  sec.appendChild(f); f.x = 120 + o.i * 2040; f.y = 200; sec.resizeWithoutConstraints(Math.max(sec.width, f.x + 1920 + 120), 1400);
  const deep = o.bg === 'accent-deep';
  if (o.foot) { HL(f, 96, 1004, 1728, deep ? 'on-deep' : 'line', 1, deep ? 0.24 : undefined); await T(f, o.foot[0] + (o.foot[1] ? '  ·  ' + o.foot[1] : ''), 'Label/S', { x: 96, y: 1022, c: deep ? 'on-deep-2' : 'ink-3' }); (await T(f, String(no).padStart(2, '0'), 'Label/S', { rx: 1824, y: 1022, c: deep ? 'on-deep-2' : 'ink-3' })).name = 'pageno'; }
  created.push(f.id); return f; }
// head: standard content-page header (title left, lead right). Returns the y where the body starts.
async function head(f, title, lead) { const t = await T(f, title, 'Heading/2', { x: 96, y: 84 }); let b = t.y + t.height; if (lead) { const l = await T(f, lead, 'Body/M', { x: 972, y: 98, w: 852 }); b = Math.max(b, l.y + l.height); } return b + 56; }
// B / fit / spread: build each body block in its own frame (local coordinates), then distribute blocks between top and 956
function B(f, o = {}) { const b = figma.createFrame(); b.name = o.name || 'block'; b.fills = []; b.clipsContent = false; b.resize(o.w || 1728, 10); f.appendChild(b); b.x = o.x === undefined ? 96 : o.x; b.y = o.y || 0; return b; }
const fit = b => { let m = 0; for (const c of b.children) m = Math.max(m, c.y + c.height); b.resize(b.width, Math.max(m, 1)); return b; };
function spread(f, bs, top, bottom) { for (const b of bs) fit(b); const tot = bs.reduce((a, b) => a + b.height, 0); const free = bottom - top - tot; const gap = bs.length > 1 ? free / (bs.length - 1) : 0; let y = bs.length > 1 ? top : top + free / 2; for (const b of bs) { b.y = Math.round(y); y += b.height + gap; } if (free < 0 || gap > 100 || (bs.length === 1 && free > 110) || (bs.length > 1 && gap < 36)) warn.push([f.name.slice(0, 2), 'free', Math.round(free), 'gap', Math.round(gap)]); return gap; }
// table: o = { gap, px, py, styles, colors, hi (row index with soft-teal band), deep }. Cell: string | [text, style, color] | { stack: [[text, style, color], …] }
async function table(par, x, y, widths, hd, data, o = {}) {
  const gp = o.gap === undefined ? 32 : o.gap; const px = o.px || 0; const W = widths.reduce((a, b) => a + b, 0) + (widths.length - 1) * gp + 2 * px;
  const tb = AL(par, 'V', { x, y, w: W, stroke: o.deep ? 'on-deep' : 'ink', so: o.deep ? 0.5 : undefined, sides: [o.norule ? 0 : 2, 0, 0, 0], name: o.name || '표' });
  const mk = async (cells, isHead, ri) => { const py = isHead ? 12 : (o.py || 18);
    const r = AL(tb, 'H', { fillW: true, gap: gp, pad: [py, px, py, px], align: 'BASELINE', stroke: o.deep ? 'on-deep' : 'line', so: o.deep ? 0.24 : undefined, sides: [0, 0, 1, 0], bg: (!isHead && o.hi === ri) ? 'accent-soft' : undefined, name: isHead ? 'head' : 'row' });
    for (let i = 0; i < cells.length; i++) { const cell = cells[i];
      if (cell && cell.stack) { const st = AL(r, 'V', { w: widths[i], gap: 4, name: 'cell' }); for (const c of cell.stack) await T(st, c[0], c[1] || 'Body/S', { w: widths[i], c: c[2] || 'ink' }); continue; }
      const c = Array.isArray(cell) ? cell : [cell];
      await T(r, c[0] || ' ', c[1] || (isHead ? 'Label/S' : (o.styles ? o.styles[i] : 'Body/S')), { w: widths[i], c: c[2] || (isHead ? (o.deep ? 'on-deep-2' : 'ink-3') : (o.colors ? o.colors[i] : (o.deep ? 'on-deep' : 'ink'))) }); }
    return r; };
  if (hd) await mk(hd, true, -1); for (let i = 0; i < data.length; i++) await mk(data[i], false, i); return tb; }
const cap = (parent, text, x, y, w) => T(parent, text, 'Label/S', Object.assign({ x, y, c: 'ink-3' }, w ? { w } : {}));
async function links(parent, x, y, w, rws, lw, cl) { const b = AL(parent, 'V', { x, y, w, gap: 8, name: '링크' }); for (const [k, u, shown] of rws) { const r = AL(b, 'H', { fillW: true, gap: 16, align: 'BASELINE', name: k }); await T(r, k, 'Label/S', { w: lw || 100, c: cl ? cl[0] : 'ink-3' }); await T(r, shown || u.replace(/^(https?:\/\/|mailto:)/, '').replace(/\/$/, ''), 'Body/S', { w: w - (lw || 100) - 16, link: u, c: cl ? cl[1] : 'ink-2' }); } return b; }
async function facts(par, y, items, o = {}) { const x0 = o.x || 0, tw = o.w || par.width; const n = items.length, gp = o.gap || 56, w = Math.floor((tw - gp * (n - 1)) / n); if (!o.norule) HL(par, x0, y, tw, 'ink', 1); let mb = 0; for (let i = 0; i < n; i++) { const x = x0 + i * (w + gp); const a = await T(par, items[i][0], o.hs || 'Label/L', { x, y: y + 26 }); const b = await T(par, items[i][1], o.bs || 'Body/M', { x, y: y + 26 + a.height + 10, w, c: 'ink-2' }); mb = Math.max(mb, b.y + b.height); } return mb; }
async function olist(par, x, y, w, items, o = {}) { let fy = y; const py = o.py || 18, nw = 40; for (let i = 0; i < items.length; i++) { const [h, d, em] = items[i]; if (!(o.notop && i === 0)) HL(par, x, fy, w, 'line'); await T(par, String(i + 1), 'Label/L', { x, y: fy + py, c: em ? 'accent-text' : 'ink-3' }); const a = await T(par, h, o.hs || 'Label/L', { x: x + nw, y: fy + py, w: w - nw, c: em ? 'accent-text' : 'ink' }); const b = await T(par, d, o.bs || 'Body/S', { x: x + nw, y: a.y + a.height + 6, w: w - nw, c: 'ink-2' }); fy = b.y + b.height + py; } HL(par, x, fy, w, 'line'); return fy; }
async function vlist(par, x, y, w, items, o = {}) { let fy = y; const py = o.py || 22; for (const [i, [h, d]] of items.entries()) { if (!(o.notop && i === 0)) HL(par, x, fy, w, 'line'); const a = await T(par, h, o.hs || 'Label/L', { x, y: fy + py, w }); const b = await T(par, d, o.bs || 'Body/M', { x, y: a.y + a.height + 8, w, c: 'ink-2' }); fy = b.y + b.height + py; } return fy; }
// opener: project first page on deep teal. d = { name, sub, lead, meta: [[k, v]…], img, cap, links: [[label, url]…] }
async function opener(f, d) {
  const nm = await T(f, d.name, 'Display/L', { x: 90, y: 76, c: 'on-deep' });
  const sb = await T(f, d.sub, 'Heading/3', { x: 96, y: nm.y + nm.height + 18, c: 'on-deep' });
  const ld = await T(f, d.lead, 'Body/M', { x: 96, y: sb.y + sb.height + 26, w: 640, c: 'on-deep' });
  const mt = await table(f, 96, 0, [96, 520], null, d.meta, { gap: 24, py: 13, deep: true, colors: ['on-deep-2', 'on-deep'] });
  mt.y = 952 - mt.height; if (mt.y < ld.y + ld.height + 24) warn.push([f.name.slice(0, 2), 'opener tight', Math.round(mt.y - ld.y - ld.height)]);
  if (d.img) { const im = IMG(f, d.img, { x: 824, y: 96, w: 1000, deep: true }); if (d.cap) await T(f, d.cap, 'Label/S', { x: 824, y: 96 + im.height + 14, c: 'on-deep-2' }); }
  if (d.links) { const lk = await links(f, 824, 0, 1000, d.links, 120, ['on-deep-2', 'on-deep']); lk.y = 952 - lk.height; }
  return { nm, sb, ld, mt }; }
const done = () => { for (const k of Object.keys(MEAS)) MEAS[k].remove(); };
// editing existing pages -------------------------------------------------------------------------------
// pick('05') finds the frame named "05 …" in any section. headTop(f) is where the body starts under the header.
const pick = k => page.findOne(f => f.type === 'FRAME' && f.parent.type === 'SECTION' && f.name.indexOf(k + ' ') === 0);
const headTop = f => Math.max(...f.children.filter(n => n.type === 'TEXT' && n.y < 260).map(n => n.y + n.height)) + 56;
const NB = '\u00A0'; // keeps two words on one line: 'two' + NB + 'words'
const norm = s => s.replace(/\n/g, ' ');
const varName = p => { const id = p && p.boundVariables && p.boundVariables.color && p.boundVariables.color.id; return Object.keys(V).find(k => V[k].id === id); };
// retext: replace the one text node whose text (line breaks ignored) contains `find` with a freshly wrapped node.
// repl is a string or s => string. o.exact matches the whole text. o.style is required when the old node mixes styles.
// Never edit wrapped text in place: wrapStr's hard line breaks stay and the new words land on the wrong lines.
async function retext(f, find, repl, o = {}) { const hits = f.findAll(n => n.type === 'TEXT' && (o.exact ? n.characters === find : norm(n.characters).indexOf(find) >= 0));
  if (hits.length !== 1) { warn.push(['retext', f.name.slice(0, 2), find.slice(0, 16), hits.length]); return null; }
  const t = hits[0], par = t.parent, idx = par.children.indexOf(t);
  const style = o.style || Object.keys(S).find(k => S[k].id === t.textStyleId); if (!style) { warn.push(['nostyle', f.name.slice(0, 2), find.slice(0, 16)]); return null; }
  const c = o.c || (t.fills !== figma.mixed ? varName(t.fills[0]) : 'ink') || 'ink';
  const fillW = t.layoutSizingHorizontal === 'FILL'; const text = typeof repl === 'function' ? repl(norm(t.characters)) : repl;
  const n = await T(par, text, style, Object.assign({ c, fill: fillW }, fillW || (t.textAutoResize === 'WIDTH_AND_HEIGHT' && !o.w) ? {} : { w: o.w || t.width }));
  par.insertChild(idx, n); if (!par.layoutMode || par.layoutMode === 'NONE') { n.x = t.x; n.y = t.y; } n.name = norm(n.characters).slice(0, 30); t.remove(); return n; }
// IMGS: define per call, e.g. const IMGS = { "app-home": ["<imageHash>", 1440, 900] }; (see references/figma.md)
