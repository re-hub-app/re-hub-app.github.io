// The search demo: a small sample library and a port of the ranking rules in
// the Re-Hub app, so the page finds, orders and quotes items as the app does.
(function (root, make) {
  if (typeof module === 'object') module.exports = make();
  else root.rehubSearch = make();
})(this, function () {
  'use strict';

  var items = [
 {
  "title": "Arguing with the draft",
  "kind": "chat",
  "date": "2026-12-10",
  "path": "chats/2026-12-10-arguing-with-the-draft.md",
  "tags": [
   "argument",
   "review"
  ],
  "pinned": false,
  "body": "**Me:** What is the weakest part of the draft?\n\n**Assistant:** The cloudy day. You claim people cross for shade, but you only watched them in full sun.\n\nAdded as an open question in [[Plant for the 3 pm walk]].\n"
 },
 {
  "title": "Plant for the 3 pm walk",
  "kind": "note",
  "date": "2026-12-09",
  "path": "notes/2026-12-09-plant-for-the-3-pm-walk.md",
  "tags": [
   "shade",
   "streets",
   "argument"
  ],
  "pinned": true,
  "body": "Most planting plans count trees. This note argues for counting **shaded minutes** on the walk people already take.\n\n## The claim\n\nA row of trees on the west side of a street shades the pavement when school ends. The same row on the east side shades parked cars. See [[Canopy survey, 14 streets]] for the positions.\n\n> Shade is a timetable, not a quantity.\n\n## What supports it\n\n- People cross the road to reach shade, even when it adds distance: [[Walking speed and heat]]\n- Two short gaps feel worse than one long one: [[What counts as shade]]\n- The loop between planting and walking is drawn in [[Shade loop]]\n\n## Still open\n\n- [x] Walk all 14 streets once at 3 pm\n- [ ] Repeat the walk on a cloudy day\n- [ ] Ask the school when pupils actually leave\n"
 },
 {
  "title": "Two Sides Of A Street",
  "kind": "sketch",
  "date": "2026-12-08",
  "path": "diagrams/2026-12-08-two-sides-of-a-street.svg",
  "tags": [],
  "pinned": false,
  "body": ""
 },
 {
  "title": "Planting on narrow pavements",
  "kind": "source",
  "date": "2026-12-07",
  "path": "sources/2026-12-07-planting-on-narrow-pavements.md",
  "tags": [
   "streets",
   "planting"
  ],
  "pinned": false,
  "body": "Source: https://example.org/narrow-pavements\n\n## Key points\n\n- Root space matters more than pavement width\n- A tall narrow crown shades the opposite side\n"
 },
 {
  "title": "Shade Loop",
  "kind": "sketch",
  "date": "2026-12-06",
  "path": "diagrams/2026-12-06-shade-loop.svg",
  "tags": [],
  "pinned": false,
  "body": ""
 },
 {
  "title": "What counts as shade",
  "kind": "note",
  "date": "2026-12-05",
  "path": "notes/2026-12-05-what-counts-as-shade.md",
  "tags": [
   "shade",
   "method"
  ],
  "pinned": false,
  "body": "A pavement square counts as shaded when a standing adult's **head and shoulders** are out of direct sun.\n\n## Why not measure the ground\n\nGround shade is easy to photograph and easy to get wrong. A hedge shades the kerb and nobody's face.\n\n## Rule used in the field\n\n1. Stand in the middle of the pavement.\n2. Note sun or shade every ten steps.\n3. Write the time next to each street, not each step.\n\nUsed in [[Plant for the 3 pm walk]].\n\n- [ ] Agree what to do with dappled light\n"
 },
 {
  "title": "Walking speed and heat",
  "kind": "source",
  "date": "2026-12-04",
  "path": "sources/2026-12-04-walking-speed-and-heat.md",
  "tags": [
   "shade",
   "walking"
  ],
  "pinned": false,
  "body": "Source: https://example.org/walking-heat\n\n## Key points\n\n- People cross the road to reach shade\n- They slow down inside it\n"
 },
 {
  "title": "Canopy survey, 14 streets",
  "kind": "source",
  "date": "2026-12-02",
  "path": "sources/2026-12-02-canopy-survey-14-streets.md",
  "tags": [
   "streets",
   "survey"
  ],
  "pinned": true,
  "body": "Source: https://example.org/canopy-survey\n\n## Key points\n\n- Tree positions and crown width for 14 streets\n- Records which side of the street each tree stands on\n- Does not record the time of day\n"
 },
 {
  "title": "How should I sample the streets?",
  "kind": "chat",
  "date": "2026-12-01",
  "path": "chats/2026-12-01-how-should-i-sample-the-streets.md",
  "tags": [
   "method",
   "streets"
  ],
  "pinned": false,
  "body": "**Me:** I can walk 14 streets in one afternoon. Should I pick the busiest ones?\n\n**Assistant:** Busy streets tell you about demand, not about shade. Pick pairs: two streets with similar width, one planted and one bare.\n\n**Me:** And the time of day?\n\n**Assistant:** Fix one time and keep it. If the argument is about the walk home, use the hour of the walk home.\n\nOutcome: walk pairs of streets at 3 pm. Written up in [[Plant for the 3 pm walk]].\n"
 },
 {
  "title": "Questions before walking",
  "kind": "note",
  "date": "2026-11-28",
  "path": "notes/2026-11-28-questions-before-walking.md",
  "tags": [
   "method",
   "planning"
  ],
  "pinned": false,
  "body": "- Which streets do people use because they must, and which because they like them?\n- Does a wall shade as well as a tree?\n- What would change my mind?\n\nStarted from [[How should I sample the streets?]].\n"
 }
];

  function fold(text) {
    return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }
  function wordStart(text, at) {
    return at === 0 || !/[\p{L}\p{N}]/u.test(text[at - 1]);
  }

  // word, "exact phrase", #tag, tag:name, type:kind, is:pinned, is:unpinned
  function parse(query) {
    var tokens = [], current = '', inQuote = false, quoted = false;
    Array.from(query).forEach(function (c) {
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

    var out = { terms: [], tags: [], kinds: [], pinned: null };
    tokens.forEach(function (token) {
      var folded = fold(token[0]).split(/\s+/).filter(Boolean).join(' ');
      if (!folded) return;
      var colon = folded.indexOf(':');
      if (colon >= 0) {
        var key = folded.slice(0, colon), value = folded.slice(colon + 1).trim();
        if (key === 'type' || key === 'kind') {
          var kind = { note: 'note', chat: 'chat', source: 'source', sketch: 'sketch', sketche: 'sketch', diagram: 'sketch' }[value.replace(/s+$/, '')];
          if (kind) { if (out.kinds.indexOf(kind) < 0) out.kinds.push(kind); return; }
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
    var best = 0;
    for (var at = title.indexOf(term); at >= 0; at = title.indexOf(term, at + term.length)) {
      if (wordStart(title, at)) return 80;
      best = 60;
    }
    return best;
  }
  function tagScore(tags, term) {
    return tags.reduce(function (best, tag) {
      return Math.max(best, tag === term ? 45 : tag.startsWith(term) ? 35 : tag.includes(term) ? 25 : 0);
    }, 0);
  }
  function bodyScore(body, term) {
    var first = body.indexOf(term);
    if (first < 0) return null;
    var score = 10, start = false;
    for (var n = 0, at = first; n < 5 && at >= 0; n++, at = body.indexOf(term, at + term.length)) {
      if (n) score += 2;
      if (wordStart(body, at)) start = true;
    }
    return [score + (start ? 4 : 0), first];
  }

  function plain(text) {
    return text.split('\n').map(function (line) {
      var before;
      line = line.trimStart();
      do {
        before = line;
        line = line.replace(/^#+(?= |$)\s*/, '').replace(/^>\s*/, '').replace(/^[-*+] \s*/, '')
          .replace(/^\d{1,3}[.)] \s*/, '').replace(/^\[[ xX]\] \s*/, '');
      } while (line !== before);
      return line.replace(/\[\[([^\]]*)\]\]/g, function (_, inner) { return inner.split('|').pop().trim(); })
        .replace(/[*`]/g, '');
    }).join(' ').split(/\s+/).filter(Boolean).join(' ');
  }

  // Position in the original text of the character at `at` in the folded text.
  function original(body, at) {
    for (var i = 0, seen = 0; i < body.length; i++) {
      if (body[i] === '*' || body[i] === '`') continue;
      if (seen++ === at) return i;
    }
    return body.length;
  }
  function snippet(body, at) {
    var start = Math.max(0, at - 48), before = body.slice(start, at), gap = before.lastIndexOf('\n\n');
    if (gap >= 0) start += gap + 2;
    else if (start > 0) { var space = before.search(/\s/); if (space >= 0) start += space; }
    var end = Math.min(body.length, at + 132);
    if (end < body.length) {
      var tail = body.slice(at, end), last = tail.length - 1;
      while (last >= 0 && !/\s/.test(tail[last])) last--;
      if (last > 66) end = at + last;
    }
    var text = plain(body.slice(start, end));
    if (!text) return '';
    return (body.slice(0, start).trim() ? '…' : '') + text + (body.slice(end).trim() ? '…' : '');
  }

  function search(query) {
    var q = parse(query);
    if (!q.terms.length && !q.tags.length && !q.kinds.length && q.pinned === null) {
      return items.map(function (item) { return { item: item, score: 0, snippet: '' }; });
    }
    var hits = [];
    items.forEach(function (item, index) {
      if (q.kinds.length && q.kinds.indexOf(item.kind) < 0) return;
      if (q.pinned !== null && item.pinned !== q.pinned) return;
      var title = fold(item.title), tags = item.tags.map(fold);
      var body = fold(item.body.replace(/[*`]/g, '').replace(/[\n\t\r]/g, ' '));
      var score = 0, first = -1;
      var all = q.tags.every(function (wanted) {
        var best = tags.reduce(function (b, tag) {
          return Math.max(b, tag === wanted ? 50 : tag.startsWith(wanted) ? 35 : 0);
        }, 0);
        score += best;
        return best > 0;
      }) && q.terms.every(function (term) {
        var t = titleScore(title, term), g = tagScore(tags, term), b = bodyScore(body, term);
        if (!t && !g && !b) return false;
        score += t + g + (b ? b[0] : 0);
        if (first < 0 && b) first = b[1];
        return true;
      });
      if (!all) return;
      if (q.terms.length > 1 && title.includes(q.terms.join(' '))) score += 40;
      if (score > 0 && item.pinned) score += 2;
      hits.push({ item: item, index: index, score: score, snippet: first < 0 ? '' : snippet(item.body, original(item.body, first)) });
    });
    return hits.sort(function (a, b) { return b.score - a.score || a.index - b.index; });
  }

  // Splits text into [text, isMatch] pieces for highlighting.
  function pieces(text, query) {
    var q = parse(query), folded = fold(text), marks = [];
    q.terms.concat(q.tags).filter(Boolean).forEach(function (needle) {
      for (var at = folded.indexOf(needle); at >= 0; at = folded.indexOf(needle, at + needle.length)) marks.push([at, at + needle.length]);
    });
    if (!marks.length || folded.length !== text.length) return [[text, false]];
    marks.sort(function (a, b) { return a[0] - b[0]; });
    var out = [], pos = 0;
    marks.forEach(function (m) {
      if (m[1] <= pos) return;
      var from = Math.max(m[0], pos);
      if (from > pos) out.push([text.slice(pos, from), false]);
      out.push([text.slice(from, m[1]), true]);
      pos = m[1];
    });
    if (pos < text.length) out.push([text.slice(pos), false]);
    return out;
  }

  return { items: items, search: search, pieces: pieces };
});
