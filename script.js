// Re-Hub site: downloads, menu and motion switch. The demo is in page.js. No dependencies.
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

  // ---- Which computer is this? -------------------------------------------

  function platform() {
    var hint = navigator.userAgentData && navigator.userAgentData.platform;
    var value = hint || navigator.userAgent;
    if (/android|iphone|ipad|ipod|cros/i.test(value)) return '';
    // iPadOS introduces itself as a Mac, but a Mac has no touch screen.
    if (/macintosh|macos/i.test(value) && navigator.maxTouchPoints > 1) return '';
    if (/windows/i.test(value)) return 'windows';
    if (/macos|macintosh|mac os/i.test(value)) return 'macos';
    if (/linux/i.test(value)) return 'linux';
    return '';
  }
  var os = platform();
  var osNames = { macos: 'macOS', windows: 'Windows', linux: 'Linux' };
  if (os === 'macos') $$('[data-mod]').forEach(function (key) { key.textContent = '⌘ ' + key.dataset.mod; });
  function targetPlatform(id) {
    $('[data-hero-get]').textContent = id ? 'Download for ' + osNames[id] : 'Download Re-Hub';
    $('[data-download]').dataset.download = id;
  }
  targetPlatform(os);

  // Keep both cuts off the network until the visitor starts the film.
  var player = $('.player'), video = $('video', player);
  if (player.showModal) {
    $$('[data-play]').forEach(function (link) {
      link.addEventListener('click', function (event) {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        var portrait = matchMedia('(max-width: 700px) and (orientation: portrait)').matches;
        player.classList.toggle('portrait', portrait);
        video.poster = portrait ? 'media/cover-portrait.webp' : 'media/cover.webp';
        video.src = portrait ? 'media/rehub-portrait.mp4' : link.href;
        player.showModal();
        video.play().catch(function () { /* Native controls remain available. */ });
      });
    });
    $('button', player).addEventListener('click', function () { player.close(); });
    player.addEventListener('click', function (event) { if (event.target === player) player.close(); });
    player.addEventListener('close', function () {
      video.pause();
      video.removeAttribute('src');
      video.load();
    });
  }

  // ---- Header line, phone menu, motion switch -------------------------------

  var nav = $('.nav'), links = $$('nav a', nav), current = '';
  var sections = $$('#demo, main > .section');
  function stuck() {
    var next = '';
    for (var i = sections.length - 1; i >= 0; i--) {
      if (sections[i].getBoundingClientRect().top > 120) continue;
      next = '#' + sections[i].id;
      break;
    }
    nav.classList.toggle('is-stuck', window.scrollY > 8);
    if (next === current) return;
    current = next;
    links.forEach(function (link) {
      if (link.hash === next) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  stuck();
  window.addEventListener('scroll', stuck, { passive: true });
  window.addEventListener('resize', stuck);

  $$('.nav details').forEach(function (menu) {
    menu.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && menu.open) { menu.open = false; $('summary', menu).focus(); }
    });
    function dismiss(event) {
      if (menu.open && !menu.contains(event.target)) menu.open = false;
    }
    document.addEventListener('click', dismiss);
    document.addEventListener('focusin', dismiss);
    $$('a', menu).forEach(function (link) {
      link.addEventListener('click', function () {
        menu.open = false;
        var section = document.getElementById(link.hash.slice(1));
        if (section) { section.tabIndex = -1; section.focus({ preventScroll: true }); }
      });
    });
  });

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
      var link = el('a', featured && i === 0 ? 'btn btn--solid' : 'btn');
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
    $('[data-version-badge]').textContent = 'v' + version + ' · ' + said;
    $('[data-get-version]').textContent = version;
    $('[data-foot-version]').textContent = version;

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

    targetPlatform(available[0].id === os ? os : '');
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
