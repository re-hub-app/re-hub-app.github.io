// Writing and drawing in the demo window. The window itself is in demo.js.
(function () {
  'use strict';

  const R = window.Rehub;
  if (!R) return;
  const { lib, sketch, views, h, ic, iconButton, button, kbd, some } = R;

  // Leaving with unsaved work asks first, in the words of the app.
  function guard(app, at, run) {
    if (!app.dirty) return run();
    const live = at.live, name = live.title.value.trim();
    app.ask('Unsaved changes', `Save changes to ${name ? `“${name}”` : 'this untitled draft'}?`, [
      ['Save', () => live.save(run)], ['Discard', () => { app.dirty = null; run(); }, 'bt--bad'], ['Keep editing', () => live.title.isConnected && live.focus()]
    ], 'Enter activates the focused button · Esc keeps editing');
  }
  // Keeps the "Saved" words and the mark on the Save button right.
  function mark(app, live, dirty) {
    const was = app.dirty;
    app.dirty = dirty ? live : null;
    if (live.state) { live.state.textContent = dirty ? 'Not saved yet' : 'Saved'; live.state.classList.toggle('is-on', !dirty); }
    if (!was !== !dirty) app.frame.classList.toggle('is-dirty', dirty);
  }
  const saveTools = (app, live) => {
    live.state = h('span', { class: 'saved' });
    mark(app, live, !!app.dirty);
    return [live.state, !app.narrow && kbd(R.MOD + 'S'), h('button', { type: 'button', class: 'bt bt--do', 'data-key': 'save', onclick: () => live.save() }, ic('save'), 'Save')];
  };

  // ---- Writing ---------------------------------------------------------------------

  // Markdown with its marks coloured. Every character stays where it is, so the
  // text field can lie exactly on top.
  const PIECE = /(`[^`\n]+`)|(\[\[[^\]\n]*\]\])|(!?\[[^\]\n]*\]\([^)\s]*\))|(\*\*[^*\n]+\*\*)|(\*[^*\s][^*\n]*\*|(?<![\p{L}\p{N}])_[^_\n]+_)|(~~[^~\n]+~~)|(https?:\/\/[^\s<>)]+)/gu;
  function coloured(text) {
    const out = [];
    let code = false;
    const inline = line => {
      let last = 0;
      for (const m of line.matchAll(PIECE)) {
        if (m.index > last) out.push(line.slice(last, m.index));
        out.push(h('span', { class: m[1] ? 'c-code' : m[2] || m[3] || m[7] ? 'c-link' : m[4] ? 'c-strong' : m[5] ? 'c-em' : 'c-off', text: m[0] }));
        last = m.index + m[0].length;
      }
      out.push(line.slice(last));
    };
    text.split('\n').forEach((line, i) => {
      if (i) out.push('\n');
      const start = line.match(/^(\s*(?:[-*+]|\d{1,3}[.)])\s+(?:\[[ xX]\]\s)?|\s*>\s?)(.*)$/);
      if (/^\s*(```|~~~)/.test(line)) { code = !code; out.push(h('span', { class: 'c-mark', text: line })); }
      else if (code) out.push(h('span', { class: 'c-code', text: line }));
      else if (/^ {0,3}#{1,6} /.test(line)) out.push(h('span', { class: 'c-head', text: line }));
      else if (start) { out.push(h('span', { class: 'c-mark', text: start[1] })); inline(start[2]); }
      else inline(line);
    });
    out.push('\n\u200b');
    return out;
  }
  R.coloured = coloured;

  const LIST = /^(\s*)([-*+]|(\d{1,3})([.)]))(\s+)(\[[ xX]\]\s+)?(.*)$/;
  const MODES = [['write', 'edit', 'Write'], ['both', 'split', 'Side by side'], ['read', 'eye', 'Preview']];

  function editor(app, at) {
    const item = at.path && lib.get(at.path), live = at.live = { kind: item ? item.kind : at.kind || 'note', base: item && item.revision, sources: item ? item.sources.map(s => Object.assign({}, s)) : [], mode: 'both', wide: false };
    const field = (className, value, hint, label) => h('input', { type: 'text', class: className, value, placeholder: hint, 'aria-label': label, autocomplete: 'off', oninput: () => mark(app, live, true) });
    live.title = field('ed__title', item ? item.title : at.title || '', 'Title', 'Title');
    live.tags = field('ed__tags', item ? item.tags.join(', ') : '', 'Tags, with commas between them', 'Tags, with commas between them');
    live.tags.setAttribute('autocapitalize', 'off');
    const text = live.text = h('textarea', { class: 'ed__text', 'aria-label': 'Text, in Markdown', placeholder: 'Write in Markdown. Type [[ to link another item.', spellcheck: 'false', value: item ? item.body : '' });
    const paint = h('pre', { class: 'ed__paint', 'aria-hidden': 'true' }), sheet = h('div', { class: 'ed__sheet' }, paint, text);
    const write = h('div', { class: 'ed__write' }, sheet), preview = h('div', { class: 'ed__read md', tabindex: '0', role: 'region', 'aria-label': 'Preview' });
    const count = h('span'), body = h('div', { class: 'ed__body' }, write, preview), modes = h('div', { class: 'seg', role: 'group', 'aria-label': 'View' }), kinds = h('div', { class: 'pills', role: 'group', 'aria-label': 'Kind' });
    const srcs = h('div', { class: 'ed__srcs' });
    let picker = null;

    // ---- What follows the text

    const place = () => {
      const before = text.value.slice(0, text.selectionStart).split('\n'), n = lib.words(text.value);
      count.textContent = `Ln ${before.length}, Col ${before[before.length - 1].length + 1} · ${some(n, 'word')} · ${text.value.length} characters · ${lib.readTime(text.value)} read`;
    };
    const redraw = () => {
      paint.replaceChildren(...coloured(text.value));
      preview.replaceChildren(...R.markdown(text.value, {
        open: other => app.go('reader', { path: other.path }), lost: title => app.toast(`No item titled “${title}” yet`),
        away: (url, event) => { if (/^https?:\/\/example\./i.test(url)) { event.preventDefault(); app.toast('A made-up address, so there is nothing to open'); } },
        task: (nth, done) => { text.value = lib.settle(text.value, nth, done); changed(); }
      }, 2));
      if (!text.value.trim()) preview.append(h('p', { class: 'say', text: 'The preview follows while you type.' }));
      place();
    };
    const changed = () => { mark(app, live, true); redraw(); };
    const put = words => {
      text.focus({ preventScroll: true });
      if (!document.execCommand('insertText', false, words)) { text.setRangeText(words, text.selectionStart, text.selectionEnd, 'end'); changed(); }
    };
    const swap = (from, to, words, a, b) => {
      text.setSelectionRange(from, to);
      if (words) put(words); else { text.focus({ preventScroll: true }); if (!document.execCommand('delete')) { text.setRangeText('', from, to, 'end'); changed(); } }
      if (a !== undefined) text.setSelectionRange(a, b);
    };

    // ---- The toolbar

    const wrap = (sign, end, hint) => {
      const a = text.selectionStart, b = text.selectionEnd, v = text.value, inside = v.slice(a, b);
      if (v.slice(a - sign.length, a) === sign && v.slice(b, b + end.length) === end) swap(a - sign.length, b + end.length, inside, a - sign.length, b - sign.length);
      else swap(a, b, sign + (inside || hint) + end, a + sign.length, a + sign.length + (inside || hint).length);
    };
    const lead = make => {
      const v = text.value, a = v.lastIndexOf('\n', text.selectionStart - 1) + 1, stop = v.indexOf('\n', text.selectionEnd), b = stop < 0 ? v.length : stop;
      const rows = v.slice(a, b).split('\n'), next = make(rows).join('\n');
      swap(a, b, next, a + next.length, a + next.length);
    };
    const bare = row => row.replace(/^(\s*)(#{1,6} |> |[-*+] (?:\[[ xX]\] )?|\d{1,3}[.)] )/, '$1');
    const start = (sign, test) => lead(rows => rows.every(row => test.test(row)) ? rows.map(bare) : rows.map((row, i) => (typeof sign === 'function' ? sign(i) : sign) + bare(row)));
    const tools = [
      ['h', 'Heading', () => start('## ', /^#{1,6} /)], ['b', `Bold (${R.MOD}B)`, () => wrap('**', '**', 'bold')], ['i', `Italic (${R.MOD}I)`, () => wrap('*', '*', 'italic')],
      ['code', 'Code', () => wrap('`', '`', 'code')], ['source', 'Link another item', () => { put('[['); suggest(); }], null,
      ['bullets', 'List', () => start('- ', /^\s*[-*+] (?!\[)/)], ['numbers', 'Numbered list', () => start(i => `${i + 1}. `, /^\s*\d+[.)] /)], ['tasks', 'Tasks', () => start('- [ ] ', /^\s*[-*+] \[/)], null,
      ['quote', 'Quote', () => start('> ', /^> /)], ['block', 'Code block', () => { const inside = text.value.slice(text.selectionStart, text.selectionEnd); put('```\n' + inside + '\n```\n'); }]
    ];
    const bar = h('div', { class: 'ed__bar', role: 'toolbar', 'aria-label': 'Formatting' }, tools.map(tool => tool ? iconButton(tool[0], tool[1], tool[2], { onpointerdown: event => event.preventDefault() }) : h('i')));

    // ---- Linking: a list of items under two square brackets

    const shut = () => { if (picker) { picker.box.remove(); picker = null; text.removeAttribute('aria-activedescendant'); text.removeAttribute('aria-controls'); } };
    function suggest() {
      const caret = text.selectionStart, m = text.selectionEnd === caret && text.value.slice(0, caret).match(/\[\[([^[\]\n]*)$/);
      if (!m) return shut();
      const want = lib.fold(m[1]).trim(), rows = lib.all().filter(other => other.path !== at.path && lib.fold(other.title).includes(want)).slice(0, 6);
      shut();
      if (!rows.length) return;
      const take = other => { const tail = text.value.slice(caret).startsWith(']]') ? 2 : 0; shut(); swap(caret - m[1].length, caret + tail, other.title + ']]'); R.did('linked', app); };
      const id = 'link' + R.apps.indexOf(app), box = h('div', { class: 'ed__link card', role: 'listbox', id, 'aria-label': 'Items to link' }, rows.map((other, i) => h('div', { role: 'option', id: id + '-' + i, onpointerdown: event => { event.preventDefault(); take(other); } }, ic(other.kind), h('span', { text: other.title }))));
      picker = { box, on: 0, take: () => take(rows[picker.on]), go: step => { picker.on = (picker.on + step + rows.length) % rows.length; [...box.children].forEach((row, i) => row.setAttribute('aria-selected', String(i === picker.on))); text.setAttribute('aria-activedescendant', id + '-' + picker.on); } };
      sheet.append(box);
      text.setAttribute('aria-controls', id);
      picker.go(0);
      const spot = where(caret - m[1].length - 2), wide = sheet.clientWidth;
      box.style.left = Math.max(8, Math.min(spot.x, wide - box.offsetWidth - 8)) + 'px';
      box.style.top = spot.y + 4 + 'px';
      const low = box.getBoundingClientRect().bottom - write.getBoundingClientRect().bottom;
      if (low > 0) write.scrollTop += low + 8;
    }
    // Where a character is drawn, measured on the coloured copy.
    function where(offset) {
      const walk = document.createTreeWalker(paint, NodeFilter.SHOW_TEXT), range = document.createRange(), base = sheet.getBoundingClientRect();
      let left = offset;
      while (walk.nextNode()) {
        const node = walk.currentNode;
        if (left <= node.data.length) { range.setStart(node, left); range.setEnd(node, Math.min(node.data.length, left + 1)); const r = range.getClientRects()[0] || node.parentNode.getBoundingClientRect(); return { x: r.left - base.left, y: r.bottom - base.top }; }
        left -= node.data.length;
      }
      return { x: 24, y: 40 };
    }

    text.addEventListener('input', () => { changed(); suggest(); });
    ['click', 'keyup'].forEach(name => text.addEventListener(name, event => { place(); if (name === 'click' || /^(Arrow(Left|Right)|Home|End)$/.test(event.key)) suggest(); }));
    text.addEventListener('blur', shut);
    text.addEventListener('keydown', event => {
      const mod = event.metaKey || event.ctrlKey, low = event.key.toLowerCase();
      if (event.isComposing) return;
      if (picker) {
        const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
        if (step) { event.preventDefault(); return picker.go(step); }
        if (event.key === 'Tab' || event.key === 'Enter' && !mod) { event.preventDefault(); return picker.take(); }
        if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); return shut(); }
      }
      if (mod && (low === 'b' || low === 'i')) { event.preventDefault(); return low === 'b' ? wrap('**', '**', 'bold') : wrap('*', '*', 'italic'); }
      if (event.key !== 'Enter' || mod || event.shiftKey || text.selectionStart !== text.selectionEnd) return;
      // A new line in a list starts with the next bullet, number or box.
      const v = text.value, a = v.lastIndexOf('\n', text.selectionStart - 1) + 1, m = v.slice(a, text.selectionStart).match(LIST);
      if (!m) return;
      event.preventDefault();
      if (!m[7].trim()) return swap(a, text.selectionStart, '');
      put(`\n${m[1]}${m[3] ? +m[3] + 1 + m[4] : m[2]}${m[5]}${m[6] ? '[ ] ' : ''}`);
    });
    write.addEventListener('scroll', () => { const room = write.scrollHeight - write.clientHeight; if (room > 0 && live.mode === 'both') preview.scrollTop = write.scrollTop / room * (preview.scrollHeight - preview.clientHeight); });

    // ---- Kind, view and sources

    const drawModes = () => {
      const list = app.narrow ? MODES.filter(mode => mode[0] !== 'both') : MODES, now = app.narrow && live.mode === 'both' ? 'write' : live.mode;
      modes.replaceChildren(...list.map(mode => h('button', { type: 'button', 'aria-pressed': String(mode[0] === now), 'aria-label': mode[2], title: mode[2], onclick: () => { live.mode = mode[0]; drawModes(); modes.querySelector('[aria-pressed="true"]').focus({ preventScroll: true }); } }, ic(mode[1]))));
      body.dataset.mode = now;
      bar.hidden = now === 'read';
    };
    live.fit = drawModes;
    const drawKinds = () => kinds.replaceChildren(...['note', 'chat', 'source'].map(kind => h('button', { type: 'button', class: 'pill', 'aria-pressed': String(kind === live.kind), onclick: event => { live.kind = kind; mark(app, live, true); drawKinds(); if (event.detail === 0) kinds.querySelector('[aria-pressed="true"]').focus({ preventScroll: true }); } }, ic(kind), R.NAMES[kind])));
    const drawSources = () => {
      const cell = (source, key, hint) => h('input', { type: key === 'url' ? 'url' : 'text', value: source[key] || '', placeholder: hint, 'aria-label': hint, autocomplete: 'off', oninput: event => { source[key] = event.target.value; mark(app, live, true); } });
      srcs.replaceChildren(h('button', { type: 'button', class: 'quiet', 'aria-expanded': String(live.wide), onclick: () => { live.wide = !live.wide; drawSources(); srcs.firstChild.focus({ preventScroll: true }); } }, ic(live.wide ? 'down' : 'right', 'ic--s'), 'Sources', live.sources.length > 0 && h('small', { text: ' · ' + live.sources.length })),
        ...(live.wide ? [...live.sources.map((source, i) => h('div', { class: 'ed__src' }, cell(source, 'title', 'Title of the source'), cell(source, 'url', 'https://'), iconButton('x', 'Remove this source', () => { live.sources.splice(i, 1); mark(app, live, true); drawSources(); }))),
          h('button', { type: 'button', class: 'quiet', onclick: () => { live.sources.push({ title: '', url: '', note: '' }); drawSources(); const rows = srcs.querySelectorAll('.ed__src'); rows[rows.length - 1].querySelector('input').focus({ preventScroll: true }); } }, ic('plus', 'ic--s'), 'Add a source')] : []));
    };

    // ---- Saving

    const fields = () => ({ kind: live.kind, title: live.title.value.trim() || (text.value.trim().split('\n')[0] || '').replace(/^#+\s*/, '').slice(0, 60).trim() || 'Untitled', body: text.value, tags: [...new Set(live.tags.value.split(/[,\s]+/).map(tag => tag.replace(/^#/, '').trim().toLowerCase()).filter(Boolean))], sources: live.sources.filter(source => (source.title || source.url || '').trim()) });
    live.load = other => {
      Object.assign(live, { kind: other.kind, base: other.revision, sources: other.sources.map(s => Object.assign({}, s)) });
      live.title.value = other.title; live.tags.value = other.tags.join(', '); text.value = other.body;
      drawKinds(); drawSources(); redraw();
      mark(app, live, false);
    };
    const keep = (then, fresh) => {
      const known = !fresh && at.path && lib.get(at.path);
      live.busy = true;
      const saved = known ? lib.update(at.path, fields()) : lib.create(fields());
      live.busy = false;
      at.path = saved.path;
      live.base = saved.revision;
      live.title.value = saved.title;
      live.tags.value = saved.tags.join(', ');
      mark(app, live, false);
      app.refresh();
      app.toast(known ? 'Saved' : `Saved as “${saved.title}”`, 'Show file', () => app.disk(saved.path));
      R.did('write', app);
      if (then) then(saved);
    };
    live.save = then => {
      if (!live.title.value.trim() && !text.value.trim()) return app.toast('Write something before saving.');
      const now = at.path && lib.get(at.path);
      if (!now || now.revision === live.base) return keep(then);
      app.ask('Changed on disk', `“${now.title}” was saved by an agent or another app while you were editing. Keep mine replaces that version. Load theirs drops your changes.`,
        [['Save mine as a copy', () => { live.title.value = fields().title + ' (copy)'; keep(then, true); }], ['Keep mine', () => keep(then)], ['Load theirs', () => { live.load(lib.get(at.path)); if (then) then(lib.get(at.path)); }]]);
    };
    live.focus = () => (live.title.value ? text : live.title).focus({ preventScroll: true });

    drawKinds(); drawModes(); drawSources();
    live.redraw = redraw;
    redraw();
    return h('div', { class: 'ed' }, h('div', { class: 'ed__top' }, kinds, modes),
      h('div', { class: 'ed__head' }, live.title, h('label', { class: 'ed__tagrow' }, ic('tag'), live.tags), srcs), bar, body,
      h('div', { class: 'ed__foot' }, count, h('span', { text: `Markdown · [[ links an item · ${R.MOD}Enter saves and closes` })));
  }

  views.editor = {
    holds: true,
    crumbs: (app, at) => { const item = at.path && lib.get(at.path); return [['Home', () => app.go('home')], item ? [item.title, () => app.go('reader', { path: item.path })] : null, [item ? 'Edit' : 'New ' + R.NAMES[at.live ? at.live.kind : at.kind || 'note'].toLowerCase()]].filter(Boolean); },
    tools: (app, at) => { if (!at.live) return []; if (at.live.fit) at.live.fit(); return saveTools(app, at.live); },
    draw: editor,
    shown(app, at, quiet) { app.redrawTop(); if (!(quiet && quiet.still)) at.live.focus(); },
    guard,
    close(app) { app.dirty = null; app.frame.classList.remove('is-dirty'); },
    // Someone else saved or removed the same item: take it over, unless there is work here.
    heard(app, at, event) {
      const live = at.live, item = at.path && lib.get(at.path);
      if (!live || live.busy || event.type === 'reset' || !at.path || event.path !== at.path && event.from !== at.path) return;
      if (!item) { at.path = null; mark(app, live, true); app.toast('This item was moved to the trash. Saving makes a new one.'); }
      else if (item.revision !== live.base && !app.dirty) { live.load(item); app.toast('Changed elsewhere, so the newest text is shown'); }
    },
    keys(app, at, event) {
      const mod = event.metaKey || event.ctrlKey, low = event.key.toLowerCase();
      if (mod && low === 's') at.live.save();
      else if (mod && event.key === 'Enter') at.live.save(saved => app.go('reader', { path: saved.path }, { replace: true }));
      else return false;
      return true;
    }
  };

  // ---- Drawing ------------------------------------------------------------------------

  const TOOLS = [['select', 'select', 'Select', 'V', 'Drag to move · Delete removes'], ['pen', 'squiggle', 'Pen', 'P', 'Drag to draw'], ['line', 'line', 'Line', 'L', 'Drag to draw · Shift snaps to 45°'],
    ['rect', 'rect', 'Box', 'R', 'Drag to draw · Shift makes a square'], ['ellipse', 'ellipse', 'Circle', 'O', 'Drag to draw · Shift makes a circle'], ['arrow', 'arrow', 'Arrow', 'A', 'Drag to draw · Shift snaps to 45°'],
    ['text', 'text', 'Text', 'T', 'Click to type · Enter places the text'], ['eraser', 'eraser', 'Eraser', 'E', 'Click or drag across shapes to erase them']];
  const WIDTHS = [[2, 'Thin'], [4, 'Medium'], [7, 'Thick']];
  const CLEAR = { ink: 'transparent', accent: 'transparent', muted: 'transparent', paper: 'transparent' };

  function studio(app, at) {
    const item = at.path && lib.get(at.path), doc = item && item.doc || {};
    const live = at.live = { mode: doc.flow !== undefined ? 'flow' : 'draw', w: doc.w || 900, h: doc.h || 520, shapes: JSON.parse(JSON.stringify(doc.shapes || at.shapes || [])), flow: doc.flow !== undefined ? doc.flow : sketch.charts[0][1], base: item && item.revision, tool: item || at.shapes ? 'select' : 'pen', colour: 'ink', wide: 2, chosen: [], undo: [], redo: [], zoom: 0 };
    live.title = h('input', { type: 'text', class: 'st__name', value: item ? item.title : at.title || '', placeholder: 'Untitled sketch', 'aria-label': 'Name of the sketch', autocomplete: 'off', oninput: () => mark(app, live, true) });
    const page = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), room = h('div', { class: 'st__room' }), bar = h('div', { class: 'st__bar', role: 'toolbar', 'aria-label': 'Drawing tools' });
    const hint = h('span', { class: 'st__hint' }), zoom = h('div', { class: 'st__zoom' }), pills = h('div', { class: 'pills', role: 'group', 'aria-label': 'Kind of sketch' }), box = h('div', { class: 'st' });
    let going = null, typing = null;

    const changed = () => mark(app, live, true);
    const note = () => { live.undo.push(JSON.stringify(live.shapes)); if (live.undo.length > 80) live.undo.shift(); live.redo = []; changed(); };
    const step = (from, to) => { if (!live[from].length) return; live[to].push(JSON.stringify(live.shapes)); live.shapes = JSON.parse(live[from].pop()); live.chosen = []; changed(); paint(); drawBar(); };

    // ---- The page

    page.setAttribute('viewBox', `0 0 ${live.w} ${live.h}`);
    page.setAttribute('class', 'st__page');
    page.setAttribute('role', 'img');
    const group = s => { const wide = Object.assign({}, s, { w: Math.max(18, (s.w || 2) + 12), c: 'ink', dash: false, t: s.t === 'arrow' ? 'line' : s.t }); return sketch.draw(s, sketch.SCREEN) + (s.t === 'text' ? '' : sketch.draw(wide, CLEAR)); };
    function paint() {
      page.innerHTML = `<g class="st__shapes">${live.shapes.map((s, i) => `<g data-i="${i}">${group(s)}</g>`).join('')}</g><g class="st__over"></g>`;
      page.setAttribute('aria-label', `Drawing page, ${some(live.shapes.length, 'shape')}`);
      outline();
      empty.hidden = live.shapes.length > 0 || !!going;
    }
    const boxOf = i => page.querySelector(`[data-i="${i}"]`).getBBox();
    function outline() {
      const over = page.querySelector('.st__over');
      over.innerHTML = live.chosen.map(i => { const b = boxOf(i); return `<rect class="st__pick" x="${b.x - 7}" y="${b.y - 7}" width="${b.width + 14}" height="${b.height + 14}" rx="4"/>`; }).join('');
      if (going && going.t === 'area') { const r = square(going.a, going.b); over.innerHTML += `<rect class="st__area" x="${r.x}" y="${r.y}" width="${r.W}" height="${r.H}"/>`; }
    }
    const square = (a, b) => ({ x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), W: Math.abs(a[0] - b[0]), H: Math.abs(a[1] - b[1]) });
    const point = event => { const m = page.getScreenCTM().inverse(), p = new DOMPoint(event.clientX, event.clientY).matrixTransform(m); return [Math.max(0, Math.min(live.w, p.x)), Math.max(0, Math.min(live.h, p.y))]; };
    // The shape under the pointer: a stroke first, then the smallest box around the spot.
    function hit(event, loose) {
      const node = document.elementsFromPoint(event.clientX, event.clientY).map(el => page.contains(el) && el.closest('[data-i]')).find(Boolean);
      if (node) return +node.dataset.i;
      const p = point(event), inside = live.shapes.map((s, i) => [i, boxOf(i), s]).filter(e => (loose || e[2].t === 'text') && p[0] >= e[1].x - 4 && p[0] <= e[1].x + e[1].width + 4 && p[1] >= e[1].y - 4 && p[1] <= e[1].y + e[1].height + 4);
      return inside.length ? inside.sort((a, b) => a[1].width * a[1].height - b[1].width * b[1].height)[0][0] : -1;
    }
    const snap = (a, b, shift, line) => {
      if (!shift) return b;
      const dx = b[0] - a[0], dy = b[1] - a[1];
      if (line) { const turn = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * Math.PI / 4, far = Math.hypot(dx, dy); return [a[0] + far * Math.cos(turn), a[1] + far * Math.sin(turn)]; }
      const side = Math.max(Math.abs(dx), Math.abs(dy));
      return [a[0] + side * Math.sign(dx || 1), a[1] + side * Math.sign(dy || 1)];
    };
    const rub = event => { const i = hit(event); if (i < 0) return; if (!going.noted) { note(); going.noted = true; } live.shapes.splice(i, 1); paint(); };

    page.addEventListener('pointerdown', event => {
      if (event.button || going) return;
      if (typing) { typing(true); if (live.tool === 'text') return; }
      event.preventDefault();
      page.setPointerCapture(event.pointerId);
      app.view.focus({ preventScroll: true });
      const p = point(event), pen = { c: live.colour, w: live.wide };
      if (live.tool === 'text') return;
      if (live.tool === 'eraser') { going = { t: 'rub' }; rub(event); return; }
      if (live.tool === 'select') {
        const i = hit(event, true);
        if (i < 0) { live.chosen = []; going = { t: 'area', a: p, b: p }; }
        else { if (event.shiftKey) live.chosen = live.chosen.includes(i) ? live.chosen.filter(k => k !== i) : live.chosen.concat(i); else if (!live.chosen.includes(i)) live.chosen = [i]; going = { t: 'move', last: p }; }
        outline(); drawBar();
        return;
      }
      live.chosen = [];
      going = live.tool === 'pen' ? { t: 'pen', p: [p] } : live.tool === 'line' || live.tool === 'arrow' ? { t: live.tool, a: p, b: p } : { t: live.tool, from: p, x: p[0], y: p[1], W: 0, H: 0 };
      Object.assign(going, pen);
      empty.hidden = true;
      page.querySelector('.st__shapes').insertAdjacentHTML('beforeend', '<g class="st__new"></g>');
    });
    page.addEventListener('pointermove', event => {
      if (!going) return;
      const p = point(event);
      if (going.t === 'rub') return rub(event);
      if (going.t === 'area') { going.b = p; return outline(); }
      if (going.t === 'move') {
        const dx = p[0] - going.last[0], dy = p[1] - going.last[1];
        if (!going.noted && Math.hypot(dx, dy) < 3) return;
        if (!going.noted) { note(); going.noted = true; }
        live.chosen.forEach(i => { sketch.move(live.shapes[i], dx, dy); page.querySelector(`[data-i="${i}"]`).innerHTML = group(live.shapes[i]); });
        going.last = p;
        return outline();
      }
      if (going.t === 'pen') { const all = event.getCoalescedEvents ? event.getCoalescedEvents() : []; (all.length ? all : [event]).forEach(e => { const q = point(e), last = going.p[going.p.length - 1]; if (Math.hypot(q[0] - last[0], q[1] - last[1]) > 1.6) going.p.push(q); }); }
      else if (going.a) going.b = snap(going.a, p, event.shiftKey, true);
      else Object.assign(going, square(going.from, snap(going.from, p, event.shiftKey)));
      page.querySelector('.st__new').innerHTML = sketch.draw(going, sketch.SCREEN);
    });
    const end = event => {
      const done = going;
      going = null;
      if (!done) { if (live.tool === 'text' && event.type === 'pointerup' && !typing) writeAt(event); return; }
      if (done.t === 'area') {
        const r = square(done.a, done.b);
        live.chosen = live.shapes.map((s, i) => i).filter(i => { const b = boxOf(i); return b.x + b.width >= r.x && b.x <= r.x + r.W && b.y + b.height >= r.y && b.y <= r.y + r.H && r.W + r.H > 6; });
      } else if (done.t !== 'rub' && done.t !== 'move') {
        const small = done.a ? Math.hypot(done.b[0] - done.a[0], done.b[1] - done.a[1]) < 4 : !done.p && done.W + done.H < 6;
        if (!small && event.type !== 'pointercancel') { delete done.from; note(); live.shapes.push(done); R.did('draw', app); }
      }
      paint(); drawBar();
    };
    page.addEventListener('pointerup', end);
    page.addEventListener('pointercancel', end);

    // A field on the page itself, where the words will stand.
    function writeAt(event) {
      const i = hit(event), old = i >= 0 && live.shapes[i].t === 'text' ? live.shapes[i] : null, p = old ? [old.x, old.y] : point(event), size = old ? old.s : 12 + live.wide * 4;
      const scale = page.getBoundingClientRect().width / live.w, sheet = page.parentNode, input = h('input', { type: 'text', class: 'st__type', 'aria-label': 'Text on the drawing', value: old ? old.text : '', autocomplete: 'off' });
      input.style.cssText = `left:${p[0] / live.w * 100}%;top:${p[1] / live.h * 100}%;font-size:${Math.max(16, size * scale)}px;color:${sketch.SCREEN[old ? old.c : live.colour] || live.colour}`;
      if (old && old.mid) input.classList.add('is-mid');
      let over = false;
      typing = keep => {
        if (over) return;
        over = true; typing = null;
        const words = input.value.trim();
        input.remove();
        if (keep && words !== (old ? old.text : '')) { note(); if (!old) live.shapes.push({ t: 'text', c: live.colour, s: size, x: p[0], y: p[1], text: words }); else if (words) old.text = words; else live.shapes.splice(live.shapes.indexOf(old), 1); if (words) R.did('draw', app); paint(); drawBar(); }
      };
      input.addEventListener('keydown', e => { if (e.isComposing) return; if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); typing(e.key === 'Enter'); app.view.focus({ preventScroll: true }); } });
      input.addEventListener('blur', () => typing && typing(true));
      sheet.append(input);
      input.focus({ preventScroll: true });
    }

    // ---- Tools

    const pick = tool => { live.tool = tool; if (tool !== 'select') live.chosen = []; page.dataset.tool = tool; paint(); drawBar(); };
    const recolour = change => { if (live.chosen.length) { note(); live.chosen.forEach(i => Object.assign(live.shapes[i], live.shapes[i].t === 'text' && change.w ? { s: 12 + change.w * 4 } : change)); paint(); } };
    const drop = () => { if (!live.chosen.length) return; note(); live.shapes = live.shapes.filter((s, i) => !live.chosen.includes(i)); live.chosen = []; paint(); drawBar(); };
    function drawBar() {
      const kept = document.activeElement && bar.contains(document.activeElement) && document.activeElement.getAttribute('aria-label');
      hint.textContent = TOOLS.find(tool => tool[0] === live.tool)[4];
      bar.replaceChildren(
        h('span', { class: 'st__set', role: 'group', 'aria-label': 'Tools' }, TOOLS.map(tool => iconButton(tool[1], tool[2], () => pick(tool[0]), { 'aria-pressed': String(tool[0] === live.tool), title: `${tool[2]} (${tool[3]})` }))),
        h('span', { class: 'st__set', role: 'group', 'aria-label': 'Colours' }, sketch.COLOURS.map(c => h('button', { type: 'button', class: 'dye', style: `--dye:${sketch.SCREEN[c[0]] || c[0]}`, 'aria-label': c[1], title: c[1], 'aria-pressed': String(c[0] === live.colour), onclick: () => { live.colour = c[0]; recolour({ c: c[0] }); drawBar(); } }))),
        h('span', { class: 'st__set', role: 'group', 'aria-label': 'Line width' }, WIDTHS.map(w => h('button', { type: 'button', class: 'nib', style: `--nib:${w[0]}px`, 'aria-label': w[1], title: w[1], 'aria-pressed': String(w[0] === live.wide), onclick: () => { live.wide = w[0]; recolour({ w: w[0] }); drawBar(); } }))),
        h('span', { class: 'st__set' }, iconButton('undo', 'Undo', () => step('undo', 'redo'), { disabled: !live.undo.length }), iconButton('redo', 'Redo', () => step('redo', 'undo'), { disabled: !live.redo.length }),
          iconButton('trash', live.chosen.length ? 'Remove what is selected' : 'Clear the canvas (Undo brings it back)', () => { if (live.chosen.length) return drop(); note(); live.shapes = []; paint(); drawBar(); }, { disabled: !live.shapes.length })), hint);
      if (kept) { const again = [...bar.querySelectorAll('button')].find(b => b.getAttribute('aria-label') === kept && !b.disabled); (again || app.view).focus({ preventScroll: true }); }
    }

    // ---- Zoom. Zero means as large as fits.

    const empty = h('p', { class: 'st__empty', text: 'Pick a tool and draw on the page' }), sheet = h('div', { class: 'st__sheet' }, page, empty);
    const fitted = () => Math.max(.2, Math.min(1.6, (room.clientWidth - 32) / live.w, (room.clientHeight - 32) / live.h));
    live.fit = () => {
      if (!room.isConnected || live.mode !== 'draw') return;
      const z = live.zoom || fitted();
      sheet.style.width = Math.round(live.w * z) + 'px';
      const set = to => { live.zoom = to && Math.max(.25, Math.min(4, to)); live.fit(); };
      const kept = zoom.contains(document.activeElement) && document.activeElement.getAttribute('aria-label');
      zoom.replaceChildren(iconButton('minus', 'Zoom out', () => set(z / 1.25)), h('output', { text: Math.round(z * 100) + '%' }), iconButton('plus', 'Zoom in', () => set(z * 1.25)), iconButton('fit', 'Fit the page', () => set(0)));
      if (kept) { const again = zoom.querySelector(`[aria-label="${kept}"]`); if (again) again.focus({ preventScroll: true }); }
    };

    // ---- Flowchart

    const words = h('textarea', { class: 'flow__in', 'aria-label': 'Mermaid source', spellcheck: 'false', autocapitalize: 'off', value: live.flow, oninput: () => { live.flow = words.value; changed(); chart(); } });
    const said = h('div', { class: 'flow__say', role: 'status' }), out = h('div', { class: 'flow__out' });
    function chart() {
      const made = sketch.flow(live.flow, sketch.SCREEN);
      said.replaceChildren(h('span', { text: `${some(made.nodes, 'node')} · ${some(made.links, 'link')}` }), ...made.errors.slice(0, 3).map(error => h('p', null, h('b', { text: `Line ${error[0]}` }), ' ' + error[1])));
      if (made.nodes) out.innerHTML = `<svg viewBox="0 0 ${made.w} ${made.h}" style="max-width:${Math.round(made.w * 1.3)}px" role="img" aria-label="Flowchart, ${some(made.nodes, 'node')}">${made.svg}</svg>`;
      else out.replaceChildren(h('div', { class: 'none' }, h('p', { text: 'Nothing to draw yet' }), h('p', { class: 'sm', text: 'Type a line such as A[Start] --> B[Finish], or pick an example.' })));
      return made;
    }

    // ---- Saving and taking it elsewhere

    const docNow = () => live.mode === 'flow' ? { flow: live.flow } : { w: live.w, h: live.h, shapes: live.shapes };
    const title = () => live.title.value.trim() || 'Untitled sketch';
    const ready = () => { if (typing) typing(true); const bad = live.mode === 'flow' ? !sketch.flow(live.flow, sketch.FILE).nodes && 'Add at least one node to the flowchart before saving.' : !live.shapes.length && 'Draw something before saving.'; if (bad) app.toast(bad); return !bad; };
    live.save = then => {
      if (!ready()) return;
      const known = at.path && lib.get(at.path), finish = fresh => {
        live.busy = true;
        const saved = !fresh && known ? lib.update(at.path, { title: title(), doc: JSON.parse(JSON.stringify(docNow())) }) : lib.create({ kind: 'sketch', title: title(), doc: JSON.parse(JSON.stringify(docNow())) });
        live.busy = false;
        at.path = saved.path; live.base = saved.revision; live.title.value = saved.title;
        mark(app, live, false);
        app.refresh();
        app.toast('Saved to ' + saved.path, 'Show file', () => app.disk(saved.path));
        R.did('draw', app);
        if (then) then(saved);
      };
      if (!known || known.revision === live.base) return finish();
      app.ask('Changed on disk', `“${known.title}” was changed somewhere else while you were drawing. Keep mine replaces that version.`, [['Save mine as a copy', () => finish(true)], ['Keep mine', () => finish()]]);
    };
    live.svg = async () => { if (ready()) app.toast(await R.copyText(sketch.file(title(), docNow())) ? 'SVG copied' : 'Your browser did not allow copying'); };
    live.png = () => {
      if (!ready()) return;
      const image = new Image(), svg = sketch.file(title(), docNow());
      image.onload = () => { const c = h('canvas', { width: image.naturalWidth * 2, height: image.naturalHeight * 2 }), pen = c.getContext('2d'); pen.scale(2, 2); pen.drawImage(image, 0, 0); c.toBlob(blob => { if (blob) { R.download((lib.slug(title()) || 'sketch') + '.png', blob); app.toast('Downloaded as a PNG image'); } }); };
      image.src = R.dataUrl(svg);
    };
    live.focus = () => app.view.focus({ preventScroll: true });
    live.redraw = () => { if (live.mode === 'draw') paint(); else chart(); };
    live.key = event => {
      const mod = event.metaKey || event.ctrlKey, low = event.key.toLowerCase(), typed = /^(INPUT|TEXTAREA)$/.test(event.target.tagName);
      if (mod && low === 's') { live.save(); return true; }
      if (typed || live.mode !== 'draw') return false;
      if (mod && low === 'z') { if (event.shiftKey) step('redo', 'undo'); else step('undo', 'redo'); return true; }
      if (mod && low === 'a') { live.tool = 'select'; live.chosen = live.shapes.map((s, i) => i); paint(); drawBar(); return true; }
      if (mod || event.altKey) return false;
      if (event.key === 'Escape' && live.chosen.length) { live.chosen = []; paint(); drawBar(); return true; }
      if ((event.key === 'Delete' || event.key === 'Backspace') && live.chosen.length) { drop(); return true; }
      const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
      if (by && live.chosen.length) { note(); const far = event.shiftKey ? 10 : 2; live.chosen.forEach(i => sketch.move(live.shapes[i], by[0] * far, by[1] * far)); paint(); return true; }
      const tool = TOOLS.find(t => t[3].toLowerCase() === low);
      if (tool) { pick(tool[0]); return true; }
      return false;
    };

    function build() {
      pills.replaceChildren(...[['draw', 'Draw', 'sketch'], ['flow', 'Flowchart', 'thread']].map(m => h('button', { type: 'button', class: 'pill', 'aria-pressed': String(m[0] === live.mode), 'data-key': 'mode:' + m[0], onclick: () => { if (live.mode === m[0]) return; live.mode = m[0]; build(); pills.querySelector('[aria-pressed="true"]').focus({ preventScroll: true }); } }, ic(m[2]), m[1])));
      const top = h('div', { class: 'st__top' }, pills, live.title);
      if (live.mode === 'draw') {
        room.replaceChildren(sheet);
        box.replaceChildren(top, bar, h('div', { class: 'st__desk' }, room, zoom));
        page.dataset.tool = live.tool;
        paint(); drawBar(); live.fit();
      } else {
        box.replaceChildren(top, h('div', { class: 'flow' }, h('div', { class: 'flow__left' }, h('p', { class: 'caps', text: 'Mermaid source' }), words, said, h('p', { class: 'flow__eg' }, h('span', { text: 'Examples' }), sketch.charts.map(c => h('button', { type: 'button', class: 'pill', onclick: () => { words.value = live.flow = c[1]; changed(); chart(); }, text: c[0] })))), out));
        chart();
      }
    }
    live.build = build;
    build();
    return box;
  }

  views.studio = {
    holds: true,
    bare: () => true,
    crumbs: (app, at) => { const item = at.path && lib.get(at.path); return [['Home', () => app.go('home')], [item ? item.title : 'Sketch studio']]; },
    tools: (app, at) => at.live ? [iconButton('copy', 'Copy the SVG', at.live.svg), iconButton('image', 'Download as an image', at.live.png), ...saveTools(app, at.live)] : [],
    draw: studio,
    shown(app, at, quiet) {
      app.redrawTop();
      at.live.build();
      if (window.ResizeObserver) { at.live.eye = new ResizeObserver(() => at.live && at.live.fit()); at.live.eye.observe(app.view); }
      if (!(quiet && quiet.still)) at.live.focus();
    },
    guard,
    close(app, at) { app.dirty = null; app.frame.classList.remove('is-dirty'); if (at.live && at.live.eye) at.live.eye.disconnect(); },
    heard(app, at, event) {
      const live = at.live;
      if (!live || live.busy || event.type === 'reset' || !at.path || lib.get(at.path)) return;
      at.path = null; mark(app, live, true);
    },
    keys: (app, at, event) => !!at.live && at.live.key(event)
  };
})();
