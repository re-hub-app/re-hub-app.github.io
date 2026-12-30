// The demo's library: a small sample folder held in this page, and the rules
// the Re-Hub app uses to read, search, link and change such a folder. The app
// windows, the search, the terminal and the agent on the page all share it.
// Nothing is stored or sent; a reload brings the sample back.
(function (root, make) {
  if (typeof module === 'object') module.exports = make(require('./sketch.js'));
  else root.rehub = make(root.rehubSketch);
})(this, function (sketch) {
  'use strict';

  const TODAY = '2026-12-29';     // the day it is in the sample
  const FOLDERS = { note: 'notes', chat: 'chats', source: 'sources', sketch: 'diagrams' };
  const KINDS = { notes: 'note', chats: 'chat', sources: 'source', diagrams: 'sketch' };
  const ACCENTS = /[\u0300-\u036f]/g;

  const NOTE = (title, date, kind, tags, body, more) => [title, date, kind, tags, body, more || {}];
  const SAMPLE = [
    NOTE('Comet NEOWISE', TODAY, 'note', ['astronomy', 'field-notes'],
      '![Comet NEOWISE with a blue ion tail and a curved dust tail](media/comet.webp)\n\nI drew one tail in my first sketch. Looking again at the [[NASA photo]], I can see two. The **ion tail** points away from the Sun. The **dust tail** curves.\n\n## Open questions\n\n- [x] Which tail did I draw? — The dust tail.\n- [ ] How did the angle between the tails change over the week?\n',
      { pinned: true }),
    NOTE('NASA photo', TODAY, 'source', ['astronomy'],
      'Source: https://apod.nasa.gov/apod/ap200722.html\n\n**Comet NEOWISE** · 22 July 2020\n\nPhotograph by Zixuan Lin, published by NASA Astronomy Picture of the Day. Compare the trails with [[Comet NEOWISE]].\n'),
    NOTE('Arguing with the draft', '2026-12-10', 'chat', ['argument', 'review'],
      '**Me:** What is the weakest part of the draft?\n\n**Assistant:** The cloudy day. You claim people cross for shade, but you only watched them in full sun.\n\nAdded as an open question in [[Plant for the 3 pm walk]].\n'),
    NOTE('Plant for the 3 pm walk', '2026-12-09', 'note', ['shade', 'streets', 'argument'],
      'Most planting plans count trees. This note argues for counting **shaded minutes** on the walk people already take.\n\n## The claim\n\nA row of trees on the west side of a street shades the pavement when school ends. The same row on the east side shades parked cars. See [[Canopy survey, 14 streets]] for the positions.\n\n> Shade is a timetable, not a quantity.\n\n## What supports it\n\n- People cross the road to reach shade, even when it adds distance: [[Walking speed and heat]]\n- Two short gaps feel worse than one long one: [[What counts as shade]]\n- The loop between planting and walking is drawn in [[Shade loop]]\n\n## Open questions\n\n- [x] Can one person walk all 14 streets at 3 pm? — Yes, in two afternoons\n- [ ] Does the walk hold up on a cloudy day?\n- [ ] When do pupils actually leave school?\n',
      { pinned: true, sources: [['Canopy survey, 14 streets', 'https://example.org/canopy-survey', 'tree positions and crown width'], ['Walking speed and heat', 'https://example.org/walking-heat', 'when people cross the road']] }),
    NOTE('Two sides of a street', '2026-12-08', 'sketch', [], '', { doc: sketch.samples.street }),
    NOTE('Planting on narrow pavements', '2026-12-07', 'source', ['streets', 'planting'],
      'Source: https://example.org/narrow-pavements\n\n## Key points\n\n- Root space matters more than pavement width\n- A tall narrow crown shades the opposite side\n',
      { sources: [['Planting on narrow pavements', 'https://example.org/narrow-pavements', 'root space and crown height']] }),
    NOTE('Shade loop', '2026-12-06', 'sketch', [], '', { doc: sketch.samples.loop }),
    NOTE('What counts as shade', '2026-12-05', 'note', ['shade', 'method'],
      'A pavement square counts as shaded when a standing adult\'s **head and shoulders** are out of direct sun.\n\n## Why not measure the ground\n\nGround shade is easy to photograph and easy to get wrong. A hedge shades the kerb and nobody\'s face.\n\n## Rule used in the field\n\n1. Stand in the middle of the pavement.\n2. Note sun or shade every ten steps.\n3. Write the time next to each street, not each step.\n\nUsed in [[Plant for the 3 pm walk]].\n\n## Open questions\n\n- [ ] What do we do with dappled light?\n'),
    NOTE('Walking speed and heat', '2026-12-04', 'source', ['shade', 'walking'],
      'Source: https://example.org/walking-heat\n\n## Key points\n\n- People cross the road to reach shade\n- They slow down inside it\n',
      { sources: [['Walking speed and heat', 'https://example.org/walking-heat', 'when people cross the road']] }),
    NOTE('Canopy survey, 14 streets', '2026-12-02', 'source', ['streets', 'survey'],
      'Source: https://example.org/canopy-survey\n\n## Key points\n\n- Tree positions and crown width for 14 streets\n- Records which side of the street each tree stands on\n- Does not record the time of day\n',
      { pinned: true, sources: [['Canopy survey', 'https://example.org/canopy-survey', 'tree positions and crown width']] }),
    NOTE('How should I sample the streets?', '2026-12-01', 'chat', ['method', 'streets'],
      '**Me:** I can walk 14 streets in one afternoon. Should I pick the busiest ones?\n\n**Assistant:** Busy streets tell you about demand, not about shade. Pick pairs: two streets with similar width, one planted and one bare.\n\n**Me:** And the time of day?\n\n**Assistant:** Fix one time and keep it. If the argument is about the walk home, use the hour of the walk home.\n\nOutcome: walk pairs of streets at 3 pm. Written up in [[Plant for the 3 pm walk]].\n'),
    NOTE('Questions before walking', '2026-11-28', 'note', ['method', 'planning'],
      '- Which streets do people use because they must, and which because they like them?\n- Does a wall shade as well as a tree?\n- What would change my mind?\n\nStarted from [[How should I sample the streets?]].\n')
  ];

  // ---- Text rules -------------------------------------------------------------

  const fold = text => String(text).normalize('NFD').replace(ACCENTS, '').toLowerCase();
  const words = text => text.split(/\s+/).filter(word => /[\p{L}\p{N}]/u.test(word)).length;
  const readTime = body => Math.max(1, Math.ceil(words(body) / 220)) + ' min';
  function slug(title) {
    return fold(title).replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '') || 'untitled';
  }
  const stem = path => path.split('/').pop().replace(/\.\w+$/, '');
  const titled = path => stem(path).replace(/^\d{4}-\d\d-\d\d-/, '').split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  const oneLine = text => String(text).replace(/\s+/g, ' ').trim();

  // Sixteen hex digits that change whenever the text does.
  function revisionOf(text) {
    let a = 0x811c9dc5, b = 0x1b873593;
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      a = Math.imul(a ^ c, 0x01000193);
      b = Math.imul(b ^ c, 0x85ebca6b) ^ (b >>> 13);
    }
    return [a, b].map(n => (n >>> 0).toString(16).padStart(8, '0')).join('');
  }

  const KNOWN = ['title', 'date', 'type', 'tags', 'read', 'pinned', 'sources'];
  function parseFile(path, text) {
    const item = { path, kind: KINDS[path.split('/')[0]] || 'note', title: '', date: (path.match(/\d{4}-\d\d-\d\d/) || [TODAY])[0], tags: [], pinned: false, sources: [], extra: [], body: text };
    if (item.kind === 'sketch') return Object.assign(item, { title: titled(path), body: '' });
    const parts = text.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---(?:\n|$)([\s\S]*)$/);
    if (parts) {
      item.body = parts[2].replace(/^\n+/, '');
      parts[1].split('\n').forEach(line => {
        const m = line.match(/^(\w[\w-]*):\s*(.*)$/), key = m && m[1], value = m ? m[2].trim() : '';
        const list = value.replace(/^\[|\]$/g, '');
        if (!m || !KNOWN.includes(key)) item.extra.push(line);
        else if (key === 'title') item.title = value.replace(/^"(.*)"$/, '$1').replace(/\\(["\\])/g, '$1');
        else if (key === 'date' && /^\d{4}-\d\d-\d\d$/.test(value)) item.date = value;
        else if (key === 'type' && FOLDERS[value]) item.kind = value;
        else if (key === 'tags') item.tags = list.split(',').map(tag => tag.trim().replace(/^#/, '')).filter(Boolean);
        else if (key === 'pinned') item.pinned = value === 'true';
        else if (key === 'sources') item.sources = list.split(';').map(row => row.split('|').map(cell => cell.trim())).filter(row => row[0] || row[1]).map(row => ({ title: row[0], url: row[1] || '', note: row[2] || '' }));
      });
    }
    if (!item.title) item.title = oneLine((item.body.match(/^#\s+(.+)$/m) || [])[1] || titled(path));
    return item;
  }
  const quoted = title => /: |:$| #|^[\s\[\]{}"'#&*!|>%@`?-]/.test(title) ? JSON.stringify(title) : title;
  function fileText(item) {
    const lines = ['---', 'title: ' + quoted(oneLine(item.title)), 'date: ' + item.date, 'type: ' + item.kind, `tags: [${item.tags.join(', ')}]`, 'read: ' + readTime(item.body)];
    if (item.pinned) lines.push('pinned: true');
    if (item.sources.length) lines.push('sources: [' + item.sources.map(s => [s.title, s.url, s.note].map(cell => cell.replace(/[|;]/g, ',')).join(' | ').replace(/( \| )+$/, '')).join('; ') + ']');
    return lines.concat(item.extra || [], '---', '', item.body.replace(/\s*$/, '\n')).join('\n');
  }

  function eachLine(body, use) {
    let fence = '';
    body.split('\n').forEach((line, row) => {
      const mark = (line.trim().match(/^(```|~~~)/) || [''])[0];
      if (fence) { if (mark === fence) fence = ''; return; }
      if (mark) { fence = mark; return; }
      use(line, row);
    });
  }
  const strip = text => text.replace(/^\s*(#+|>|[-*+]|\d{1,3}[.)])\s+/, '').replace(/^\[[ xX]\]\s+/, '').replace(/!?\[\[([^\]]*)\]\]/g, (_, inner) => inner.split('|').pop().trim()).replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*`]/g, '');
  function excerpt(body, most) {
    const found = [];
    let done = false;
    eachLine(body, line => {
      const t = line.trim();
      if (done) return;
      if (!t || /^(#|\||!\[|<|Source:)/.test(t) || /^([-*_] ?){3,}$/.test(t)) { if (found.length) done = true; }
      else found.push(strip(t));
    });
    const text = oneLine(found.join(' '));
    return text.length > most ? text.slice(0, most - 1).trimEnd() + '…' : text;
  }
  function outline(body) {
    const list = [];
    eachLine(body, (line, row) => {
      const m = line.match(/^ {0,3}(#{1,6}) (.+)$/);
      if (m) list.push({ level: m[1].length, text: oneLine(strip(m[2].replace(/\s#+\s*$/, ''))), line: row });
    });
    return list;
  }

  // Every task of a note, and those that count as its questions.
  function tasks(body) {
    const list = [];
    let depth = 0;
    eachLine(body, (line, row) => {
      const h = line.match(/^ {0,3}(#{1,6}) (.+?)\s*#*$/);
      if (h) {
        if (/^open questions?:?$/i.test(h[2].trim())) depth = h[1].length;
        else if (h[1].length <= depth) depth = 0;
        return;
      }
      const m = line.match(/^(\s*(?:[-*+]|\d{1,3}[.)])\s+)\[([ xX])\]\s*(.*)$/);
      if (!m) return;
      const done = m[2] !== ' ', cut = m[3].match(/^(.*?[?.!…][*`_"”)]*) — (.+)$/);
      list.push({ nth: list.length, row, lead: m[1], done, text: cut ? cut[1] : m[3], answer: cut ? cut[2].trim() : '', listed: depth > 0 });
    });
    return list;
  }
  function questionsOf(item) {
    const all = tasks(item.body), listed = all.filter(task => task.listed);
    return (listed.length ? listed : all.filter(task => !task.done)).filter(task => task.text.trim());
  }

  // ---- The folder ---------------------------------------------------------------

  let files = {}, bin = [], exported = {}, clock = 0, listeners = [];
  const list = () => Object.values(files).sort((a, b) => b.date.localeCompare(a.date) || b.changed - a.changed);
  const tell = (type, path, by, more) => listeners.slice().forEach(fn => fn(Object.assign({ type, path, by: by || 'app' }, more)));
  const stamp = () => TODAY + 'T15:' + String(Math.floor(clock / 60) % 60).padStart(2, '0') + ':' + String(clock % 60).padStart(2, '0') + 'Z';

  function put(path, text, more) {
    const old = files[path] || {};
    files[path] = Object.assign(parseFile(path, text), { doc: old.doc, svg: old.svg }, more, { text, revision: revisionOf(text), changed: ++clock, modified: stamp() });
    files[path].read = readTime(files[path].body);
    return files[path];
  }
  const taken = path => files[path] || bin.some(entry => entry.file === path);
  function freePath(kind, date, title) {
    const base = `${FOLDERS[kind]}/${date}-${slug(title)}`, end = kind === 'sketch' ? '.svg' : '.md';
    let path = base + end;
    for (let n = 2; taken(path); n++) path = `${base}-${n}${end}`;
    return path;
  }
  function seed() {
    files = {}; bin = []; exported = {}; clock = 0;
    SAMPLE.slice().reverse().forEach(row => {
      const more = row[5], path = `${FOLDERS[row[2]]}/${row[1]}-${slug(row[0])}${row[2] === 'sketch' ? '.svg' : '.md'}`;
      if (more.doc) { put(path, sketch.file(row[0], more.doc), { doc: JSON.parse(JSON.stringify(more.doc)) }); return; }
      put(path, fileText({ title: row[0], date: row[1], kind: row[2], tags: row[3], body: row[4], pinned: !!more.pinned, sources: (more.sources || []).map(s => ({ title: s[0], url: s[1], note: s[2] })) }));
    });
    clock = 60;
  }

  const get = path => files[path] || null;
  // A [[link]]: the title, then the file name, then how a title starts.
  function resolve(target) {
    const want = fold(oneLine(target)), items = list();
    if (!want) return null;
    const match = name => items.find(i => fold(i.title) === name) || items.find(i => fold(stem(i.path)) === name || fold(i.path) === name);
    return match(want) || (want.includes('#') && match(want.split('#')[0].trim())) || items.find(i => fold(i.title).startsWith(want)) || null;
  }
  function links(item) {
    const seen = new Set(), out = [];
    eachLine(item.body, line => {
      for (const m of line.replace(/`[^`]*`/g, '').matchAll(/\[\[([^\]|]+)(?:\|[^\]]*)?\]\]/g)) {
        const target = m[1].trim(), to = resolve(target), key = to ? to.path : fold(target);
        if (!seen.has(key) && key !== item.path) { seen.add(key); out.push({ target, item: to }); }
      }
    });
    return out;
  }
  const backlinks = item => list().filter(other => other.path !== item.path && links(other).some(link => link.item === item));

  function create(draft, by) {
    const kind = draft.kind || 'note', title = oneLine(draft.title || '') || 'Untitled';
    const path = freePath(kind, TODAY, title);
    const text = kind === 'sketch' ? draft.svg || sketch.file(title, draft.doc) : fileText({ title, date: TODAY, kind, tags: draft.tags || [], body: draft.body || '', sources: draft.sources || [], pinned: !!draft.pinned });
    put(path, text, { doc: draft.doc, svg: draft.svg });
    tell('create', path, by);
    return files[path];
  }
  // Changes some fields. A new kind moves the file to that kind's folder.
  function update(path, change, by) {
    const old = files[path];
    if (!old) return null;
    if (old.kind === 'sketch') {
      // A drawing takes its title from its file name, so a new title moves the file.
      const title = oneLine(change.title || '') || old.title, at = slug(title) === slug(old.title) ? path : freePath('sketch', old.date, title);
      if (at !== path) { files[at] = old; delete files[path]; }
      put(at, change.doc ? sketch.file(title, change.doc) : old.text, { doc: change.doc || old.doc, svg: change.doc ? undefined : old.svg, pinned: 'pinned' in change ? !!change.pinned : old.pinned });
      tell('change', at, by, { from: path });
      return files[at];
    }
    const next = Object.assign({}, old, change);
    let to = path;
    if (next.kind !== old.kind) { to = freePath(next.kind, old.date, stem(path).replace(/^\d{4}-\d\d-\d\d-/, '')); delete files[path]; }
    put(to, fileText(next));
    tell('change', to, by, { from: path });
    return files[to];
  }
  function write(path, text, by) {
    if (!files[path]) return null;
    put(path, text);
    tell('change', path, by);
    return files[path];
  }
  // The text of an item with one question ticked, opened again or answered.
  function settle(body, nth, done, answer) {
    const task = tasks(body)[nth];
    if (!task) return body;
    const rows = body.split('\n');
    let text = task.text, says = answer === undefined ? task.answer : oneLine(answer);
    if (says && !/[?.!…][*`_"”)]*$/.test(text)) text += '.';
    rows[task.row] = `${task.lead}[${done ? 'x' : ' '}] ${text}${says ? ' — ' + says : ''}`;
    return rows.join('\n');
  }
  function setTask(path, nth, done, answer, by) {
    const item = files[path];
    return item && tasks(item.body)[nth] ? update(path, { body: settle(item.body, nth, done, answer) }, by) : null;
  }
  const pin = (path, on, by) => update(path, { pinned: on }, by);
  function trash(path, by) {
    const item = files[path];
    if (!item) return null;
    delete files[path];
    let file = path;
    for (let n = 2; bin.some(entry => entry.file === file); n++) file = path.replace(/(\.\w+)$/, `-${n}$1`);
    bin.unshift({ file, item, day: TODAY });
    tell('trash', path, by);
    return bin[0];
  }
  function restore(file, by) {
    const at = file ? bin.findIndex(entry => entry.file === file || entry.item.path === file || fold(entry.item.title) === fold(file)) : bin.length ? 0 : -1;
    if (at < 0) return null;
    const item = bin.splice(at, 1)[0].item;
    if (files[item.path]) item.path = freePath(item.kind, item.date, item.title);
    files[item.path] = item;
    tell('create', item.path, by);
    return item;
  }
  function purge(file, by) {
    bin = file ? bin.filter(entry => entry.file !== file) : [];
    tell('purge', file || '', by);
  }
  // A note joined with everything it links to, as one file.
  function exportItem(path, by) {
    const item = files[path], linked = links(item).filter(link => link.item).map(link => link.item);
    let text = `# ${item.title}\n\nDate: ${item.date}\n\n${item.body.trim()}\n`;
    if (linked.length) text += `\n## Linked items (${linked.length})\n`;
    linked.forEach(other => {
      text += `\n### ${other.title}\n\n`;
      if (other.sources[0] && other.kind === 'source') text += `URL: ${other.sources[0].url}\n\n`;
      text += (other.kind === 'sketch' ? '_This item is an SVG sketch; see its file in the library._' : other.body.trim()) + '\n';
    });
    let to = `exports/${TODAY}-${slug(item.title)}.md`;
    for (let n = 2; exported[to] && exported[to] !== text; n++) to = `exports/${TODAY}-${slug(item.title)}-${n}.md`;
    exported[to] = text;
    tell('export', to, by);
    return { path: to, text, linked: linked.length };
  }

  // ---- Search: a port of the app's ranking ----------------------------------------

  const wordStart = (text, at) => at === 0 || !/[\p{L}\p{N}]/u.test(text[at - 1]);

  // word, "exact phrase", #tag, tag:name, type:kind, is:pinned, is:unpinned
  function parse(query) {
    const tokens = [];
    let current = '', inQuote = false, quoted = false;
    Array.from(query).forEach(c => {
      if (c === '"') {
        if (inQuote) { tokens.push([current, true]); current = ''; quoted = false; }
        else {
          if (current && !current.endsWith(':')) { tokens.push([current, false]); current = ''; }
          quoted = true;
        }
        inQuote = !inQuote;
      } else if (/\s/.test(c) && !inQuote) {
        if (current) { tokens.push([current, false]); current = ''; }
      } else current += c;
    });
    if (current) tokens.push([current, quoted]);

    const out = { terms: [], tags: [], kinds: [], pinned: null };
    tokens.forEach(token => {
      const folded = oneLine(fold(token[0]));
      if (!folded) return;
      const colon = folded.indexOf(':');
      if (colon >= 0) {
        const key = folded.slice(0, colon), value = folded.slice(colon + 1).trim();
        if (key === 'type' || key === 'kind') {
          const kind = { note: 'note', chat: 'chat', source: 'source', sketch: 'sketch', sketche: 'sketch', diagram: 'sketch' }[value.replace(/s+$/, '')];
          if (kind) { if (!out.kinds.includes(kind)) out.kinds.push(kind); return; }
        }
        if (key === 'is' && (value === 'pinned' || value === 'unpinned')) { out.pinned = value === 'pinned'; return; }
        if (key === 'tag' && value) { out.tags.push(value.replace(/^#+/, '')); return; }
      }
      if (!token[1] && folded[0] === '#') {
        if (folded.length > 1) out.tags.push(folded.slice(1));
        return;
      }
      out.terms.push(folded);
    });
    return out;
  }
  function titleScore(title, term) {
    if (title === term) return 120;
    if (title.startsWith(term)) return 100;
    let best = 0;
    for (let at = title.indexOf(term); at >= 0; at = title.indexOf(term, at + term.length)) {
      if (wordStart(title, at)) return 80;
      best = 60;
    }
    return best;
  }
  const tagScore = (tags, term) => tags.reduce((best, tag) => Math.max(best, tag === term ? 45 : tag.startsWith(term) ? 35 : tag.includes(term) ? 25 : 0), 0);
  function bodyScore(body, term) {
    const first = body.indexOf(term);
    if (first < 0) return null;
    let score = 10, start = false;
    for (let n = 0, at = first; n < 5 && at >= 0; n++, at = body.indexOf(term, at + term.length)) {
      if (n) score += 2;
      if (wordStart(body, at)) start = true;
    }
    return [score + (start ? 4 : 0), first];
  }
  function plain(text) {
    return oneLine(text.split('\n').map(line => {
      let before;
      line = line.trimStart();
      do {
        before = line;
        line = line.replace(/^#+(?= |$)\s*/, '').replace(/^>\s*/, '').replace(/^[-*+] \s*/, '').replace(/^\d{1,3}[.)] \s*/, '').replace(/^\[[ xX]\] \s*/, '');
      } while (line !== before);
      return line.replace(/\[\[([^\]]*)\]\]/g, (_, inner) => inner.split('|').pop().trim()).replace(/[*`]/g, '');
    }).join(' '));
  }
  // Position in the original text of the character at `at` in the folded text.
  function original(body, at) {
    for (let i = 0, seen = 0; i < body.length; i++) {
      if (body[i] === '*' || body[i] === '`') continue;
      if (seen++ === at) return i;
    }
    return body.length;
  }
  // The app measures in bytes, so a dash or an accent counts for more.
  const size = text => new TextEncoder().encode(text).length;
  function snippet(body, at) {
    let start = Math.max(0, at - 48), end = Math.min(body.length, at + 132);
    while (start < at && size(body.slice(start, at)) > 48) start++;
    while (end > at && size(body.slice(at, end)) > 132) end--;
    const before = body.slice(start, at), gap = before.lastIndexOf('\n\n');
    if (gap >= 0) start += gap + 2;
    else if (start > 0) { const space = before.search(/\s/); if (space >= 0) start += space; }
    if (end < body.length) {
      const tail = body.slice(at, end);
      let last = tail.length - 1;
      while (last >= 0 && !/\s/.test(tail[last])) last--;
      if (last > 66) end = at + last;
    }
    const text = plain(body.slice(start, end));
    return text && (body.slice(0, start).trim() ? '…' : '') + text + (body.slice(end).trim() ? '…' : '');
  }
  function search(query) {
    const q = parse(query), items = list();
    if (!q.terms.length && !q.tags.length && !q.kinds.length && q.pinned === null) return items.map(item => ({ item, score: 0, snippet: '' }));
    const hits = [];
    items.forEach((item, index) => {
      if (q.kinds.length && !q.kinds.includes(item.kind)) return;
      if (q.pinned !== null && item.pinned !== q.pinned) return;
      const title = fold(item.title), tags = item.tags.map(fold), body = fold(item.body.replace(/[*`]/g, '').replace(/[\n\t\r]/g, ' '));
      let score = 0, first = -1;
      const all = q.tags.every(wanted => {
        const best = tags.reduce((b, tag) => Math.max(b, tag === wanted ? 50 : tag.startsWith(wanted) ? 35 : 0), 0);
        score += best;
        return best > 0;
      }) && q.terms.every(term => {
        const t = titleScore(title, term), g = tagScore(tags, term), b = bodyScore(body, term);
        if (!t && !g && !b) return false;
        score += t + g + (b ? b[0] : 0);
        if (first < 0 && b) first = b[1];
        return true;
      });
      if (!all) return;
      if (q.terms.length > 1 && title.includes(q.terms.join(' '))) score += 40;
      if (score > 0 && item.pinned) score += 2;
      hits.push({ item, index, score, snippet: first < 0 ? '' : snippet(item.body, original(item.body, first)) });
    });
    return hits.sort((a, b) => b.score - a.score || a.index - b.index);
  }
  // Splits text into [text, isMatch] pieces for highlighting.
  function pieces(text, query) {
    const q = parse(query), folded = fold(text), marks = [], out = [];
    q.terms.concat(q.tags).filter(Boolean).forEach(needle => {
      for (let at = folded.indexOf(needle); at >= 0; at = folded.indexOf(needle, at + needle.length)) marks.push([at, at + needle.length]);
    });
    if (!marks.length || folded.length !== text.length) return [[text, false]];
    let pos = 0;
    marks.sort((a, b) => a[0] - b[0]).forEach(m => {
      if (m[1] <= pos) return;
      const from = Math.max(m[0], pos);
      if (from > pos) out.push([text.slice(pos, from), false]);
      out.push([text.slice(from, m[1]), true]);
      pos = m[1];
    });
    if (pos < text.length) out.push([text.slice(pos), false]);
    return out;
  }

  function topics() {
    const count = {};
    list().forEach(item => item.tags.forEach(tag => { count[tag] = (count[tag] || 0) + 1; }));
    return Object.entries(count).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }
  const questions = () => list().map(item => ({ item, list: item.kind === 'sketch' ? [] : questionsOf(item) })).filter(group => group.list.length);
  function stats() {
    const n = { note: 0, chat: 0, source: 0, sketch: 0 };
    list().forEach(item => { n[item.kind]++; });
    return n;
  }

  // ---- The command line -------------------------------------------------------------

  const HELP = 'researchhub works on the same folder as the app.\n\n' +
    '  stats                         what is in the library\n  list [--kind note]            every item, newest first\n  search WORDS                  find items by title, tag and text\n' +
    '  read ITEM                     print an item\'s file\n  questions                     open questions, by note\n  links ITEM                    what it links to, and what links here\n' +
    '  topics                        tags with their counts\n  create --title T --body B     write a new note (--tags a,b --kind note)\n  update ITEM --title T         change title, --body or --tags\n' +
    '  pin ITEM, unpin ITEM          keep an item at the top\n  trash ITEM, trashed, restore  delete, look, and take back\n  export ITEM                   join a note with everything it links to';
  const READS = ['stats', 'list', 'search', 'read', 'questions', 'links', 'topics', 'trashed', 'help'];

  function split(line) {
    const out = [];
    let word = null, quote = '';
    for (const c of line) {
      if (quote) { if (c === quote) quote = ''; else word += c; }
      else if (c === '"' || c === "'" || c === '“' || c === '”') { quote = c === '“' || c === '”' ? '”' : c; word = word || ''; }
      else if (/\s/.test(c)) { if (word !== null) out.push(word); word = null; }
      else word = (word || '') + c;
    }
    if (word !== null) out.push(word);
    return out;
  }
  function pick(query) {
    const want = fold(oneLine(query)), items = list();
    const found = items.filter(i => i.path === query);
    const near = found.length ? found : items.filter(i => fold(i.title) === want || fold(i.path.split('/').pop()) === want || fold(stem(i.path)) === want);
    if (near.length === 1) return near[0];
    if (near.length) throw new Error(`${near.length} items go by ${query}. Name one of: ${near.map(i => i.path).join(', ')}`);
    const close = items.filter(i => fold(i.title).startsWith(want));
    throw new Error(`no item at ${query}` + (close.length ? `. Did you mean: ${close.map(i => i.path).join(', ')}` : ''));
  }
  const kindOf = value => { if (!FOLDERS[value]) throw new Error(`unknown --kind "${value}" (use note, chat, source or sketch)`); return value; };

  function command(words) {
    const name = words[0], flags = {}, rest = [], entry = item => `${item.path}  ${item.title}`;
    for (let i = 1; i < words.length; i++) {
      if (words[i].startsWith('--')) flags[words[i].slice(2)] = words[i] === '--json' ? true : words[++i] || '';
      else rest.push(words[i]);
    }
    const target = rest.join(' ');
    const need = () => { if (!target) throw new Error('missing item path'); return pick(target); };
    const text = value => String(value || '').replace(/\\n/g, '\n');
    const tags = () => flags.tags === undefined ? undefined : flags.tags.split(',').map(tag => tag.trim().replace(/^#/, '')).filter(Boolean);
    switch (name) {
      case 'stats': { const n = stats(); return `root Documents/ResearchHub\nitems ${list().length} (notes ${n.note}, chats ${n.chat}, sources ${n.source}, sketches ${n.sketch})\ntrash ${bin.length}`; }
      case 'list': {
        const kind = flags.kind && kindOf(flags.kind);
        return list().filter(i => !kind || i.kind === kind).map(i => `${i.pinned ? '* ' : '  '}${i.date}  ${i.kind.padEnd(8)}  ${i.title}  ${i.path}`).join('\n');
      }
      case 'search': {
        const hits = search(target).slice(0, 20);
        return hits.map(hit => `[${String(hit.score).padStart(4)}] ${entry(hit.item)}\n       ${hit.snippet}`).join('\n') || `no matches for ${target}`;
      }
      case 'read': return need().text.trimEnd();
      case 'questions': return questions().map(g => [g.item, g.list.filter(q => !q.done)]).filter(g => g[1].length).map(g => `${entry(g[0])}\n${g[1].map(q => '  [ ] ' + strip(q.text)).join('\n')}`).join('\n') || 'no open questions';
      case 'links': {
        const item = need(), all = links(item), rows = array => array.length ? array.map(row => '  ' + row).join('\n') : '  nothing';
        return `${entry(item)}\nlinks to\n${rows(all.filter(l => l.item).map(l => entry(l.item)))}\nlinked from\n${rows(backlinks(item).map(entry))}\nlinks that lead nowhere yet\n${rows(all.filter(l => !l.item).map(l => l.target))}`;
      }
      case 'topics': return topics().map(row => `${String(row[1]).padStart(4)}  #${row[0]}`).join('\n') || 'no tags yet';
      case 'pin': case 'unpin': { const item = need(); pin(item.path, name === 'pin', 'terminal'); return `${name}ned ${item.path}`; }
      case 'trash': { const item = need(); return `trashed ${item.path}\nin the trash as ${trash(item.path, 'terminal').file}`; }
      case 'trashed': return bin.map(entry => `${entry.day}  ${entry.item.kind.padEnd(8)}  ${entry.item.title}  ${entry.file}`).join('\n') || 'the trash is empty';
      case 'restore': { const item = restore(target, 'terminal'); if (!item) throw new Error(target ? `nothing in the trash at ${target}` : 'the trash is empty'); return `restored ${item.path}`; }
      case 'create': {
        if (!flags.title) throw new Error('missing --title');
        const kind = flags.kind ? kindOf(flags.kind) : 'note';
        if (kind === 'sketch') throw new Error('sketches are drawn in the app');
        return `created ${create({ kind, title: flags.title, body: text(flags.body), tags: tags() }, 'terminal').path}`;
      }
      case 'update': {
        const item = need(), change = {};
        if (flags.title) change.title = flags.title;
        if (flags.body !== undefined) change.body = text(flags.body);
        if (flags.tags !== undefined) change.tags = tags();
        if (!Object.keys(change).length) throw new Error('nothing to update (use --title, --body or --tags)');
        const next = update(item.path, change, 'terminal');
        return `updated ${next.path}\nrevision ${next.revision}`;
      }
      case 'export': { const out = exportItem(need().path, 'terminal'); return `exported ${out.path} (${out.linked} linked)`; }
      case undefined: case 'help': case '--help': return HELP;
      default: return `unknown command: ${name}\n\n${HELP}`;
    }
  }
  const everything = () => list().map(i => i.path).concat(Object.keys(exported));
  // Runs one typed line. `reads` says that running it again changes nothing.
  function run(line) {
    const words = split(line.trim().replace(/^\$\s*/, '')), name = words[0];
    if (!name) return { out: '', reads: true };
    if (name === 'clear') return { out: '', clear: true, reads: true };
    if (name === 'help') return { out: HELP, reads: true };
    if (name === 'pwd') return { out: 'Documents/ResearchHub', reads: true };
    if (name === 'ls') {
      const folder = (words[1] || '').replace(/^\.?\/|\/$/g, ''), all = everything();
      const inside = all.filter(path => path.startsWith(folder + '/')).map(path => path.slice(folder.length + 1)).sort();
      return { out: folder ? inside.join('\n') || `ls: ${folder}: No such file or directory` : [...new Set(all.map(path => path.split('/')[0] + '/'))].sort().join('\n'), reads: true };
    }
    if (name === 'cat') {
      const path = words.slice(1).join(' ').replace(/^\.\//, ''), text = files[path] ? files[path].text : exported[path];
      return { out: text ? text.trimEnd() : `cat: ${path || 'which file?'}: No such file or directory`, reads: true };
    }
    if (name !== 'researchhub') return { out: `${name}: command not found. Try help.`, reads: true };
    try { return { out: command(words.slice(1)), reads: !words[1] || READS.includes(words[1]) }; }
    catch (error) { return { out: 'error: ' + error.message, reads: true, failed: true }; }
  }

  // ---- The agent server ----------------------------------------------------------------

  const brief = item => ({ date: item.date, modified: item.modified, path: item.path, pinned: item.pinned, read: item.read });
  const about = item => ({ tags: item.tags, title: item.title, type: item.kind, url: item.sources[0] ? item.sources[0].url : null });
  function tool(name, args) {
    if (name === 'rh_read') {
      const item = pick(args.path);
      return [item.body.trimEnd(), Object.assign(brief(item), { revision: item.revision, sources: item.sources.map(s => ({ note: s.note, title: s.title, url: s.url })) }, about(item))];
    }
    if (name === 'rh_search') {
      const hits = search(args.query);
      return [{ items: hits.slice(0, args.limit || 20).map(hit => Object.assign(brief(hit.item), { score: hit.score, snippet: hit.snippet }, about(hit.item))), total: hits.length }];
    }
    if (name === 'rh_questions') {
      const groups = questions().map(g => ({ item: g.item, open: g.list.filter(q => !q.done) })).filter(g => g.open.length);
      return [{ items: groups.map(g => ({ answered: questionsOf(g.item).length - g.open.length, open: g.open.length, path: g.item.path, questions: g.open.map(q => ({ answered: false, question: strip(q.text) })), title: g.item.title, type: g.item.kind })), total: groups.length }];
    }
    if (name === 'rh_create') {
      const item = create({ kind: args.type, title: args.title, body: args.body, tags: args.tags }, 'agent');
      return [Object.assign(brief(item), { revision: item.revision }, about(item))];
    }
    throw new Error('unknown tool');
  }

  seed();
  return {
    TODAY, FOLDERS, fold, slug, words, readTime, strip, excerpt, outline, tasks, questionsOf, parseFile, fileText, revisionOf, oneLine,
    all: list, get, resolve, links, backlinks, create, update, write, settle, setTask, pin, trash, restore, purge, export: exportItem,
    trashed: () => bin.slice(), exports: () => Object.entries(exported).map(row => ({ path: row[0], text: row[1] })),
    reset: () => { seed(); tell('reset', '', 'app'); },
    on: fn => { listeners.push(fn); return () => { listeners = listeners.filter(other => other !== fn); }; },
    search, pieces, topics, questions, stats, run, tool
  };
});
