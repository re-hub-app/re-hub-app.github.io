// Drawing for the demo: shapes to SVG, the two sample sketches, the doodles of
// the sketchbook, and flowcharts from a few lines of text. No page access here.
(function (root, make) {
  if (typeof module === 'object') module.exports = make();
  else root.rehubSketch = make();
})(this, function () {
  'use strict';

  // Named colours follow the theme on screen and are fixed in a saved file.
  const FILE = { ink: '#2f2b26', accent: '#c85b30', muted: '#6f655a', paper: '#fffdf8' };
  const SCREEN = { ink: 'var(--t-text)', accent: 'var(--t-accent)', muted: 'var(--t-muted)', paper: 'var(--t-surface)' };
  const COLOURS = [['ink', 'Ink'], ['accent', 'Accent'], ['muted', 'Grey'], ['#d9463e', 'Red'], ['#d99a1c', 'Amber'], ['#2f9e58', 'Green'], ['#3b82f6', 'Blue'], ['#8b5cf6', 'Violet']];

  const esc = text => String(text).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const n = value => +(+value).toFixed(1);
  const paint = (name, map) => map[name] || (/^#[0-9a-f]{6}$/i.test(name) ? name : map.ink);

  // A pen stroke, rounded off through the middle of each pair of points.
  function smooth(points) {
    if (points.length < 3) {
      const a = points[0], b = points[1] || [a[0] + .1, a[1]];
      return `M${n(a[0])} ${n(a[1])} L${n(b[0])} ${n(b[1])}`;
    }
    let d = `M${n(points[0][0])} ${n(points[0][1])}`;
    for (let i = 1; i < points.length - 1; i++) {
      const p = points[i], q = points[i + 1];
      d += ` Q${n(p[0])} ${n(p[1])} ${n((p[0] + q[0]) / 2)} ${n((p[1] + q[1]) / 2)}`;
    }
    const last = points[points.length - 1];
    return d + ` L${n(last[0])} ${n(last[1])}`;
  }
  function head(a, b, size) {
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const tip = turn => `${n(b[0] - size * Math.cos(angle + turn))} ${n(b[1] - size * Math.sin(angle + turn))}`;
    return `M${tip(.5)} L${n(b[0])} ${n(b[1])} L${tip(-.5)}`;
  }

  function draw(s, map) {
    const colour = paint(s.c, map), dash = s.dash ? ' stroke-dasharray="7 6"' : '';
    const pen = `fill="none" stroke="${colour}" stroke-width="${n(s.w || 2)}" stroke-linecap="round" stroke-linejoin="round"${dash}`;
    if (s.t === 'text') return `<text x="${n(s.x)}" y="${n(s.y)}" font-size="${n(s.s)}" fill="${colour}"${s.mid ? ' text-anchor="middle"' : ''}>${esc(s.text)}</text>`;
    if (s.t === 'rect') return `<rect x="${n(s.x)}" y="${n(s.y)}" width="${n(s.W)}" height="${n(s.H)}" rx="3" ${pen}/>`;
    if (s.t === 'ellipse') return `<ellipse cx="${n(s.x + s.W / 2)}" cy="${n(s.y + s.H / 2)}" rx="${n(s.W / 2)}" ry="${n(s.H / 2)}" ${pen}/>`;
    if (s.t === 'line') return `<path d="M${n(s.a[0])} ${n(s.a[1])} L${n(s.b[0])} ${n(s.b[1])}" ${pen}/>`;
    if (s.t === 'arrow') return `<path d="M${n(s.a[0])} ${n(s.a[1])} L${n(s.b[0])} ${n(s.b[1])} ${head(s.a, s.b, 8 + 2 * (s.w || 2))}" ${pen}/>`;
    if (s.t === 'path') {
      const k = s.k || 1, move = s.x || s.y || k !== 1 ? ` transform="translate(${n(s.x || 0)} ${n(s.y || 0)})${k !== 1 ? ` scale(${k})` : ''}"` : '';
      return `<path d="${esc(s.d)}" ${pen.replace(/stroke-width="[^"]+"/, `stroke-width="${n((s.w || 2) / k)}"`)}${move}/>`;
    }
    return `<path d="${smooth(s.p)}" ${pen}/>`;
  }

  // Moves a shape in place.
  function move(s, dx, dy) {
    if (s.p) s.p = s.p.map(p => [p[0] + dx, p[1] + dy]);
    if (s.a) { s.a = [s.a[0] + dx, s.a[1] + dy]; s.b = [s.b[0] + dx, s.b[1] + dy]; }
    if (!s.p && !s.a) { s.x = (s.x || 0) + dx; s.y = (s.y || 0) + dy; }
  }

  const FONT = 'font-family="Inter, sans-serif"';
  const open = (title, w, h) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(w)} ${n(h)}" width="${n(w)}" height="${n(h)}" role="img" aria-label="${esc(title)}">\n<title>${esc(title)}</title>\n`;

  // The text of a saved drawing, or the same drawing in the colours on screen.
  function file(title, doc, screen) {
    const map = screen ? SCREEN : FILE;
    const chart = doc.flow !== undefined && doc.flow !== null ? flow(doc.flow, map) : null;
    const w = chart ? chart.w : doc.w, h = chart ? chart.h : doc.h;
    return open(title, w, h) + `<rect width="${n(w)}" height="${n(h)}" fill="${map.paper}"/>\n<g ${FONT}>\n` +
      (chart ? chart.svg : doc.shapes.map(s => draw(s, map)).join('\n')) + '\n</g>\n</svg>\n';
  }

  // ---- The sample drawings ---------------------------------------------------

  const path = (c, w, d, dash) => ({ t: 'path', c, w, d, dash: !!dash });
  const text = (c, s, x, y, words) => ({ t: 'text', c, s, x, y, text: words, mid: true });
  const samples = {
    loop: { w: 720, h: 300, shapes: [
      path('accent', 2.2, 'M206 92 L258 92 M250 86 L259 92 L250 98'), path('accent', 2.2, 'M462 92 L514 92 M506 86 L515 92 L506 98'),
      path('accent', 2.2, 'M602 122 C600 236 120 244 118 126', true), path('accent', 2.2, 'M111 135 L118 125 L125 135'),
      path('ink', 2, 'M32 64 L204 62 L206 120 L30 122 Z'), path('ink', 2, 'M262 62 L460 64 L458 122 L260 120 Z'), path('ink', 2, 'M518 64 L688 62 L690 120 L516 122 Z'),
      text('ink', 17, 118, 98, 'Plant a tree'), text('ink', 17, 360, 98, 'Shade at 3 pm'), text('ink', 17, 603, 98, 'People walk'),
      text('accent', 14, 360, 252, 'reason to plant the next one')
    ] },
    street: { w: 720, h: 360, shapes: [
      path('ink', 2.2, 'M40 290 C200 287 500 293 680 289 M250 290 L250 304 L470 304 L470 290'),
      path('ink', 2.2, 'M150 289 C153 250 147 220 151 186 M151 190 C96 196 84 130 122 108 C132 66 186 70 190 106 C226 124 212 192 151 190 Z'),
      path('ink', 2.2, 'M552 288 L552 250 M552 250 L542 288 M552 250 L562 288 M552 226 L552 252 M538 240 L566 240 M563 214 A11 11 0 1 1 541 214 A11 11 0 1 1 563 214'),
      path('accent', 2.2, 'M78 58 A20 20 0 1 1 38 58 A20 20 0 1 1 78 58'), path('accent', 2.2, 'M84 72 L236 288 M96 60 L340 288', true),
      path('accent', 2.2, 'M176 283 L330 283 M190 278 L316 278'),
      text('ink', 15, 150, 332, 'west side, shaded'), text('ink', 15, 552, 332, 'east side, full sun'), text('accent', 15, 112, 40, '3 pm')
    ] }
  };

  // The app's own doodles, on a 140 by 140 page: ink lines, then accent lines.
  const doodles = [
    ['A bright idea', 'M70 22 C50 20 40 35 42 52 C44 65 53 71 57 79 L83 79 C87 71 96 65 98 52 C100 35 90 20 70 22 Z M58 85 L82 85 M60 91 L80 91 M64 97 L76 97 M70 9 L70 15 M31 29 L36 34 M109 29 L104 34 M23 60 L30 60 M117 60 L110 60', 'M62 62 C66 50 74 50 78 62'],
    ['Late night research', 'M36 62 L88 62 L84 104 Q62 120 40 104 Z M87 72 C106 70 106 96 85 95 M112 26 C99 31 95 46 103 56 C109 64 120 65 127 59 C116 60 108 52 108 42 C108 35 110 30 112 26 Z', 'M54 52 C48 44 60 40 54 30 M70 52 C64 44 76 40 70 30'],
    ['Growing a thought', 'M52 84 L88 84 L82 117 L58 117 Z M54 91 L86 91 M70 84 C70 68 68 60 70 46 M70 66 C54 66 48 54 52 46 C62 44 70 54 70 66 M70 58 C84 58 92 48 88 38 C78 36 70 46 70 58', 'M40 122 C54 126 86 126 100 121'],
    ['Look closer', 'M87 80 L116 110 M55 52 L78 52 M55 63 L74 63 M55 74 L68 74 M94 60 A28 28 0 1 1 38 60 A28 28 0 1 1 94 60', 'M112 38 L114 46 L122 48 L114 50 L112 58 L110 50 L102 48 L110 46 Z'],
    ['Sending it out', 'M24 68 L118 34 L86 112 L68 84 Z M68 84 L118 34', 'M12 104 C28 94 34 114 50 106'],
    ['A friendly notebook', 'M44 40 L92 36 L96 112 L48 116 Z M54 39 L58 115 M70 65 L70 67 M84 63 L84 65', 'M68 84 C74 92 84 90 88 81']
  ].map(d => ({ title: d[0], lines: [['ink', d[1]], ['accent', d[2]]] }));

  // A doodle in the middle of a new page.
  function fromDoodle(doodle) {
    const k = 3;
    return doodle.lines.map(line => ({ t: 'path', c: line[0], w: 4, d: line[1], k, x: 240, y: 50 }));
  }

  // ---- Flowcharts from text --------------------------------------------------

  const LINKS = /^\s*(-\.->|==>|-->|---)\s*(?:\|([^|]*)\|)?\s*/;
  const LABELLED = /^\s*--\s+(.+?)\s+-->\s*/;
  const NODE = /^\s*([A-Za-z0-9_]+)(\(\([^)]*\)\)|\(\[[^\]]*\]\)|\[[^\]]*\]|\([^)]*\)|\{[^}]*\})?\s*/;
  const SHAPES = [['((', 2, 'circle'], ['([', 2, 'pill'], ['[', 1, 'rect'], ['(', 1, 'round'], ['{', 1, 'choice']];

  function parse(source) {
    const out = { dir: 'TD', nodes: [], links: [], errors: [] }, seen = {};
    const node = (id, shape) => {
      let at = seen[id];
      if (at === undefined) { at = seen[id] = out.nodes.length; out.nodes.push({ id, label: id, shape: 'rect' }); }
      if (shape) {
        const kind = SHAPES.find(k => shape.startsWith(k[0]));
        out.nodes[at].shape = kind[2];
        out.nodes[at].label = shape.slice(kind[1], -kind[1]).trim().replace(/^"(.*)"$/, '$1') || id;
      }
      return at;
    };
    source.split('\n').forEach((line, row) => line.split(';').forEach(part => {
      let rest = part.replace(/%%.*$/, '').trim();
      if (!rest) return;
      const top = rest.match(/^(?:flowchart|graph)\s+(TD|TB|BT|LR|RL)$/i);
      if (top) { out.dir = top[1].toUpperCase().replace('TB', 'TD'); return; }
      if (/^(subgraph\b|end$)/.test(rest)) { out.errors.push([row + 1, 'Grouped stages work in the app, not in this demo']); return; }
      const some = () => {
        const list = [];
        for (;;) {
          const m = rest.match(NODE);
          if (!m) return null;
          list.push(node(m[1], m[2]));
          rest = rest.slice(m[0].length);
          if (rest[0] !== '&') return list;
          rest = rest.slice(1);
        }
      };
      let from = some();
      while (from && rest) {
        const words = rest.match(LABELLED), link = words || rest.match(LINKS);
        if (!link) break;
        rest = rest.slice(link[0].length);
        const to = some();
        if (!to) { from = null; break; }
        const style = words ? '-->' : link[1], label = (words ? link[1] : link[2] || '').trim();
        from.forEach(a => to.forEach(b => out.links.push({ a, b, label, style })));
        from = to;
      }
      if (!from || rest) out.errors.push([row + 1, 'Cannot read “' + (rest || part.trim()).slice(0, 24) + '”']);
    }));
    return out;
  }

  // Layers from the longest way in; links that run backwards go round the side.
  function flow(source, map) {
    const chart = parse(source), N = chart.nodes, L = chart.links;
    const down = chart.dir === 'TD' || chart.dir === 'BT', flip = chart.dir === 'BT' || chart.dir === 'RL';
    const outgoing = N.map(() => []), state = N.map(() => 0), rank = N.map(() => 0);
    L.forEach(link => outgoing[link.a].push(link));
    const visit = at => {
      state[at] = 1;
      outgoing[at].forEach(link => {
        if (state[link.b] === 1) link.back = true;
        else if (!state[link.b]) visit(link.b);
      });
      state[at] = 2;
    };
    N.forEach((_, at) => { if (!state[at]) visit(at); });
    for (let pass = 0; pass < N.length; pass++) L.forEach(l => { if (!l.back) rank[l.b] = Math.max(rank[l.b], rank[l.a] + 1); });

    const layers = [];
    N.forEach((node, at) => {
      const words = node.label.length * 7.7;
      node.w = Math.max(56, words + 34);
      node.h = 40;
      if (node.shape === 'choice') { node.w = words + 70; node.h = 62; }
      if (node.shape === 'circle') node.w = node.h = Math.max(58, words + 26);
      (layers[rank[at]] = layers[rank[at]] || []).push(at);
    });
    const place = N.map(() => 0);
    layers.forEach(layer => layer.forEach((at, i) => { place[at] = i; }));
    for (let pass = 0; pass < 3; pass++) layers.forEach(layer => {
      const mean = at => { const from = L.filter(l => l.b === at && !l.back).map(l => place[l.a]); return from.length ? from.reduce((a, b) => a + b, 0) / from.length : place[at]; };
      layer.map(at => [mean(at), at]).sort((a, b) => a[0] - b[0]).forEach((entry, i) => { layer[i] = entry[1]; });
      layer.forEach((at, i) => { place[at] = i; });
    });

    const across = at => down ? N[at].w : N[at].h, along = at => down ? N[at].h : N[at].w;
    const spans = layers.map(layer => layer.reduce((sum, at) => sum + across(at) + 34, -34));
    const widest = Math.max(80, ...spans);
    // The way round starts on the free side of the box: left when it has a neighbour on its right.
    L.forEach(l => { l.round = (l.back || l.a === l.b) && (place[l.a] < layers[rank[l.a]].length - 1 ? -1 : 1); });
    const before = L.some(l => l.round === -1) ? 54 : 0, after = L.some(l => l.round === 1) ? 54 : 0;
    const gap = L.some(l => l.label) || !down ? 60 : 44;
    let depth = 28;
    layers.forEach((layer, i) => {
      const thick = Math.max(...layer.map(along));
      let at = 28 + before + (widest - spans[i]) / 2;
      layer.forEach(k => { N[k].cross = at + across(k) / 2; N[k].deep = depth + thick / 2; at += across(k) + 34; });
      depth += thick + gap;
    });
    const long = Math.max(100, depth - gap + 28), wide = widest + 56 + before + after;
    N.forEach(node => {
      const deep = flip ? long - node.deep : node.deep;
      node.x = down ? node.cross : deep;
      node.y = down ? deep : node.cross;
    });
    const w = down ? wide : long, h = down ? long : wide, to = flip ? -1 : 1;

    const lines = [], labels = [];
    L.forEach(link => {
      const a = N[link.a], b = N[link.b], colour = map.accent;
      const pen = `fill="none" stroke="${colour}" stroke-width="${link.style === '==>' ? 3 : 1.8}" stroke-linecap="round" stroke-linejoin="round"`;
      let from, end, d, mid, aim;
      if (link.round) {
        const way = link.round, side = way < 0 ? 26 : wide - 26;
        from = down ? [a.x + way * a.w / 2, a.y] : [a.x, a.y + way * a.h / 2];
        end = down ? [b.x + way * (b.w / 2 + 3), b.y] : [b.x, b.y + way * (b.h / 2 + 3)];
        d = down ? `M${n(from[0])} ${n(from[1])} C${n(side)} ${n(from[1])} ${n(side)} ${n(end[1])} ${n(end[0])} ${n(end[1])}`
          : `M${n(from[0])} ${n(from[1])} C${n(from[0])} ${n(side)} ${n(end[0])} ${n(side)} ${n(end[0])} ${n(end[1])}`;
        mid = down ? [side - way * 22, (from[1] + end[1]) / 2] : [(from[0] + end[0]) / 2, side - way * 14];
        aim = down ? [end[0] + way * 9, end[1]] : [end[0], end[1] + way * 9];
      } else {
        from = down ? [a.x, a.y + to * a.h / 2] : [a.x + to * a.w / 2, a.y];
        end = down ? [b.x, b.y - to * (b.h / 2 + 3)] : [b.x - to * (b.w / 2 + 3), b.y];
        const bend = (down ? end[1] - from[1] : end[0] - from[0]) / 2;
        d = down ? `M${n(from[0])} ${n(from[1])} C${n(from[0])} ${n(from[1] + bend)} ${n(end[0])} ${n(end[1] - bend)} ${n(end[0])} ${n(end[1])}`
          : `M${n(from[0])} ${n(from[1])} C${n(from[0] + bend)} ${n(from[1])} ${n(end[0] - bend)} ${n(end[1])} ${n(end[0])} ${n(end[1])}`;
        mid = [(from[0] + end[0]) / 2, (from[1] + end[1]) / 2];
        aim = down ? [end[0], end[1] - to * 9] : [end[0] - to * 9, end[1]];
      }
      lines.push(`<path d="${d}" ${pen}${link.style === '-.->' ? ' stroke-dasharray="6 6"' : ''}/>`);
      if (link.style !== '---') lines.push(`<path d="${head(aim, end, 9)}" ${pen}/>`);
      if (link.label) {
        const width = link.label.length * 6.6 + 12;
        labels.push(`<rect x="${n(mid[0] - width / 2)}" y="${n(mid[1] - 10)}" width="${n(width)}" height="20" rx="4" fill="${map.paper}"/><text x="${n(mid[0])}" y="${n(mid[1] + 4)}" font-size="12" fill="${map.muted}" text-anchor="middle">${esc(link.label)}</text>`);
      }
    });
    const boxes = N.map(node => {
      const x = node.x - node.w / 2, y = node.y - node.h / 2, pen = `fill="${map.paper}" stroke="${map.ink}" stroke-width="1.8" stroke-linejoin="round"`;
      const box = node.shape === 'choice' ? `<path d="M${n(node.x)} ${n(y)} L${n(x + node.w)} ${n(node.y)} L${n(node.x)} ${n(y + node.h)} L${n(x)} ${n(node.y)} Z" ${pen}/>`
        : `<rect x="${n(x)}" y="${n(y)}" width="${n(node.w)}" height="${n(node.h)}" rx="${{ rect: 4, round: 12 }[node.shape] || n(node.h / 2)}" ${pen}/>`;
      return `${box}<text x="${n(node.x)}" y="${n(node.y + 5)}" font-size="14" fill="${map.ink}" text-anchor="middle">${esc(node.label)}</text>`;
    });
    return { svg: lines.concat(labels, boxes).join('\n'), w, h, nodes: N.length, links: L.length, errors: chart.errors };
  }

  const charts = [
    ['Decision flow', 'flowchart TD\n  A([Question]) --> B[Collect sources]\n  B --> C{Enough evidence?}\n  C -->|No| D[Search for more]\n  D --> B\n  C -->|Yes| E[Write summary]'],
    ['Pipeline, left to right', 'flowchart LR\n  A[Capture] --> B[Tag] --> C[Link notes]\n  C --> D{Keep?}\n  D -->|Yes| E[Library]\n  D -.->|Later| F[Inbox]']
  ];

  return { FILE, SCREEN, COLOURS, esc, draw, move, file, flow, samples, doodles, fromDoodle, charts };
});
