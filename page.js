// The page around the demo: things to try, one file in four places, the search,
// the second window and the folder. Everything here reads and writes the sample
// library in library.js, so a change in one place shows up in all of them.
(function () {
  'use strict';

  const R = window.Rehub, $ = (selector, from) => (from || document).querySelector(selector);
  const $$ = (selector, from) => [...(from || document).querySelectorAll(selector)];
  const hero = $('[data-window=hero]'), work = $('[data-window=work]');
  // Without the demo the page goes back to what it shows with scripts off.
  if (!R || !R.coloured || !R.views.reader || !hero || !work) { document.documentElement.classList.remove('js'); return; }
  const { lib, h, ic } = R;
  const TITLE = 'Plant for the 3 pm walk', NOTE = lib.resolve(TITLE).path;

  // ---- Two windows on one library --------------------------------------------------

  hero.removeAttribute('role');
  hero.removeAttribute('aria-label');
  const first = R.mount(hero, { start: { view: 'reader', path: lib.resolve('Comet NEOWISE').path }, label: 'Re-Hub, working demo window' });
  const second = R.mount(work, { start: { view: 'topics' }, label: 'Re-Hub, second demo window' });

  // Scrolls just far enough to see the whole window under the page header.
  function bring(app) {
    const box = app.host.getBoundingClientRect(), top = 80, room = window.innerHeight - 16;
    if (box.top >= top && box.bottom <= room) return;
    const by = box.height > room - top || box.top < top ? box.top - top : box.bottom - room;
    window.scrollBy({ top: by, behavior: R.calm() ? 'auto' : 'smooth' });
  }
  function openIn(app, item, more) { app.open(item, more); bring(app); app.focus(); }

  // Redraws a part of the page and leaves the focus where it was.
  function redraw(box, nodes) {
    const active = document.activeElement, key = active && box.contains(active) && active.dataset.key;
    box.replaceChildren(...nodes.flat().filter(Boolean));
    const again = key && box.querySelector(`[data-key="${CSS.escape(key)}"]`);
    if (again) again.focus({ preventScroll: true });
  }
  // Arrow, Home and End keys for a row of buttons.
  function arrows(buttons, choose) {
    buttons.forEach((button, i) => button.addEventListener('keydown', event => {
      const n = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: buttons.length - 1 }[event.key];
      if (n === undefined) return;
      event.preventDefault();
      const next = buttons[(n + buttons.length) % buttons.length];
      choose(next);
      next.focus({ preventScroll: true });
    }));
  }

  // ---- Themes ----------------------------------------------------------------------

  const root = document.documentElement, menu = $('.appearance'), dark = matchMedia('(prefers-color-scheme: dark)');
  const choices = [['system', 'System'], ...R.THEMES].map(([name, label]) => {
    const swatch = h('i', { 'data-look': name, 'aria-hidden': 'true' });
    return h('button', { type: 'button', role: 'radio', 'data-set-theme': name, onclick: () => {
      choose(name);
      menu.open = false;
      $('summary', menu).focus({ preventScroll: true });
    } }, swatch, label, ic('check'));
  });
  $('#appearance').append(...choices);
  function syncAppearance() {
    choices.forEach(button => {
      const active = button.dataset.setTheme === root.dataset.appearance;
      button.tabIndex = active ? 0 : -1;
      button.setAttribute('aria-checked', String(active));
    });
    $('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue('--bg').trim();
  }
  function choose(name) {
    if (name === 'system') R.setTheme(dark.matches ? 'dark' : 'light', true);
    else R.setTheme(name);
  }
  arrows(choices, button => choose(button.dataset.setTheme));
  dark.addEventListener('change', () => { if (root.dataset.appearance === 'system') choose('system'); });
  document.addEventListener('rehub:theme', () => {
    syncAppearance();
    try { localStorage.setItem('rehub-theme', root.dataset.appearance); } catch (_) {}
  });
  syncAppearance();

  // ---- Six things to try -------------------------------------------------------------

  // Each does the first step and says what comes next. What was done anywhere on
  // the page counts, so a visitor who explores alone collects the ticks too.
  const TRY = {
    find: ['', () => first.palette('ion tail', true), 'Press Enter. The note opens at the sentence.'],
    link: ['reader', () => {
      const item = lib.resolve('Comet NEOWISE') || lib.get(NOTE) || lib.all()[0];
      if (!item) return first.go('library');
      first.go('reader', { path: item.path });
      const link = $('.md a:not(.is-lost)', first.view);
      if (link) { link.classList.add('is-next'); first.view.scrollTop = 0; }
    }, 'Click a coloured link in the text. The page it opens lists what links back.'],
    tick: ['questions', () => first.go('questions'), 'Click a round box. The question is ticked off in the note’s own file.'],
    write: ['editor', () => first.write('note'), 'Give it a title and write a line. Type [[ to link another item, then save.'],
    draw: ['studio', () => first.go('studio'), 'Drag on the sheet. Try the arrow, or type a flowchart.'],
    look: ['settings', () => first.go('settings'), 'Pick a theme, a font or a size. Every window here follows.']
  };
  const tries = $$('[data-try]'), count = $('[data-tries-count]'), done = new Set();
  tries.forEach(button => button.addEventListener('click', () => {
    const [view, run, hint] = TRY[button.dataset.try];
    first.close();
    bring(first);
    run();
    // A window with unsaved text asks first; then the hint would be too early.
    if (!view || first.at().view === view) first.hint(hint);
  }));
  document.addEventListener('rehub:did', event => {
    const what = event.detail.what;
    if (what === 'linked' && first.at().view === 'editor') first.hint('Linked. Now save it.');
    if (!TRY[what] || done.has(what)) return;
    done.add(what);
    const button = tries.find(node => node.dataset.try === what);
    button.classList.add('is-done');
    button.setAttribute('aria-label', button.textContent.trim() + ', done');
    count.textContent = done.size < tries.length ? `${done.size} of ${tries.length} done` : 'All six done. The real app does this with your own folder.';
    if (event.detail.app === first && first.at().view !== 'reader') first.hint('');
  });
  $('[data-start-over]').addEventListener('click', () => { bring(first); first.resetSample(); });
  lib.on(event => {
    if (event.type !== 'reset') return;
    done.clear();
    tries.forEach(button => { button.classList.remove('is-done'); button.removeAttribute('aria-label'); });
    count.textContent = '6 things to try';
  });

  // ---- One file, four ways in --------------------------------------------------------

  const ways = $('[data-ways]'), panes = $$('.way', ways), say = $('[data-ways-say]');
  let path = NOTE, seen = lib.get(NOTE).text, lit = sentence('The same row on the east side shades parked cars.');

  function sentence(raw) { return { raw, plain: lib.strip(raw) }; }
  // The sentence of the newer text in which two texts differ.
  function changed(before, after) {
    let from = 0, end = 0;
    while (from < after.length && before[from] === after[from]) from++;
    while (end < after.length - from && end < before.length - from && before[before.length - 1 - end] === after[after.length - 1 - end]) end++;
    const at = Math.min(from, Math.max(0, after.length - 1)), start = after.lastIndexOf('\n', at - 1) + 1, stop = after.indexOf('\n', at);
    const line = after.slice(start, stop < 0 ? after.length : stop), head = after.startsWith('---\n') && start < after.indexOf('\n---', 4);
    const lead = line.match(head ? /^\w+: / : /^\s*(?:(?:[-*+]|\d{1,3}[.)])\s+(?:\[[ xX]\]\s)?|>\s?|#{1,6} )?/);
    const skip = lead ? lead[0].length : 0, text = line.slice(skip);
    if (head) return sentence(text);
    let last = 0;
    for (const m of text.matchAll(/[.?!…]["”)*_]*\s+/g)) {
      if (m.index + m[0].length > at - start - skip) return sentence(text.slice(last, m.index + m[0].trimEnd().length));
      last = m.index + m[0].length;
    }
    return sentence(text.slice(last).trimEnd());
  }
  // Marks the lit sentence in a finished pane, also when it runs over several elements.
  function light(box) {
    const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), texts = [];
    let all = '';
    while (walk.nextNode()) { texts.push([walk.currentNode, all.length]); all += walk.currentNode.data; }
    const words = [lit.raw, lit.plain].find(text => text.length > 1 && all.includes(text));
    if (!words) return;
    const at = all.indexOf(words), end = at + words.length;
    texts.forEach(([node, from]) => {
      const a = Math.max(0, at - from), b = Math.min(node.data.length, end - from);
      if (a >= b) return;
      const range = document.createRange();
      range.setStart(node, a);
      range.setEnd(node, b);
      range.surroundContents(h('mark', { class: 'lit' }));
    });
  }
  // Brings the lit sentence into the part of a pane that is on show.
  function reveal(room) {
    const mark = $('.lit', room);
    if (!mark) return;
    const a = mark.getBoundingClientRect(), b = room.getBoundingClientRect();
    if (a.top < b.top + 8 || a.bottom > b.bottom - 8) room.scrollTop += a.top - b.top - room.clientHeight * .3;
  }
  const pretty = value => JSON.stringify(value, null, 2).replace(/\[\n\s+("[^\n]*?")\n\s+\]/g, '[$1]');
  const chips = (label, rows) => h('div', { class: 'way__do', role: 'group', 'aria-label': label }, rows.map(row => h('button', { type: 'button', onclick: row[1], 'data-key': row[0] }, row[0])));

  // In the app
  const page = h('div', { class: 'way__room app is-pane' });
  const onPage = {
    open: item => { openIn(first, item); R.did('link', first); },
    lost: title => { first.write('note', title); bring(first); },
    away: (url, event) => event.preventDefault(),
    task: (nth, on) => { lib.setTask(path, nth, on); R.did('tick'); }
  };
  function drawPage(item) {
    redraw(page, item ? [h('h4', { class: 'doc__t', text: item.title }), h('div', { class: 'md' }, R.markdown(item.body, onPage, 3))]
      : [h('p', { class: 'none' }, 'This note is in the trash. ', h('button', { type: 'button', class: 'bt', 'data-key': 'back', onclick: () => { if (!lib.restore(path)) lib.reset(); } }, 'Put it back'))]);
    light(page);
  }

  // On your disk
  const paint = h('pre', { class: 'raw__paint', 'aria-hidden': 'true' });
  const raw = h('textarea', { class: 'raw__text', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', 'aria-label': 'The note as a Markdown file. Type to change it.' });
  const file = h('div', { class: 'way__room raw' }, h('div', { class: 'raw__sheet' }, paint, raw)), name = h('code', { class: 'way__path' });
  let saving = 0;
  const save = () => { clearTimeout(saving); if (lib.get(path) && lib.get(path).text !== raw.value) lib.write(path, raw.value, 'disk'); };
  raw.addEventListener('input', () => { colour(); clearTimeout(saving); saving = setTimeout(save, 180); });
  raw.addEventListener('blur', save);
  function colour() { paint.replaceChildren(...R.coloured(raw.value)); light(paint); }
  function drawFile(item) {
    const text = item ? item.text : '';
    name.textContent = item ? path : '.trash/' + path;
    raw.disabled = !item;
    if (raw.value !== text) {
      const from = raw.selectionStart, to = raw.selectionEnd;
      raw.value = text;
      if (document.activeElement === raw) raw.setSelectionRange(from, to);
    }
    colour();
    swapButton.disabled = !item || !SWAPS.some(words => item.text.includes(LEAD + words + '.'));
  }
  // One click that types a small change into the file.
  const LEAD = 'east side shades ', SWAPS = ['parked cars', 'the bus stop', 'nobody at all'];
  let typing = 0;
  function swap() {
    const text = lib.get(path).text, now = SWAPS.find(words => text.includes(LEAD + words + '.'));
    if (!now || typing) return;
    const next = SWAPS[(SWAPS.indexOf(now) + 1) % SWAPS.length], at = text.indexOf(LEAD + now + '.') + LEAD.length;
    const put = words => text.slice(0, at) + words + text.slice(at + now.length);
    if (R.calm()) { lib.write(path, put(next), 'disk'); return; }
    const steps = [];
    for (let n = now.length - 1; n >= 0; n--) steps.push(now.slice(0, n));
    for (let n = 1; n <= next.length; n++) steps.push(next.slice(0, n));
    let last = text;
    typing = setInterval(() => {
      const item = lib.get(path);
      if (!steps.length || !item || item.text !== last) { clearInterval(typing); typing = 0; return; }
      last = put(steps.shift());
      lib.write(path, last, 'disk');
    }, 45);
  }
  const fileChips = chips('Change the file', [['Type a change for me', swap]]), swapButton = fileChips.firstChild;

  // In a terminal
  const log = h('div', { class: 'way__room term', tabindex: '0', role: 'log', 'aria-label': 'Terminal output' });
  const line = h('input', { type: 'text', class: 'term__in', 'aria-label': 'Type a command', placeholder: 'researchhub help', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'go' });
  const past = [];
  let ran = [], back = 0, busy = '';
  const AGAIN = 'The file changed, so this ran again.';
  function command(text) {
    const words = text.trim();
    if (!words) return;
    if (past[past.length - 1] !== words) past.push(words);
    back = past.length;
    busy = 'terminal';
    const result = lib.run(words);
    busy = '';
    if (result.clear) ran = []; else ran = ran.concat({ words, out: result.out, reads: result.reads }).slice(-20);
    drawTerm();
    log.scrollTop = log.scrollHeight;
    if (!result.clear) { const own = log.lastElementChild; if (own.offsetHeight > log.clientHeight) log.scrollTop += own.getBoundingClientRect().top - log.getBoundingClientRect().top - 8; }
  }
  function drawTerm() {
    log.replaceChildren(...ran.map(entry => h('div', { class: 'term__one' }, h('b', { text: '$ ' + entry.words }), h('pre', { text: entry.out }), entry.again && h('p', { class: 'again', text: AGAIN }))));
    if (log.lastElementChild) light($('pre', log.lastElementChild));
  }
  // The last command is run again after a change, if running it changes nothing itself.
  function rerun() {
    const last = ran[ran.length - 1];
    if (busy === 'terminal' || !last || !last.reads) return;
    const out = lib.run(last.words).out;
    if (out === last.out) return;
    last.out = out;
    last.again = true;
    drawTerm();
    reveal(log);
  }
  line.addEventListener('keydown', event => {
    if (event.isComposing || event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    event.preventDefault();
    back = Math.max(0, Math.min(past.length, back + (event.key === 'ArrowUp' ? -1 : 1)));
    line.value = past[back] || '';
  });
  const prompt = h('form', { class: 'term__ask', onsubmit: event => { event.preventDefault(); command(line.value); line.value = ''; } }, h('span', { 'aria-hidden': 'true', text: '$' }), line);
  const termChips = chips('Commands to run', [['search', () => command(`researchhub search '"east side"'`)], ['questions', () => command('researchhub questions')], ['links', () => command(`researchhub links "${TITLE}"`)],
    ['pin', () => { const item = lib.resolve('What counts as shade'); command(`researchhub ${item && item.pinned ? 'unpin' : 'pin'} "What counts as shade"`); }], ['ls', () => command('ls notes')]]);

  // In an AI agent
  const DRAFTS = [
    ['Cloudy days', ['shade', 'method'], 'The survey only covers full sun. Before planting, walk the same streets once under cloud.\n\n## Open questions\n\n- [ ] Do people still cross the road without a shadow to aim for?\n\nFollows [[Plant for the 3 pm walk]].'],
    ['Walls as shade', ['shade', 'streets'], 'A long wall shades the pavement at the same hour as a row of trees, and needs no water.\n\nCompare with [[What counts as shade]].'],
    ['Who walks at 3 pm', ['walking'], 'School ends at 3 pm, so the walk home is mostly children and the adults who fetch them.\n\nFollows [[Walking speed and heat]].']
  ];
  const answer = h('div', { class: 'way__room term', tabindex: '0', role: 'log', 'aria-label': 'What the agent asked and got' });
  let call = null, drafts = 0, readOnly = false;
  function ask(tool, args) {
    call = { tool, args, out: '', again: false };
    if (tool === 'rh_create' && readOnly) call.out = 'tool rh_create is not enabled on this server (read-only mode or RH_MCP_TOOLS)';
    else { busy = 'agent'; call.out = reply(call); busy = ''; }
    drawAgent();
    answer.scrollTop = 0;
    if (tool === 'rh_read') reveal(answer);
  }
  function reply(what) {
    try { return lib.tool(what.tool, what.args).map(part => typeof part === 'string' ? part : pretty(part)).join('\n\n'); } catch (error) { return error.message; }
  }
  function drawAgent() {
    const out = h('pre', { text: call.out });
    answer.replaceChildren(h('div', { class: 'term__one' }, h('b', { text: call.tool }), h('pre', { class: 'asked', text: pretty(call.args) }), out, call.again && h('p', { class: 'again', text: 'The file changed, so the agent asked again.' })));
    light(out);
  }
  function askAgain() {
    if (busy === 'agent' || !call || call.tool === 'rh_create') return;
    const out = reply(call);
    if (out === call.out) return;
    call.out = out;
    call.again = true;
    drawAgent();
    reveal(answer);
  }
  const lock = h('button', { type: 'button', class: 'lock', role: 'switch', 'aria-checked': 'false', onclick: () => { readOnly = !readOnly; lock.setAttribute('aria-checked', String(readOnly)); if (readOnly && call.tool === 'rh_create') ask('rh_create', call.args); } }, '--read-only');
  const agentChips = chips('Tools the agent can use', [['rh_read', () => ask('rh_read', { path })], ['rh_search', () => ask('rh_search', { query: '"east side"', limit: 3 })], ['rh_questions', () => ask('rh_questions', {})],
    ['rh_create', () => { const draft = DRAFTS[drafts % DRAFTS.length]; if (!readOnly) drafts++; ask('rh_create', { type: 'note', title: draft[0], tags: draft[1], body: draft[2] }); }]]);

  function drawWays() {
    const item = lib.get(path);
    drawPage(item);
    drawFile(item);
  }
  const fill = (pane, ...nodes) => pane.replaceChildren($('h3', pane), ...nodes);
  fill(panes[0], page);
  fill(panes[1], name, file, fileChips);
  fill(panes[2], log, prompt, termChips);
  panes[3].replaceChildren(h('div', { class: 'way__head' }, $('h3', panes[3]), lock), answer, agentChips);
  drawWays();
  ways.closest('details').addEventListener('toggle', event => {
    if (event.target.open) [page, file, log, answer].forEach(reveal);
  });
  command(`researchhub search '"east side"'`);
  ask('rh_read', { path });

  const BY = {
    disk: 'Saved in the file. The app, the terminal and the agent read the new text.',
    app: 'Changed in the app, so the file changed. The terminal and the agent read the new text.',
    terminal: 'Changed from the terminal. The app, the file and the agent have the new text.'
  };
  const WHO = { terminal: 'The terminal', agent: 'The agent' };
  function tell(text) { if (say.textContent !== text) say.textContent = text; }
  lib.on(event => {
    const own = event.path === path || event.from === path;
    if (event.type === 'reset') { path = NOTE; seen = lib.get(NOTE).text; lit = sentence('The same row on the east side shades parked cars.'); clearTimeout(saving); drafts = 0; tell('Change the file anywhere. The other three follow.'); }
    if (own && lib.get(event.path)) {
      path = event.path;
      const text = lib.get(path).text;
      if (text !== seen && seen) { lit = changed(seen, text); tell(BY[event.by] || BY.app); }
      seen = text;
    } else if (own) tell('The note moved to the trash, so nobody finds it any more.');
    else if (WHO[event.by] && event.type === 'create') tell(`${WHO[event.by]} wrote ${event.path}. Both app windows on this page list it.`);
    else if (WHO[event.by]) tell(`${WHO[event.by]} changed ${event.path}. Both app windows on this page show it.`);
    drawWays();
    if (own && event.type === 'change') { if (document.activeElement !== raw) reveal(file); reveal(page); }
    rerun();
    askAgain();
  });

  // The shared sentence lights up once, when the four panes come into view.
  if (window.IntersectionObserver && !R.calm()) {
    ways.classList.add('is-waiting');
    const watch = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      watch.disconnect();
      ways.classList.remove('is-waiting');
    }, { rootMargin: '0px 0px -30% 0px' });
    watch.observe(ways);
  }

  // ---- Search ------------------------------------------------------------------------

  const find = $('[data-find]'), query = $('input', find), hits = $('[data-hits]', find), total = $('[data-find-count]', find), examples = $$('[data-q]', find), LIMIT = 3;
  function result(hit) { openIn(second, hit.item, query.value.trim() ? { find: query.value } : null); R.did('find', second); }
  function search() {
    const asked = query.value, found = lib.search(asked);
    redraw(hits, found.slice(0, LIMIT).map(hit => h('li', null, h('button', { type: 'button', class: 'hit', 'data-key': hit.item.path, onclick: () => result(hit) }, ic(hit.item.kind, 'i'),
      h('span', null, R.marked('span', 'hits__t', hit.item.title, asked), hit.snippet ? R.marked('span', 'hits__s', hit.snippet, asked)
        : h('span', { class: 'hits__s', text: hit.item.tags.length ? '#' + hit.item.tags.join('  #') : 'Drawing' })), h('span', { class: 'hits__m', text: R.NAMES[hit.item.kind] })))));
    if (!found.length) hits.append(h('li', { class: 'hits__none' }, h('p', { text: 'Nothing matches. Every word has to appear, so try fewer.' })));
    total.textContent = (!asked.trim() ? R.some(found.length, 'item') : found.length === 1 ? '1 match' : found.length + ' matches') + (found.length > LIMIT ? `, top ${LIMIT} shown` : '');
    examples.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.q === asked.trim())));
  }
  examples.forEach(button => button.addEventListener('click', () => { query.value = button.dataset.q; search(); }));
  query.addEventListener('input', search);
  $('form', find).addEventListener('submit', event => { event.preventDefault(); const top = lib.search(query.value)[0]; if (top && query.value.trim()) result(top); });
  lib.on(search);
  search();

  // ---- The tabs drive the second window ---------------------------------------------

  const tabs = $$('[data-mode]'), sheet = $('#work'), words = $$('[data-mode-say]');
  const sampleNote = title => lib.resolve(title) || lib.all().find(item => item.kind === 'note');
  const MODE = {
    topics: () => second.go('topics'),
    collect: () => second.go('library'),
    read: () => {
      const item = sampleNote('What counts as shade') || lib.all()[0];
      if (item) second.go('reader', { path: item.path, mode: 'focus' });
      else second.go('library');
    },
    write: () => {
      const item = sampleNote(TITLE);
      if (item) second.go('editor', { path: item.path });
      else second.write('note');
    },
    sketch: () => { const item = lib.resolve('Shade loop'); second.go('studio', item && item.doc ? { path: item.path } : {}); }
  };
  const SHOWS = { topics: 'topics', reader: 'read', editor: 'write', studio: 'sketch', sketchbook: 'sketch' };
  function select(mode) {
    tabs.forEach(tab => {
      const on = tab.dataset.mode === mode;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      if (on) sheet.setAttribute('aria-labelledby', tab.id);
    });
    words.forEach(node => { node.hidden = node.dataset.modeSay !== mode; });
  }
  tabs.forEach(tab => tab.addEventListener('click', () => { second.close(); MODE[tab.dataset.mode](); }));
  arrows(tabs, tab => { second.close(); MODE[tab.dataset.mode](); });
  // Also when the visitor walks through the window without the tabs.
  document.addEventListener('rehub:view', event => { if (event.detail.app === second) select(SHOWS[event.detail.view] || 'collect'); });
  sheet.setAttribute('role', 'tabpanel');
  $('[data-modes]').classList.add('is-tabbed');
  select(SHOWS[second.at().view]);

  const chosen = h('input', { type: 'file', multiple: true, accept: '.md,.markdown,.txt,.svg', hidden: true, onchange: () => { if (chosen.files.length) { bring(second); second.bring([...chosen.files]); } chosen.value = ''; } });
  $('[data-bring]').after(chosen);
  $('[data-bring]').addEventListener('click', () => chosen.click());

  const RUN = { palette: () => second.palette(), note: () => second.write('note'), sketch: () => second.go('studio'), search: () => second.go('library', { search: true }) };
  $$('[data-run]').forEach(row => row.replaceChildren(h('button', { type: 'button', onclick: () => { second.close(); bring(second); second.focus(); RUN[row.dataset.run](); } }, ...row.childNodes)));

  // ---- The folder ----------------------------------------------------------------------

  const folder = $('[data-folder]'), SPARE = 'Questions before walking';
  const rows = $$('li', folder).map(row => ({ row, dir: $('code', row).textContent }));
  let openDir = '', openFile = '';
  const listing = dir => dir === 'exports/' ? lib.exports() : dir === '.trash/' ? lib.trashed().map(entry => ({ path: entry.file, text: entry.item.text, entry }))
    : lib.all().filter(item => item.path.startsWith(dir)).map(item => ({ path: item.path, text: item.text, item })).sort((a, b) => a.path.localeCompare(b.path));
  rows.forEach(part => {
    part.count = h('small');
    part.head = h('button', { type: 'button', class: 'folder__row', 'aria-expanded': 'false', onclick: () => { openDir = openDir === part.dir ? '' : part.dir; openFile = ''; drawFolder(); } }, ...part.row.firstElementChild.childNodes, part.count, ic('right', 'folder__v'));
    part.box = h('div', { class: 'folder__in', hidden: true });
    part.row.replaceChildren(part.head, part.box);
  });
  function drawFolder() {
    rows.forEach(part => {
      const files = listing(part.dir), on = part.dir === openDir;
      part.count.textContent = files.length;
      part.head.setAttribute('aria-expanded', String(on));
      part.box.hidden = !on;
      if (on) redraw(part.box, files.length ? files.map(entry => fileRow(part.dir, entry)) : [empty(part.dir)]); else part.box.replaceChildren();
    });
  }
  const button = (label, run) => h('button', { type: 'button', class: 'mini', 'data-key': label, onclick: run }, label);
  function empty(dir) {
    if (dir === 'exports/') return h('p', { class: 'folder__none' }, 'Nothing exported yet. ', lib.get(path) && button(`Export “${lib.get(path).title}”`, () => { openFile = lib.export(path).path; drawFolder(); }));
    const spare = lib.resolve(SPARE);
    return h('p', { class: 'folder__none' }, dir === '.trash/' ? 'Nothing deleted yet. ' : 'Empty. ', dir === '.trash/' && spare && button(`Delete “${spare.title}”`, () => { openFile = lib.trash(spare.path).file; drawFolder(); }));
  }
  function fileRow(dir, entry) {
    const on = openFile === entry.path, short = entry.path.split('/').pop(), art = /svg$/.test(entry.path);
    return h('div', { class: 'file' }, h('button', { type: 'button', class: 'file__name', 'aria-expanded': String(on), 'data-key': entry.path, onclick: () => { openFile = on ? '' : entry.path; drawFolder(); } }, short),
      on && h('div', { class: 'file__in' }, art && h('img', { src: R.dataUrl(entry.text), alt: 'What the file looks like in any browser' }), h('pre', { tabindex: '0', 'aria-label': short, text: entry.text }),
        h('p', { class: 'file__do' }, entry.item && button('Open in the app', () => openIn(second, entry.item)), entry.entry && button('Put it back', () => { openFile = ''; lib.restore(entry.path); }),
          button('Download', () => R.download(short, entry.text, art ? 'image/svg+xml' : 'text/markdown')))));
  }
  lib.on(drawFolder);
  drawFolder();
})();
