// Re-Hub site: theme switch, search demo, tabs, downloads, menu and motion switch. No dependencies.
(function () {
  'use strict';

  var root = document.documentElement;
  var $ = function (selector, from) { return (from || document).querySelector(selector); };
  var $$ = function (selector, from) { return Array.prototype.slice.call((from || document).querySelectorAll(selector)); };
  var calmQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  function calm() { return calmQuery.matches || root.classList.contains('motion-off'); }

  function el(tag, className, content) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (content) node.textContent = content;
    return node;
  }
  function icon(name, className) {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    var use = document.createElementNS(ns, 'use');
    svg.setAttribute('class', 'i' + (className ? ' ' + className : ''));
    svg.setAttribute('aria-hidden', 'true');
    use.setAttribute('href', '#i-' + name);
    svg.append(use);
    return svg;
  }

  // Arrow, Home and End keys for a row of buttons.
  function arrows(buttons, choose) {
    buttons.forEach(function (button, i) {
      button.addEventListener('keydown', function (event) {
        var n = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: buttons.length - 1 }[event.key];
        if (n === undefined) return;
        event.preventDefault();
        n = (n + buttons.length) % buttons.length;
        choose(buttons[n]);
        buttons[n].focus();
      });
    });
  }

  // ---- Which computer is this? -------------------------------------------

  function platform() {
    var hint = navigator.userAgentData && navigator.userAgentData.platform;
    var value = hint || navigator.userAgent;
    if (/android|iphone|ipad|ipod|cros/i.test(value)) return '';
    // iPadOS introduces itself as a Mac, but a Mac has no touch screen.
    if (/macintosh/i.test(value) && navigator.maxTouchPoints > 1) return '';
    if (/windows/i.test(value)) return 'windows';
    if (/macos|macintosh|mac os/i.test(value)) return 'macos';
    if (/linux/i.test(value)) return 'linux';
    return '';
  }
  var os = platform();
  var osNames = { macos: 'macOS', windows: 'Windows', linux: 'Linux' };
  if (os === 'macos') $$('[data-mod]').forEach(function (key) { key.textContent = '⌘ ' + key.dataset.mod; });
  if (os) $$('[data-hero-get]').forEach(function (link) { link.textContent = 'Get Re-Hub for ' + osNames[os]; });

  // ---- Theme switch: every app window on the page follows -----------------

  var themeButtons = $$('[data-set-theme]');
  var windows = $$('.win[data-view]');
  var drawings = {};   // theme -> { view: [desktop drawing, phone drawing] }
  var themeRun = 0;

  function gather(from) {
    var set = {};
    $$('[data-shot]', from).forEach(function (svg) { (set[svg.dataset.shot] = set[svg.dataset.shot] || []).push(svg.cloneNode(true)); });
    return set;
  }
  // Paper is in the page. Each other theme is one small file, fetched once.
  function load(theme) {
    return drawings[theme] = drawings[theme] || fetch('img/app/' + theme + '.svg').then(function (response) {
      if (!response.ok) throw new Error('missing');
      return response.text();
    }).then(function (markup) {
      var file = new DOMParser().parseFromString(markup, 'image/svg+xml').documentElement;
      if (file.nodeName !== 'svg') throw new Error('unreadable');
      $('.sprite').append(document.importNode($('defs', file), true));
      return gather(file);
    }).catch(function (error) { delete drawings[theme]; throw error; });
  }
  // Lays the new drawing over the old one, fades it in, then drops the old one.
  function swap(win, set, run) {
    var fresh = set[win.dataset.view].map(function (svg) { return document.importNode(svg, true); });
    var settle = function () { win.replaceChildren.apply(win, [$('.win__dots', win)].concat(fresh)); };
    if (calm() || !win.offsetParent) { settle(); return; }
    var next = el('span', 'win__next');
    next.append.apply(next, fresh);
    win.append(next);
    next.getBoundingClientRect();
    next.classList.add('is-in');
    setTimeout(function () { if (run === themeRun) settle(); }, 320);
  }
  function check(theme) {
    themeButtons.forEach(function (button) {
      var on = button.dataset.setTheme === theme;
      button.setAttribute('aria-checked', on ? 'true' : 'false');
      button.tabIndex = on ? 0 : -1;
    });
  }
  function setTheme(button) {
    var theme = button.dataset.setTheme, run = ++themeRun;
    check(theme);
    load(theme).then(function (set) {
      if (run !== themeRun) return;
      root.dataset.theme = theme;
      windows.forEach(function (win) { swap(win, set, run); });
      windows[0].setAttribute('aria-label', windows[0].getAttribute('aria-label').replace(/in the \w+ theme/, 'in the ' + button.textContent.trim() + ' theme'));
    }, function () { if (run === themeRun) check(root.dataset.theme); });
  }
  if (themeButtons.length && window.fetch) {
    drawings.paper = Promise.resolve(gather(document));
    var themeGroup = themeButtons[0].parentNode;
    var warm = function () { themeButtons.forEach(function (button) { load(button.dataset.setTheme).catch(function () {}); }); };
    themeGroup.hidden = false;
    themeGroup.addEventListener('pointerover', warm, { once: true });
    themeGroup.addEventListener('focusin', warm, { once: true });
    check('paper');
    themeButtons.forEach(function (button) { button.addEventListener('click', function () { setTheme(button); }); });
    arrows(themeButtons, setTheme);
  }

  // ---- One file, four ways in: light the shared sentence once --------------

  var ways = $('[data-ways]');
  if (ways && window.IntersectionObserver && !calm()) {
    ways.classList.add('is-waiting');
    var seen = new IntersectionObserver(function (entries) {
      if (!entries.some(function (entry) { return entry.isIntersecting; })) return;
      seen.disconnect();
      ways.classList.remove('is-waiting');
    }, { rootMargin: '0px 0px -30% 0px' });
    seen.observe(ways);
  }

  // ---- Search demo ---------------------------------------------------------

  var find = $('[data-find]');
  if (find && window.rehubSearch) {
    var input = $('input', find), list = $('[data-hits]', find), count = $('[data-find-count]', find);
    var examples = $$('[data-q]', find), limit = 3;
    var kinds = { note: ['file-text', 'Note'], chat: ['chat-circle', 'Chat'], source: ['link-simple', 'Source'], sketch: ['scribble-loop', 'Sketch'] };

    var marked = function (tag, className, content, query) {
      var node = el(tag, className);
      rehubSearch.pieces(content, query).forEach(function (piece) {
        node.append(piece[1] ? el('mark', '', piece[0]) : piece[0]);
      });
      return node;
    };
    var show = function () {
      var query = input.value, hits = rehubSearch.search(query);
      list.replaceChildren();
      hits.slice(0, limit).forEach(function (hit) {
        var row = el('li'), text = el('div');
        text.append(marked('p', 'hits__t', hit.item.title, query));
        text.append(hit.snippet ? marked('p', 'hits__s', hit.snippet, query)
          : el('p', 'hits__s', hit.item.tags.length ? '#' + hit.item.tags.join('  #') : 'Drawing'));
        row.append(icon(kinds[hit.item.kind][0]), text, el('p', 'hits__m', kinds[hit.item.kind][1]));
        list.append(row);
      });
      if (!hits.length) {
        var none = el('li', 'hits__none');
        none.append(el('p', '', 'Nothing matches. Every word has to appear, so try fewer.'));
        list.append(none);
      }
      count.textContent = !query.trim() ? hits.length + ' items'
        : hits.length === 1 ? '1 match' : hits.length + ' matches';
      if (hits.length > limit) count.textContent += ', top ' + limit + ' shown';
      examples.forEach(function (button) {
        button.setAttribute('aria-pressed', button.dataset.q === query.trim() ? 'true' : 'false');
      });
    };
    examples.forEach(function (button) {
      button.addEventListener('click', function () { input.value = button.dataset.q; show(); });
    });
    input.addEventListener('input', show);
    $('form', find).addEventListener('submit', function (event) { event.preventDefault(); });
    $$('[hidden]', find).forEach(function (node) { node.hidden = false; });
    show();
  }

  // ---- Collect, read, write, sketch ----------------------------------------

  var modes = $('[data-modes]');
  if (modes) {
    var tabs = $$('[role="tab"]', modes);
    var select = function (tab) {
      tabs.forEach(function (other) {
        var on = other === tab;
        other.setAttribute('aria-selected', on ? 'true' : 'false');
        other.tabIndex = on ? 0 : -1;
        document.getElementById(other.getAttribute('aria-controls')).hidden = !on;
      });
    };
    tabs.forEach(function (tab) {
      document.getElementById(tab.getAttribute('aria-controls')).setAttribute('role', 'tabpanel');
      tab.addEventListener('click', function () { select(tab); });
    });
    arrows(tabs, select);
    $('[role="tablist"]', modes).hidden = false;
    modes.classList.add('is-tabbed');
    select(tabs[0]);
  }

  // ---- Header line, phone menu, motion switch -------------------------------

  var nav = $('.nav');
  function stuck() { nav.classList.toggle('is-stuck', window.scrollY > 8); }
  stuck();
  window.addEventListener('scroll', stuck, { passive: true });

  var menu = $('.menu');
  if (menu) {
    menu.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && menu.open) { menu.open = false; $('summary', menu).focus(); }
    });
    document.addEventListener('click', function (event) { if (menu.open && !menu.contains(event.target)) menu.open = false; });
    $$('a', menu).forEach(function (link) {
      link.addEventListener('click', function () {
        menu.open = false;
        var section = document.getElementById(link.hash.slice(1));
        if (section) { section.tabIndex = -1; section.focus({ preventScroll: true }); }
      });
    });
  }

  var toggle = $('[data-motion-toggle]');
  function syncToggle() {
    toggle.hidden = false;
    toggle.disabled = calmQuery.matches;
    toggle.setAttribute('aria-pressed', calm() ? 'true' : 'false');
    toggle.title = calmQuery.matches ? 'Your system setting already reduces motion' : '';
  }
  if (toggle) {
    toggle.addEventListener('click', function () {
      var off = !root.classList.contains('motion-off');
      root.classList.toggle('motion-off', off);
      try { localStorage.setItem('rehub-motion', off ? 'off' : 'on'); } catch (e) {}
      syncToggle();
    });
    calmQuery.addEventListener('change', syncToggle);
    syncToggle();
  }

  // ---- Downloads from /updates.json -----------------------------------------
  // The page keeps its release-page links until the manifest has a usable installer.

  function httpsUrl(value) {
    if (typeof value !== 'string' || !value.startsWith('https://') ||
        /[\\\s\u0000-\u001f\u007f]/.test(value)) return null;
    try {
      var url = new URL(value);
      return url.protocol === 'https:' && url.hostname && !url.username && !url.password ? value : null;
    } catch (_) {
      return null;
    }
  }
  function text(value) { return typeof value === 'string' ? value.trim() : ''; }

  var platforms = [
    { id: 'macos', keys: ['macos'], about: 'macOS 11 or newer, Apple silicon and Intel',
      warning: ['Not notarised by Apple.', 'If you trust this download, open it once, then choose Open Anyway in System Settings, under Privacy & Security.'] },
    { id: 'windows', keys: ['windows'], about: 'Windows 10 and 11, x86-64',
      warning: ['Unsigned installer.', 'If SmartScreen warns, choose More info, then Run anyway only if you trust this download.'] },
    { id: 'linux', keys: ['linux-appimage', 'linux-deb'], about: 'x86-64' }
  ];
  var formats = {
    macos: ['Disk image', '.dmg'],
    windows: ['Installer', '.exe'],
    'linux-appimage': ['AppImage', '.AppImage'],
    'linux-deb': ['Debian, Ubuntu', '.deb']
  };

  // The Mac install command is written once, in index.html, and moves into the new row.
  var command = $('[data-get-command]');
  var copy = command && $('[data-copy]', command);
  if (copy) {
    var line = $('code', command), copied;
    var select = function () { window.getSelection().selectAllChildren(line); };
    copy.addEventListener('click', function () {
      if (!navigator.clipboard) return select();
      navigator.clipboard.writeText(line.textContent).then(function () {
        copy.textContent = 'Copied';
        clearTimeout(copied);
        copied = setTimeout(function () { copy.textContent = 'Copy'; }, 2000);
      }, select);
    });
  }

  function row(item, featured) {
    var node = el('li', 'get__os' + (featured ? ' is-yours' : ''));
    node.dataset.platform = item.id;
    var what = el('div', 'get__what');
    what.append(el('h3', '', osNames[item.id]));
    // One installer: describe the system it needs, from the manifest when it says so.
    var about = item.assets.length === 1 && text(item.assets[0].label) || item.about;
    what.append(el('p', '', about.replace(/\s*\(([^()]+)\)$/, ', $1')));
    var files = el('div', 'get__files');
    item.assets.forEach(function (asset, i) {
      var format = formats[asset.key];
      var link = el('a', 'btn ' + (featured && i === 0 ? 'btn--solid' : 'btn--quiet'));
      link.href = asset.url;
      link.append(icon('download-simple'), el('span', '', item.assets.length > 1 ? format[1] : 'Download'));
      link.setAttribute('aria-label', 'Download ' + (item.assets.length > 1 ? format[1] + ' ' : '') + 'for ' + osNames[item.id] + ', ' + format[0]);
      var file = el('div', 'get__file');
      file.append(link, el('p', '', [item.assets.length > 1 ? '' : format[1], asset.size].filter(Boolean).join(' · ')));
      files.append(file);
    });
    var mark = el('img', 'get__mark');
    mark.src = 'img/os/' + item.id + '.svg';
    mark.alt = '';
    mark.width = mark.height = 44;
    node.append(mark, what, files);
    if (item.warning) {
      var warning = el('p', 'get__warn'), words = el('span');
      words.append(el('strong', '', item.warning[0]), ' ' + item.warning[1]);
      warning.append(icon('shield-warning'), words);
      node.append(warning);
    }
    if (item.id === 'macos' && command) node.append(command);
    return node;
  }

  function showDownloads(manifest) {
    var version = text(manifest && manifest.version), downloads = manifest && manifest.downloads;
    if (!version || !downloads || typeof downloads !== 'object' || Array.isArray(downloads)) return;
    var available = platforms.map(function (item) {
      var assets = item.keys.map(function (key) {
        var entry = downloads[key], url = httpsUrl(entry && entry.url);
        return url && { key: key, url: url, label: text(entry.label), size: text(entry.size) };
      }).filter(Boolean);
      return Object.assign({}, item, { assets: assets });
    }).filter(function (item) { return item.assets.length; });
    if (!available.length) return;

    available.sort(function (a, b) { return (b.id === os) - (a.id === os); });
    $('[data-get]').replaceChildren.apply($('[data-get]'), available.map(function (item) { return row(item, item.id === os); }));

    var names = available.map(function (item) { return osNames[item.id]; }).sort();
    var said = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0];
    said = said.replace('Linux, Windows and macOS', 'macOS, Windows and Linux');
    $('[data-version-badge]').textContent = 'Version ' + version + ' for ' + said;
    $('[data-get-version]').textContent = version;
    $('[data-foot-version]').textContent = version;
    // The windows may be drawn from a newer app than the one to download. Say so until it is out.
    $$('[data-next]').forEach(function (note) { note.hidden = note.dataset.next !== version; });

    var release = httpsUrl(manifest.url), published = text(manifest.published), intro = $('[data-get-intro]');
    if (release) $$('[data-release-link]').forEach(function (link) { link.href = release; });
    intro.replaceChildren();
    if (/^\d{4}-\d{2}-\d{2}$/.test(published)) {
      var date = el('time', '', new Date(published + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }));
      date.dateTime = published;
      intro.append('Released ', date, '. ');
    }
    if (release) {
      var notes = el('a', '', 'Read what changed');
      notes.href = release;
      intro.append(notes, '.');
    }

    var mine = available[0].id === os && available[0];
    if (mine) {
      var note = $('[data-hero-note]'), size = mine.assets[0].size;
      note.textContent = [size, 'no account', mine.warning && mine.warning[0].replace('.', '').toLowerCase().replace('apple', 'Apple')].filter(Boolean).join(' · ');
    }
  }

  if (window.fetch && window.AbortController) {
    var controller = new AbortController();
    var timeout = setTimeout(function () { controller.abort(); }, 5000);
    fetch('/updates.json', { cache: 'no-store', signal: controller.signal })
      .then(function (response) { return response.ok ? response.json() : null; })
      .then(showDownloads)
      .catch(function () {})
      .then(function () { clearTimeout(timeout); });
  }
})();
