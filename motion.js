// Keep decorative motion separate from the working demo and its keyboard controls.
(() => {
  'use strict';
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const still = () => reduced.matches || root.classList.contains('motion-off');
  const hero = document.querySelector('.hero');
  const wave = hero.querySelector('.wave');
  const ctx = wave.getContext('2d');
  const player = document.querySelector('.player');

  // A shallow sheet of ink dots, like the trails in the comet sketch.
  // Render the edges only. The central gap keeps the type clear on small screens.
  let width, height, color, visible = false, frame, last = 0, time = 0;
  const pointer = { x: 0, y: 0, strength: 0, target: 0 };

  function draw() {
    const compact = width < 760;
    const span = Math.min(760, width * .44);
    const step = compact ? 4 : 5.5;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = color;
    for (const side of [-1, 1]) {
      const phase = time + side * 1.1;
      for (let i = -3; i * step < span; i++) {
        const x = i * step, u = x / span;
        const left = side === -1 ? x : width - x;
        const falloff = Math.min(1, (1 - u) * 2.4);
        const bend = Math.cos(u * 6.5 + phase * .42);
        const depth = 75 + 46 * Math.cos(u * 7 + side * .72 + phase * .65);
        const base = (compact ? 215 : 167) + 210 * u * u + 26 * bend;
        for (let j = 0; j <= 34; j++) {
          const v = j / 34;
          const twist = Math.sin(u * 7.8 - 2.5 * v + phase);
          const y = base + (v - .45) * depth + (compact ? 17 : 48) * twist + v * v * 78;
          const px = left + side * (v * v * 21 - 10 * twist);
          const dx = px - pointer.x, dy = y - pointer.y;
          const force = pointer.strength * Math.max(0, 1 - (dx * dx + dy * dy) / 22000) ** 3;
          const weight = (1 - v * .78) * falloff;
          const radius = (.58 + v * .53 + force * 1.25) * (compact ? .84 : 1);
          ctx.globalAlpha = weight * (compact ? .32 : .47) + force * .25;
          ctx.beginPath();
          ctx.arc(px + force * dx * .5, y + force * (dy * .75 - 7), radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  function tick(now) {
    // The idle drift needs fewer repaints than the response to a pointer.
    if (now - last >= (pointer.target ? 16 : 40)) {
      time += Math.min(now - last, 70) * .00038;
      last = now;
      pointer.strength += (pointer.target - pointer.strength) * .19;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (!ctx || !visible || document.hidden || player.open) return;
    const scale = Math.min(devicePixelRatio, 2);
    width = wave.clientWidth;
    height = wave.clientHeight;
    wave.width = width * scale;
    wave.height = height * scale;
    ctx.scale(scale, scale);
    color = getComputedStyle(root).getPropertyValue('--accent').trim();
    if (still()) pointer.strength = 0;
    draw();
    if (!still()) frame = requestAnimationFrame(tick);
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => { visible = entries[0].isIntersecting; sync(); }).observe(wave);
    const reveal = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        reveal.unobserve(entry.target);
        if (!still()) entry.target.classList.add('enter');
      }
    }, { rootMargin: '0px 0px -5%' });
    document.querySelectorAll('.split, #workflow').forEach(section => reveal.observe(section));
  } else { visible = true; sync(); }

  if ('ResizeObserver' in window) new ResizeObserver(sync).observe(wave);
  else window.addEventListener('resize', sync);
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', sync);
  new MutationObserver(sync).observe(player, { attributes: true, attributeFilter: ['open'] });
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['class', 'data-theme'] });
  hero.addEventListener('pointermove', event => {
    if (!visible || still()) return;
    const box = wave.getBoundingClientRect();
    pointer.x = event.clientX - box.left;
    pointer.y = event.clientY - box.top;
    pointer.target = pointer.y > 0 && pointer.y < box.height && !event.target.closest('.demo') ? 1 : 0;
  });
  hero.addEventListener('pointerleave', () => { pointer.target = 0; });
  document.addEventListener('pointermove', event => {
    const key = event.target.closest('.btn, .bt, .find-b, .new');
    if (!key || still()) return;
    const box = key.getBoundingClientRect();
    key.style.setProperty('--glint', (23 + 45 * (event.clientX - box.x) / box.width) + '%');
  });
})();
