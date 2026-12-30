// The pages of the demo window: home, library, topics, sketchbook, questions,
// reader, trash and settings. The window itself is in demo.js.
(function () {
  'use strict';

  const R = window.Rehub;
  if (!R) return;
  const { lib, sketch, views, h, ic, iconButton, button, some, meta, marked } = R;
  const caps = (text, count) => h('p', { class: 'caps' }, text, count !== undefined && h('small', { text: ' ' + count }));
  const facts = list => list.filter(Boolean).join('  ·  ');
  const kindPill = (icon, text) => h('span', { class: 'kind' }, ic(icon), text);
  const tagButtons = (app, item) => item.tags.map(tag => h('button', { type: 'button', class: 'tag', title: '#' + tag, 'data-key': `tag:${item.path}${tag}`, onclick: () => app.go('library', { tag }), text: '#' + tag }));
  const bigTitle = (first, second) => h('h3', { class: 'big' }, first, second && h('span', { text: second }));
  // An answer or note text shows links; following one is worth a tick on the page.
  const links = (app, task) => ({
    open: item => { app.open(item); R.did('link', app); },
    lost: title => app.toast(`No item titled “${title}” yet`, 'Write it', () => app.write('note', title)),
    away: (url, event) => { if (/^https?:\/\/example\./i.test(url)) { event.preventDefault(); app.toast('A made-up address, so there is nothing to open'); } },
    task
  });

  // ---- Home --------------------------------------------------------------------

  function thumb(item) {
    const art = R.drawing(item);
    art.classList.add('thumb');
    return art;
  }
  views.home = {
    root: true,
    crumbs: () => [['Home']],
    draw(app) {
      const groups = lib.questions().map(g => ({ item: g.item, open: g.list.filter(q => !q.done).length })).filter(g => g.open);
      const open = groups.reduce((sum, g) => sum + g.open, 0), p = lib.TODAY.split('-');
      const day = new Date(lib.TODAY + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' });
      const card = item => h('button', { type: 'button', class: 'tile', 'data-key': 'tile:' + item.path, onclick: () => app.open(item) },
        h('span', { class: 'tile__in' }, h('small', null, ic(item.kind), `${R.NAMES[item.kind]} · ${R.shortDate(item.date)}`), h('b', { text: item.title }), h('span', { class: 'tile__say', text: item.kind === 'sketch' ? 'Drawing' : lib.excerpt(item.body, 160) || 'Empty' })),
        item.kind === 'sketch' && thumb(item));
      const items = lib.all();
      return h('div', { class: 'page' },
        caps(`${day}, ${+p[2]} ${R.MONTHS[p[1] - 1]} ${p[0]}`),
        bigTitle('Pick up where you left off.', open ? `${some(open, 'question')} still open in ${some(groups.length, 'note')}.` : 'No question left open.'),
        items.length ? [caps('Latest'), h('div', { class: 'tiles' }, items.slice(0, 4).map(card))]
          : h('div', { class: 'none' }, h('p', { text: 'This library is empty.' }), button('Write a note', () => app.write('note'), 'bt--do'), button('Bring the sample back', app.resetSample)),
        groups.length > 0 && h('section', { class: 'card research' }, h('header', null, h('h4', { text: 'Open research' }), h('small', { text: some(groups.length, 'note') })),
          groups.map(g => h('button', { type: 'button', class: 'line', 'data-key': 'open:' + g.item.path, onclick: () => app.open(g.item) },
            h('span', null, h('b', { text: g.item.title }), h('span', { class: 'line__say', text: lib.excerpt(g.item.body, 130) })),
            h('span', { class: 'line__end' }, h('span', { class: 'openpill', text: g.open + ' open' }), h('small', { text: R.shortDate(g.item.date) }))))));
    }
  };

  // ---- Library -------------------------------------------------------------------

  const SORTS = [['date', 'Date'], ['title', 'Title'], ['kind', 'Type']];
  views.library = {
    root: true,
    crumbs: (app, at) => at.tag ? [['Library', () => app.go('library')], ['#' + at.tag]] : [['Library']],
    draw(app, at) {
      const list = h('div', { class: 'items' }), count = h('small'), sort = at.sort || 'date';
      const input = h('input', { type: 'search', value: at.query || '', placeholder: 'Search titles, text and #tags', 'aria-label': 'Search titles, text and #tags', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'search', 'data-key': 'libq' });
      const base = () => lib.search(at.query || '').filter(hit => !at.tag || hit.item.tags.includes(at.tag));
      const pills = h('div', { class: 'pills', role: 'group', 'aria-label': 'Kind' });
      const fill = () => {
        const all = base(), hits = all.filter(hit => !at.kind || hit.item.kind === at.kind), asked = (at.query || '').trim();
        const n = kind => all.filter(hit => hit.item.kind === kind).length;
        pills.replaceChildren(...[['', 'All'], ...Object.entries(R.PLURAL)].map(k => h('button', { type: 'button', class: 'pill', 'aria-pressed': String((at.kind || '') === k[0]), 'data-key': 'kind:' + k[0], onclick: () => { at.kind = k[0]; app.refresh(); } }, k[1], k[0] && h('small', { text: n(k[0]) }))));
        count.textContent = some(hits.length, 'item');
        const row = hit => {
          const item = hit.item;
          return h('div', { class: 'item' + (at.dense ? ' is-dense' : ''), 'data-path': item.path }, ic(item.kind),
            h('div', { class: 'item__in' }, h('button', { type: 'button', class: 'item__go', title: item.title, 'data-key': 'item:' + item.path, onclick: () => { app.open(item, asked ? { find: asked } : null); if (asked) R.did('find', app); } }, marked('span', '', item.title, asked)), item.pinned && ic('pin', 'ic--pin'),
              hit.snippet && asked ? marked('p', '', hit.snippet, asked) : !at.dense && h('p', { text: meta(item) })),
            h('div', { class: 'item__do' }, iconButton(item.pinned ? 'unpin' : 'pin', (item.pinned ? 'Unpin ' : 'Pin ') + item.title, () => app.pinItem(item)), iconButton('trash', 'Move to the trash: ' + item.title, () => app.trashItem(item))),
            h('div', { class: 'item__tags' }, tagButtons(app, item)), h('small', { text: R.shortDate(item.date) }));
        };
        list.replaceChildren();
        if (!hits.length) {
          list.append(h('div', { class: 'none' }, h('p', { text: asked ? 'Nothing matches. Every word has to appear, so try fewer.' : 'Nothing here yet.' }),
            asked ? button('Clear the search', () => { at.query = input.value = ''; fill(); input.focus({ preventScroll: true }); }) : button('Write a note', () => app.write('note'), 'bt--do')));
          return;
        }
        if (asked) { list.append(caps('Best matches', hits.length), ...hits.map(row)); return; }
        if (sort === 'title') hits.sort((a, b) => a.item.title.toLowerCase().localeCompare(b.item.title.toLowerCase()));
        const pinned = hits.filter(hit => hit.item.pinned), groups = [];
        hits.filter(hit => !hit.item.pinned).forEach(hit => {
          const name = sort === 'date' ? R.bucket(hit.item.date) : sort === 'kind' ? R.PLURAL[hit.item.kind] : 'A to Z', group = groups.find(g => g[0] === name);
          if (group) group[1].push(hit); else groups.push([name, [hit]]);
        });
        if (pinned.length) groups.unshift(['Pinned', pinned]);
        groups.forEach(group => list.append(caps(group[0], group[1].length), ...group[1].map(row)));
      };
      input.addEventListener('input', () => { at.query = input.value; fill(); });
      fill();
      return h('div', { class: 'page page--list' },
        h('header', { class: 'lib__top' }, h('h3', null, at.tag ? '#' + at.tag : 'All items', ' ', count), h('label', { class: 'field' }, ic('search'), input, h('kbd', { text: '/' }))),
        h('div', { class: 'lib__bar' }, pills, h('span', { class: 'lib__sort' },
          h('button', { type: 'button', class: 'quiet', 'aria-haspopup': 'menu', 'data-key': 'sort', onclick: event => app.menu(event.currentTarget, SORTS.map(s => ['sort', s[1], () => { at.sort = s[0]; app.refresh(); }, s[0] === sort])) }, ic('sort'), SORTS.find(s => s[0] === sort)[1]),
          iconButton('rows', at.dense ? 'Roomy rows' : 'Dense rows', () => { at.dense = !at.dense; app.refresh(); }, { 'data-key': 'dense', 'aria-pressed': String(!!at.dense) }))),
        list);
    },
    shown(app, at) { if (at.search) { at.search = false; app.view.querySelector('input').focus({ preventScroll: true }); } },
    keys(app, at, event, typing) {
      const rows = [...app.view.querySelectorAll('.item__go')], i = rows.indexOf(document.activeElement), low = event.key.toLowerCase();
      if (event.key === 'Escape' && typing && at.query) { at.query = ''; app.refresh(); return true; }
      if (event.metaKey || event.ctrlKey || event.altKey) return false;
      const step = event.key === 'ArrowDown' || !typing && low === 'j' ? 1 : event.key === 'ArrowUp' || !typing && low === 'k' ? -1 : 0;
      if (typing && event.key === 'Enter' && rows[0]) { rows[0].click(); return true; }
      if (step && rows.length) {
        const next = rows[i < 0 ? 0 : Math.max(0, Math.min(rows.length - 1, i + step))];
        next.focus({ preventScroll: true });
        const v = app.view.getBoundingClientRect(), r = next.closest('.item').getBoundingClientRect();
        if (r.top < v.top + 8) app.view.scrollTop -= v.top + 60 - r.top; else if (r.bottom > v.bottom - 8) app.view.scrollTop += r.bottom - v.bottom + 24;
        return true;
      }
      if (typing || i < 0) return false;
      const item = lib.get(rows[i].closest('.item').dataset.path);
      if (low === 'e') app.go(item.kind === 'sketch' ? 'studio' : 'editor', { path: item.path });
      else if (low === 'p') app.pinItem(item);
      else if (event.key === 'Delete' || event.key === 'Backspace') { const next = rows[i + 1] || rows[i - 1]; if (next) next.focus({ preventScroll: true }); app.trashItem(item); }
      else return false;
      return true;
    }
  };

  // ---- Topics ----------------------------------------------------------------------

  // A sketch of the continents in six-degree latitude bands. The tags have
  // no geographical meaning. They share the same camera as the surface.
  function topicSurface() {
    const land = [
      [], [-86,-19], [-125,-65,-56,-20,54,142], [-166,-68,-50,-32,13,176],
      [-155,-98,-80,-65,6,18,22,165], [-132,-59,-7,0,7,158], [-125,-63,-6,1,4,138],
      [-124,-71,-9,38,41,132,139,144], [-121,-76,-9,4,12,16,25,120,130,140],
      [-116,-95,-85,-79,-11,33,37,58,60,122], [-110,-95,-84,-77,-15,36,40,58,66,117],
      [-102,-85,-17,40,42,54,71,84,93,110], [-87,-82,-74,-63,-16,44,76,81,97,107,120,125],
      [-80,-52,-10,10,12,48,99,104,112,119], [-80,-50,8,43,101,104,109,119,127,132],
      [-80,-35,12,40,105,117,134,150], [-77,-38,13,39,128,135,141,145],
      [-73,-40,12,37,46,50,117,147], [-70,-44,15,34,44,48,114,152],
      [-72,-52,17,28,116,127,133,152], [-74,-56,19,24,137,150,173,178],
      [-75,-63,145,147,169,176], [-75,-65,166,171], [-74,-65], [], [],
      [-75,-60,50,63,103,143], [-115,-62,-22,164], [-180,180]
    ];
    const cells = [];
    land.forEach((row, i) => {
      const lat = (14 - i) * Math.PI / 30, r = Math.cos(lat), n = Math.round(136 * r);
      for (let j = 0; j < n; j++) {
        const lon = j * 360 / n - 180, angle = lon * Math.PI / 180;
        const solid = row.some((west, k) => !(k % 2) && lon >= west && lon <= row[k + 1]);
        const seed = (j * j * 13 + i * 173 + j * i * 17) % 97;
        const glyph = !solid ? '' : seed < 3 ? '#' : seed < 13 ? '+' : seed < 49 ? '1' : '0';
        cells.push([Math.sin(angle) * r, Math.sin(lat), Math.cos(angle) * r, glyph]);
      }
    });
    return cells;
  }
  let surface;

  views.topics = {
    root: true,
    crumbs: () => [['Topics']],
    draw(app, at) {
      const all = lib.topics(), tagged = lib.all().filter(item => item.tags.length).length;
      const count = h('small', { role: 'status' }), list = h('div', { class: 'topics' });
      const input = h('input', { type: 'search', value: at.query || '', placeholder: 'Filter tags', 'aria-label': 'Filter tags', autocomplete: 'off', spellcheck: 'false', 'data-key': 'topicq', oninput: fill });
      const clear = iconButton('x', 'Clear filter', () => { input.value = ''; fill(); input.focus(); });
      const mode = button('List view', () => { at.list = !at.list; layout(); }, '', 'bullets');
      const canvas = h('canvas', { 'aria-hidden': 'true' }), ctx = canvas.getContext('2d');
      const pause = iconButton('pause', 'Pause rotation', () => { at.paused = !at.paused; playback(); });
      const reset = iconButton('undo', 'Reset globe', () => { at.yaw = 0; at.pitch = tilt; paint(); });
      const controls = h('div', { class: 'topics__controls' }, h('span', { text: 'Drag to rotate' }), R.kbd('← →'), 'Browse tags', R.kbd('Enter'), 'Open', pause, reset);
      const page = h('div', { class: 'page page--list topics__page' },
        h('header', { class: 'topics__head' }, h('h3', null, 'Topics ', count), h('div', { class: 'field' }, ic('search'), input, clear), mode), list, controls);
      const tilt = .46, motion = matchMedia('(prefers-reduced-motion: reduce)');
      let pins, globe, drag, radius, width, height, ink, accent, visible = true, frame, last;
      at.yaw ??= 0;
      at.pitch ??= tilt;

      function fill() {
        at.query = input.value;
        clear.hidden = !at.query;
        const filter = lib.fold(at.query.trim().replace(/^#+/, ''));
        const found = all.filter(([tag]) => lib.fold(tag).includes(filter));
        count.textContent = (found.length < all.length ? found.length + ' of ' : '') + some(all.length, 'tag') +
          (found.length < all.length ? '' : ' on ' + some(tagged, 'item'));
        // Start with the top tags in view, then space the rest around the back.
        const face = found.length === 2 ? [[-.38,.2],[.38,-.2]]
          : found.length === 3 ? [[0,.43],[-.52,-.27],[.5,-.34]]
          : [[0,.02],[-.48,.48],[.53,-.4],[.48,.54],[-.57,-.35],[-.08,-.74],[.8,.08],[-.81,.02]];
        pins = found.map(([tag, n], i) => {
          const node = h('button', { type: 'button', class: 'topic', title: '#' + tag, 'data-key': 'topic:' + tag, onclick: () => app.go('library', { tag }) },
            h('span', { text: '#' + tag }), h('i', { style: '--part:' + n / all[0][1] }), h('small', { text: n }));
          let [x, y] = face[i] || [0, 0], z = Math.sqrt(1 - x * x - y * y);
          if (i >= face.length) {
            z = (2 * (i - face.length) + 1) / found.length - 1;
            x = Math.sqrt(1 - z * z) * Math.cos(i * 2.4);
            y = Math.sqrt(1 - z * z) * Math.sin(i * 2.4);
          }
          return { node, x, y: y * Math.cos(tilt) + z * Math.sin(tilt), z: z * Math.cos(tilt) - y * Math.sin(tilt) };
        });
        list.replaceChildren(canvas, ...pins.map(pin => pin.node));
        if (!pins.length) list.append(h('p', { class: 'none', text: all.length ? 'No tags match.' : 'No tags yet. Add a tag when saving a note.' }));
        layout();
      }

      function layout() {
        const canSpin = ctx && window.ResizeObserver && list.clientWidth >= 390 && page.clientHeight >= 380;
        mode.hidden = !canSpin;
        mode.replaceChildren(ic(at.list ? 'hash' : 'bullets'), at.list ? 'Globe view' : 'List view');
        globe = canSpin && !at.list && pins.length > 0;
        controls.hidden = canvas.hidden = !globe;
        list.classList.toggle('is-globe', !!globe);
        pins.forEach(({ node }) => { node.hidden = false; node.style.transform = ''; });
        if (globe) {
          surface ||= topicSurface();
          width = list.clientWidth;
          height = list.clientHeight;
          radius = Math.min(width, height) / 2 - 16;
          const scale = Math.min(devicePixelRatio, 2), style = getComputedStyle(canvas);
          ink = style.color;
          accent = style.getPropertyValue('--t-accent');
          canvas.width = width * scale;
          canvas.height = height * scale;
          ctx.scale(scale, scale);
          ctx.font = '500 ' + Math.max(8, radius / 19) + 'px ' + style.getPropertyValue('--mono');
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          pins.forEach(pin => { pin.width = pin.node.offsetWidth; });
          paint();
        }
        playback();
      }

      function paint() {
        if (!globe) return;
        const c = Math.cos(at.yaw), s = Math.sin(at.yaw), a = Math.cos(at.pitch), b = Math.sin(at.pitch);
        const cx = width / 2, cy = height / 2 + 6;
        ctx.clearRect(0, 0, width, height);
        for (const [x, y, z, glyph] of surface) {
          const back = x * s + z * c, depth = y * b + back * a;
          if (depth < .04) continue;
          const u = cx + radius * (x * c - z * s), v = cy - radius * (y * a - back * b);
          ctx.globalAlpha = Math.sqrt(depth) * (glyph ? .74 : .48);
          ctx.fillStyle = glyph === '#' ? accent : ink;
          if (glyph) {
            const size = .24 + .76 * depth;
            ctx.save();
            ctx.scale(size, size);
            ctx.fillText(glyph, u / size, v / size);
            ctx.restore();
          } else ctx.fillRect(u, v, 1.25, 1.25);
        }
        // Reserve space for the focused tag first, then nearer labels.
        const used = [];
        pins.map(pin => {
          const { x, y, z, node } = pin, back = x * s + z * c;
          const left = Math.max(4, Math.min(width - pin.width - 4, cx + radius * (x * c - z * s) - pin.width / 2));
          const top = Math.max(4, cy - radius * (y * a - back * b) - 44);
          return { node, left, top, right: left + pin.width, depth: node === document.activeElement ? 2 : y * b + back * a };
        }).sort((p, q) => q.depth - p.depth).forEach(p => {
          p.node.hidden = (pins.length > 8 && p.depth < .18 && used.length > 0) ||
            used.some(q => Math.abs(p.top - q.top) < 51 && p.left < q.right + 9 && p.right + 9 > q.left);
          if (!p.node.hidden) {
            p.node.style.transform = 'translate(' + p.left + 'px,' + p.top + 'px)';
            used.push(p);
          }
        });
      }

      function tick(now) {
        if (now - last >= 32) {
          if (!drag && !list.contains(document.activeElement) && !list.querySelector('.topic:hover')) {
            at.yaw += Math.min(100, now - last) * Math.PI / 30000;
            paint();
          }
          last = now;
        }
        frame = requestAnimationFrame(tick);
      }
      function playback() {
        cancelAnimationFrame(frame);
        pause.hidden = R.calm();
        pause.title = at.paused ? 'Start rotation' : 'Pause rotation';
        pause.setAttribute('aria-label', pause.title);
        pause.replaceChildren(ic(at.paused ? 'play' : 'pause'));
        last = performance.now();
        if (page.isConnected && globe && visible && !pause.hidden && !at.paused) frame = requestAnimationFrame(tick);
      }
      canvas.onpointerdown = e => {
        if (e.button || !e.isPrimary) return;
        canvas.setPointerCapture(e.pointerId);
        drag = e;
      };
      canvas.onpointermove = e => {
        if (!drag || drag.pointerId !== e.pointerId) return;
        at.yaw -= (e.clientX - drag.clientX) / radius;
        at.pitch = Math.max(-1.57, Math.min(1.57, at.pitch + (e.clientY - drag.clientY) / radius));
        drag = e;
        paint();
      };
      canvas.onlostpointercapture = () => { drag = null; };

      const keys = event => {
        if (event.isComposing || event.metaKey || event.ctrlKey || event.altKey || !pins.length) return;
        if (event.target === input) {
          if (event.key === 'Enter') {
            event.preventDefault();
            event.stopPropagation(); // The Library also handles Enter in its search field.
            pins[0].node.click();
          }
          return;
        }
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
        if (!step) return;
        event.preventDefault();
        const i = pins.findIndex(pin => pin.node === event.target);
        const next = pins[((i < 0 && step < 0 ? 0 : i) + step + pins.length) % pins.length];
        if (globe) { at.yaw = Math.atan2(next.x, next.z); at.pitch = Math.asin(next.y); }
        next.node.hidden = false;
        next.node.focus({ preventScroll: globe });
        paint();
      };
      // The demo replaces the entire view on navigation, reset and theme changes.
      const resize = window.ResizeObserver && new ResizeObserver(layout);
      const watch = window.IntersectionObserver && new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; playback(); });
      const changes = new MutationObserver(() => {
        if (page.isConnected) return playback();
        changes.disconnect();
        resize?.disconnect();
        watch?.disconnect();
        motion.removeEventListener('change', playback);
        app.view.removeEventListener('keydown', keys);
        cancelAnimationFrame(frame);
      });
      changes.observe(app.view, { childList: true });
      changes.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
      motion.addEventListener('change', playback);
      app.view.addEventListener('keydown', keys);
      resize?.observe(page);
      watch?.observe(page);
      fill();
      return page;
    }
  };

  // ---- Sketchbook --------------------------------------------------------------------

  views.sketchbook = {
    root: true,
    crumbs: () => [['Sketchbook']],
    draw: app => h('div', { class: 'page' }, h('h3', { text: 'Sketchbook' }), h('p', { class: 'say', text: 'Doodles for the quiet moments. Pick one to start a new sketch from it.' }),
      h('div', { class: 'doodles' }, sketch.doodles.map(doodle => {
        const art = h('span', { class: 'doodle__art' });
        art.innerHTML = `<svg viewBox="0 0 140 140" aria-hidden="true">${doodle.lines.map(line => sketch.draw({ t: 'path', c: line[0], w: 2, d: line[1] }, sketch.SCREEN)).join('')}</svg>`;
        return h('button', { type: 'button', class: 'doodle', 'data-key': 'doodle:' + doodle.title, onclick: () => app.go('studio', { title: doodle.title, shapes: sketch.fromDoodle(doodle) }) }, art, h('span', { text: doodle.title }));
      })))
  };

  // ---- Open questions -------------------------------------------------------------------

  views.questions = {
    root: true,
    crumbs: () => [['Open questions']],
    draw(app, at) {
      const groups = lib.questions(), open = groups.reduce((n, g) => n + g.list.filter(q => !q.done).length, 0), done = groups.reduce((n, g) => n + g.list.length, 0) - open;
      const tab = at.tab || 'open', list = h('div', { class: 'asks' });
      const settle = (item, task, on, answer) => {
        const before = task.answer;
        lib.setTask(item.path, task.nth, on, answer);
        R.did('tick', app);
        app.toast(on ? `Settled, and saved in “${item.title}”` : `Open again in “${item.title}”`, 'Undo', () => lib.setTask(item.path, task.nth, !on, before));
      };
      const ask = (item, task) => {
        const key = item.path + '#' + task.nth, words = lib.strip(task.text);
        const box = h('button', { type: 'button', class: 'tick tick--round', role: 'checkbox', 'aria-checked': String(task.done), 'aria-label': words, 'data-key': 'q:' + key, onclick: () => settle(item, task, !task.done) }, ic('check'));
        if (at.editing !== key) return h('div', { class: 'ask-r' }, box, h('button', { type: 'button', class: 'ask-r__q', 'data-key': 'qa:' + key, title: 'Write the answer', onclick: () => { at.editing = key; app.refresh(); app.view.querySelector('.answer textarea').focus({ preventScroll: true }); } }, h('span', { text: words }), task.answer && h('span', { class: 'ask-r__a', text: lib.strip(task.answer) })));
        const field = h('textarea', { rows: '2', value: at.answer !== undefined ? at.answer : task.answer, placeholder: 'What did you find out?', 'aria-label': 'Answer to: ' + words, 'data-key': 'qe:' + key, oninput: () => { at.answer = field.value; save.textContent = field.value.trim() ? 'Save answer' : 'Mark as answered'; } });
        const stop = () => { at.editing = null; at.answer = undefined; app.refresh(); };
        const save = button(task.answer ? 'Save answer' : 'Mark as answered', () => { const said = field.value; at.editing = null; at.answer = undefined; settle(item, task, true, said); }, 'bt--do');
        field.addEventListener('keydown', event => { if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); save.click(); } });
        return h('div', { class: 'ask-r is-open' }, box, h('div', { class: 'answer' }, h('p', { text: words }), field, h('div', { class: 'answer__go' }, save, button('Cancel', stop), h('small', { text: 'Enter to save' }))));
      };
      const fill = () => {
        const want = lib.fold(at.query || '').trim();
        const shown = groups.map(g => ({ item: g.item, all: g.list, list: g.list.filter(q => q.done === (tab === 'done') && lib.fold(`${q.text} ${q.answer} ${g.item.title}`).includes(want)) })).filter(g => g.list.length);
        if (at.oldest) shown.reverse();
        list.replaceChildren(...shown.map(g => h('section', { class: 'card' }, h('header', null, h('div', null, h('button', { type: 'button', class: 'ask-t', 'data-key': 'qt:' + g.item.path, onclick: () => app.open(g.item), text: g.item.title }), h('small', { text: R.shortDate(g.item.date) })), h('small', { text: tab === 'done' ? `${g.list.length} answered` : `${g.list.length} open` })), g.list.map(q => ask(g.item, q)))));
        if (!shown.length) list.append(h('div', { class: 'none' }, want ? h('p', { text: tab === 'done' ? 'No answered question matches' : 'No open question matches' })
          : tab === 'done' ? [h('p', { text: 'Nothing answered yet' }), h('p', { class: 'sm', text: 'Tick a question, or write its answer, and it is kept here.' })] : h('p', { text: 'Nothing left to answer.' })));
      };
      const input = h('input', { type: 'search', value: at.query || '', placeholder: 'Find a question…', 'aria-label': 'Find a question', autocomplete: 'off', spellcheck: 'false', 'data-key': 'askq', oninput: () => { at.query = input.value; fill(); } });
      fill();
      const chip = (name, label, count) => h('button', { type: 'button', class: 'pill pill--big', 'aria-pressed': String(tab === name), 'data-key': 'tab:' + name, onclick: () => { at.tab = name; at.editing = null; app.refresh(); } }, label, h('small', { text: count }));
      return h('div', { class: 'page page--mid' },
        bigTitle(open ? `${some(open, 'question')} still open.` : 'Nothing left to answer.', done ? `${done} of ${done + open} answered so far.` : 'None answered so far.'),
        h('p', { class: 'say', text: 'Tick a question when it is settled, or click it to write the answer. Both are saved in the note.' }),
        h('div', { class: 'lib__bar' }, h('div', { class: 'pills' }, chip('open', 'Open', open), chip('done', 'Answered', done)), h('span', { class: 'lib__sort' }, h('label', { class: 'field field--s' }, input),
          h('button', { type: 'button', class: 'quiet', 'data-key': 'askorder', onclick: () => { at.oldest = !at.oldest; app.refresh(); } }, ic('sort'), at.oldest ? 'Oldest first' : 'Latest first'))),
        list);
    },
    keys(app, at, event) {
      if (event.key !== 'Escape' || !at.editing) return false;
      const key = at.editing;
      at.editing = null; at.answer = undefined;
      app.refresh();
      const row = app.view.querySelector(`[data-key="${CSS.escape('qa:' + key)}"]`);
      if (row) row.focus({ preventScroll: true });
      return true;
    }
  };

  // ---- Reader: page, focus mode and thread ----------------------------------------------------

  const minutes = item => parseInt(item.read, 10) || 1;
  const factsOf = item => facts([item.pinned && 'Pinned', R.longDate(item.date), item.kind !== 'sketch' && `${item.read} read`, item.kind !== 'sketch' && some(lib.words(item.body), 'word')]);
  const edit = (app, item) => item.kind === 'sketch' && !item.doc ? app.toast('This drawing came from outside. The app can edit it; the demo only shows it.')
    : app.go(item.kind === 'sketch' ? 'studio' : 'editor', { path: item.path });

  function bodyOf(app, item) {
    if (item.kind === 'sketch') return h('div', { class: 'art-card' }, R.drawing(item));
    const box = h('div', { class: 'md' }, R.markdown(item.body, links(app, (nth, done) => { lib.setTask(item.path, nth, done); R.did('tick', app); }), 2));
    if (!item.body.trim()) box.append(h('p', { class: 'say', text: 'This item is empty.' }));
    return box;
  }
  function slide(app, top) { app.view.scrollTo({ top, behavior: R.calm() ? 'auto' : 'smooth' }); }
  const place = (app, node) => node.getBoundingClientRect().top - app.view.getBoundingClientRect().top + app.view.scrollTop;

  function follow(app, at) {
    const item = lib.get(at.path), v = app.view, room = v.scrollHeight - v.clientHeight, part = room > 8 ? Math.min(1, v.scrollTop / room) : 1;
    const said = app.frame.querySelector('.progress');
    if (item && said) said.textContent = part > .995 ? '100% read' : `${Math.round(part * 100)}% · ${Math.max(1, Math.ceil(minutes(item) * (1 - part)))} min left`;
    const marks = [...v.querySelectorAll('.toc button')];
    if (marks.length) {
      let on = 0;
      marks.forEach((mark, i) => { const to = v.querySelector(`.md [data-line="${mark.dataset.to}"]`); if (to && place(app, to) < v.scrollTop + 120) on = i; });
      if (part > .995) on = marks.length - 1;
      marks.forEach((mark, i) => { if (i === on) mark.setAttribute('aria-current', 'true'); else mark.removeAttribute('aria-current'); });
    }
  }
  function autoScroll(app, at, on) {
    cancelAnimationFrame(at.frame);
    at.auto = on;
    app.redrawTop();
    if (!on) return;
    let last = performance.now(), top = app.view.scrollTop;
    const step = now => {
      if (!at.auto || !app.view.isConnected) return;
      if (Math.abs(app.view.scrollTop - top) > 3) top = app.view.scrollTop;   // moved by hand
      top += (now - last) / 1000 * (8 + (at.speed || 3) * 9);
      last = now;
      app.view.scrollTop = top;
      if (app.view.scrollTop + app.view.clientHeight >= app.view.scrollHeight - 1) return autoScroll(app, at, false);
      at.frame = requestAnimationFrame(step);
    };
    at.frame = requestAnimationFrame(step);
  }

  views.reader = {
    bare: at => at.mode === 'focus',
    crumbs(app, at) {
      const item = lib.get(at.path), home = ['Home', () => app.go('home')];
      if (!item) return [home];
      if (at.mode === 'focus') return [['Exit focus', app.back]];
      return at.mode === 'thread' ? [home, [item.title, () => app.go('reader', { path: item.path })], ['Investigation']] : [home, [item.title]];
    },
    tools(app, at) {
      const item = lib.get(at.path);
      if (!item) return [];
      if (at.mode === 'focus') {
        const speed = at.speed || 3, set = n => { at.speed = Math.max(1, Math.min(7, n)); app.redrawTop(); };
        return [h('button', { type: 'button', class: 'quiet' + (at.auto ? ' is-on' : ''), 'aria-pressed': String(!!at.auto), 'data-key': 'auto', onclick: () => autoScroll(app, at, !at.auto) }, ic(at.auto ? 'pause' : 'play'), 'Auto-scroll'),
          h('span', { class: 'speed' }, iconButton('minus', 'Slower', () => set(speed - 1)), h('span', { text: `Speed ${speed}/7` }), iconButton('plus', 'Faster', () => set(speed + 1))), iconButton('edit', 'Edit', () => edit(app, item))];
      }
      if (at.mode === 'thread') return [iconButton('download', 'Export as one file', () => app.export(item)), iconButton('edit', 'Edit', () => edit(app, item)), iconButton('folder', 'Show in folder', () => app.disk(item.path))];
      const art = item.kind === 'sketch';
      return [!art && h('span', { class: 'progress', 'aria-hidden': 'true' }), iconButton('edit', art ? 'Edit the drawing' : 'Edit', () => edit(app, item), { 'data-key': 'edit' }),
        iconButton(item.pinned ? 'unpin' : 'pin', item.pinned ? 'Unpin' : 'Pin to the top of the library', () => app.pinItem(item), { 'data-key': 'pin' }),
        !art && iconButton('thread', 'Investigation: this item and what it links to', () => app.go('reader', { path: item.path, mode: 'thread' })), !art && iconButton('out', 'Focus mode', () => app.go('reader', { path: item.path, mode: 'focus' })),
        iconButton('copy', art ? 'Copy the SVG' : 'Copy the Markdown', async () => app.toast(await R.copyText(art ? item.text : item.body) ? (art ? 'SVG copied' : 'Markdown copied') : 'Your browser did not allow copying')),
        iconButton('folder', 'Show in folder', () => app.disk(item.path)), iconButton('trash', 'Move to the trash', () => { app.trashItem(item); })];
    },
    draw(app, at) {
      const item = lib.get(at.path), art = item.kind === 'sketch', linked = lib.links(item).filter(link => link.item).map(link => link.item);
      const top = h('header', { class: 'doc__top' }, h('p', { class: 'doc__facts' }, kindPill(item.kind, R.NAMES[item.kind]), at.mode === 'thread' && kindPill('thread', 'Investigation'), h('span', { text: at.mode === 'thread' ? some(linked.length, 'linked item') : factsOf(item) })),
        h('h3', { class: 'doc__t', text: item.title }), item.tags.length > 0 && h('p', { class: 'doc__tags' }, tagButtons(app, item)));
      const body = bodyOf(app, item);
      if (at.find) R.light(body, at.find);
      if (at.mode === 'thread') {
        return h('article', { class: 'doc' }, top, body, h('div', { class: 'thread' }, caps(`Linked items (${linked.length})`), linked.length ? linked.map(other => h('section', { class: 'card' },
          h('header', null, kindPill(other.kind, R.NAMES[other.kind]), h('small', { text: R.longDate(other.date) }), iconButton('external', 'Open ' + other.title, () => app.open(other))), h('h4', { class: 'thread__t', text: other.title }), bodyOf(app, other)))
          : h('p', { class: 'say', text: 'This item links to nothing yet. Type [[ while writing to link another item.' })));
      }
      const outline = lib.outline(item.body);
      if (at.mode === 'focus') {
        return h('div', { class: 'focus' }, h('article', { class: 'doc' }, top, body), outline.length > 1 && h('nav', { class: 'toc', 'aria-label': 'On this page' }, caps('On this page'), outline.map(part => h('button', { type: 'button', class: 'l' + Math.min(3, part.level), 'data-to': part.line, 'data-key': 'toc' + part.line, text: part.text, onclick: () => { const to = app.view.querySelector(`.md [data-line="${part.line}"]`); if (to) slide(app, place(app, to) - 24); } }))));
      }
      const back = lib.backlinks(item), all = lib.all(), i = all.indexOf(item), older = all[i + 1], newer = all[i - 1];
      const step = (label, other, name) => other ? h('button', { type: 'button', class: 'step step--' + name, 'data-key': name, onclick: () => app.open(other) }, h('small', { text: label }), h('span', { text: other.title })) : h('span');
      return h('article', { class: 'doc' }, top, body,
        item.sources.length > 0 && h('section', { class: 'srcs' }, h('h4', { text: 'Sources' }), h('ol', null, item.sources.map(s => { const known = lib.all().find(other => other.kind === 'source' && other.path !== item.path && other.sources.some(own => own.url === s.url)); return h('li', null, known ? h('a', { href: '#demo', onclick: event => { event.preventDefault(); app.open(known); }, text: s.title }) : h('b', { text: s.title }), s.note && h('span', { text: ', ' + s.note }), h('code', { text: s.url })); }))),
        back.length > 0 && h('section', { class: 'card backs' }, h('header', null, h('h4', { text: 'Backlinks' }), h('small', { text: back.length })), back.map(other => h('button', { type: 'button', class: 'back', 'data-key': 'back:' + other.path, onclick: () => app.open(other) }, ic(other.kind), h('span', { text: other.title }), h('small', { text: R.shortDate(other.date) })))),
        h('nav', { class: 'steps', 'aria-label': 'Other items' }, step('Previous', newer, 'prev'), step('Next', older, 'next')),
        art && !item.doc && h('p', { class: 'say', text: 'This drawing came from outside. The app can edit it; the demo only shows it.' }));
    },
    shown(app, at) {
      const mark = at.find && app.view.querySelector('.md mark');
      if (mark) { mark.closest('p, li, h4, h5, blockquote, td, pre').classList.add('is-lit'); app.view.scrollTop = place(app, mark) - app.view.clientHeight * .3; }
      app.view.onscroll = () => follow(app, at);
      follow(app, at);
    },
    close(app, at) { at.auto = false; cancelAnimationFrame(at.frame); app.view.onscroll = null; },
    redrawn: follow,
    keys(app, at, event, typing) {
      const item = lib.get(at.path), low = event.key.toLowerCase();
      if (typing || event.metaKey || event.ctrlKey || event.altKey || !item) return false;
      if (low === 'e') edit(app, item);
      else if (low === 'f' && item.kind !== 'sketch') { if (at.mode === 'focus') app.back(); else app.go('reader', { path: item.path, mode: 'focus' }); }
      else if (at.mode === 'focus' && low === 's') autoScroll(app, at, !at.auto);
      else if (at.mode === 'focus' && /^[=+-]$/.test(event.key)) { at.speed = Math.max(1, Math.min(7, (at.speed || 3) + (event.key === '-' ? -1 : 1))); app.redrawTop(); }
      else return false;
      return true;
    }
  };

  // ---- Trash ---------------------------------------------------------------------------------------

  views.trash = {
    root: true,
    crumbs: () => [['Trash']],
    draw(app) {
      const gone = lib.trashed();
      const purge = (title, words, run) => app.ask(title, words, [['Delete for good', run, 'bt--bad'], ['Keep', () => {}]]);
      if (!gone.length) return h('div', { class: 'page page--mid' }, h('div', { class: 'none none--big' }, ic('trash'), h('h3', { text: 'Nothing in the trash' }), h('p', { text: 'What you or an agent delete is kept here until you delete it for good.' })));
      return h('div', { class: 'page page--mid' }, h('header', { class: 'lib__top' }, h('h3', null, 'Trash ', h('small', { text: some(gone.length, 'item') })), h('span', { class: 'lib__sort' }, button('Restore all', () => { while (lib.trashed().length) lib.restore(); app.toast('Everything is back in the library'); }), button('Empty trash', () => purge('Empty the trash?', `${some(gone.length, 'item')} will be deleted for good.`, () => lib.purge())))),
        h('p', { class: 'say', text: 'Deleted items are kept here until you restore them or delete them for good.' }),
        gone.map(entry => h('div', { class: 'item' }, ic(entry.item.kind), h('div', { class: 'item__in' }, h('b', { text: entry.item.title }), h('p', { text: '.trash/' + entry.file })),
          h('div', { class: 'item__keep' }, h('button', { type: 'button', class: 'bt', 'data-key': 'back:' + entry.file, 'aria-label': 'Restore ' + entry.item.title, onclick: () => { const item = lib.restore(entry.file); app.toast(`Restored “${item.title}”`, 'Open', () => app.open(item)); } }, 'Restore'), iconButton('x', `Delete ${entry.item.title} for good`, () => purge(`Delete “${entry.item.title}” for good?`, 'It cannot be brought back.', () => lib.purge(entry.file)))))));
    }
  };

  // ---- Settings --------------------------------------------------------------------------------------

  views.settings = {
    root: true,
    crumbs: () => [['Settings']],
    draw() {
      const pick = (label, rows, now, run, draw, className) => h('div', { class: className, role: 'radiogroup', 'aria-label': label, onkeydown: event => {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
        if (!step) return;
        event.preventDefault();
        const next = rows[(rows.findIndex(row => row[0] === now) + step + rows.length) % rows.length][0], group = event.currentTarget.parentNode;
        run(next);
        const button = document.querySelector(`[data-key="${CSS.escape(label + next)}"]`);
        if (button && group) button.focus({ preventScroll: true });
      } }, rows.map(row => h('button', { type: 'button', role: 'radio', 'aria-checked': String(row[0] === now), tabindex: row[0] === now ? '0' : '-1', 'data-key': label + row[0], onclick: () => run(row[0]) }, draw(row))));
      return h('div', { class: 'page page--mid' }, h('h3', { text: 'Settings' }),
        h('section', { class: 'set' }, h('h4', { text: 'Appearance' }), h('p', { class: 'say', text: 'The theme applies to both windows and this page.' }),
          pick('Theme', R.THEMES, R.prefs.theme, R.setTheme, row => [h('span', { class: 'swatch', 'data-look': row[0], 'aria-hidden': 'true' }, h('i'), h('span', null, h('b', { text: 'Aa' }), h('u'), h('u'))), row[1]], 'looks')),
        h('section', { class: 'set' }, h('h4', { text: 'Reading' }), h('p', { class: 'say', text: 'How a note looks while you read it.' }),
          pick('Reading font', R.FONTS, R.prefs.font, font => R.setReading({ font }), row => h('span', { class: 'face face--' + row[0], text: row[1] }), 'faces'),
          h('div', { class: 'sizes' }, h('span', { text: 'Text size' }), iconButton('minus', 'Smaller text', () => R.setReading({ size: Math.max(14, R.prefs.size - 1) })), h('output', { text: `${R.prefs.size} px` }), iconButton('plus', 'Larger text', () => R.setReading({ size: Math.min(22, R.prefs.size + 1) }))),
          h('div', { class: 'card set__try md' }, h('p', null, 'Shade is a timetable, not a quantity. ', h('strong', { text: 'Count the minutes' }), ', not the trees.'))),
        h('p', { class: 'say sm', text: 'The app has more here: every font on your computer, zoom, backups, updates and the agent server.' }));
    }
  };
})();
