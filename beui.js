// Plain JavaScript versions of two beUI components (MIT, beui.dev):
//   Range Slider  beui.dev/components/motion/range-slider
//   Color Picker  beui.dev/components/motion/color-picker
// Styles are in beui.css.
const BeUI = (() => {
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const make = (html) => {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  };

  // ---------- Motion ----------

  // A spring that calls `draw(value, velocity)` on each frame until it settles
  function spring(value, { stiffness, damping, mass }, draw) {
    let target = value, velocity = 0, frame = 0, last = 0;
    const tick = (now) => {
      let dt = Math.min(0.064, (now - last) / 1000);
      last = now;
      for (; dt > 0; dt -= 0.002) {
        const h = Math.min(dt, 0.002);
        velocity += ((target - value) * stiffness - velocity * damping) / mass * h;
        value += velocity * h;
      }
      if (Math.abs(target - value) < 0.001 && Math.abs(velocity) < 0.01) {
        value = target; velocity = 0; frame = 0;
      } else {
        frame = requestAnimationFrame(tick);
      }
      draw(value, velocity);
    };
    return {
      set(next) {
        target = next;
        if (calm()) return this.jump(next);
        if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
      },
      jump(next) {
        cancelAnimationFrame(frame);
        frame = 0; value = target = next; velocity = 0;
        draw(value, 0);
      },
    };
  }
  const GLIDE = { stiffness: 700, damping: 50, mass: 0.5 };
  const PRESS = { stiffness: 500, damping: 30, mass: 0.6 };
  const BOUNCY = { stiffness: 500, damping: 14, mass: 0.7 };

  // Progress of a "0.5s, bounce 0.2" spring at t seconds
  function morphAt(t) {
    const w = (2 * Math.PI) / 0.5, z = 0.8, wd = w * Math.sqrt(1 - z * z);
    return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
  }

  // Pointer dragging along `surface`, measured against `rail`
  function drag(surface, rail, handle, { start, point, end }) {
    let active = false;
    const send = (e) => {
      const r = rail.getBoundingClientRect();
      if (r.width) point(clamp((e.clientX - r.left) / r.width, 0, 1), clamp((e.clientY - r.top) / r.height, 0, 1));
    };
    surface.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      active = true;
      try { surface.setPointerCapture(e.pointerId); } catch (err) {}
      handle.focus({ preventScroll: true });
      surface.classList.remove('beui-keyboard');
      start();
      send(e);
    });
    surface.addEventListener('mousedown', (e) => e.preventDefault()); // keep focus on the handle
    surface.addEventListener('pointermove', (e) => { if (active) send(e); });
    const finish = () => { if (active) { active = false; end(); } };
    surface.addEventListener('pointerup', finish);
    surface.addEventListener('pointercancel', finish);
    surface.addEventListener('lostpointercapture', finish);
  }

  // Held arrow keys send many changes. They settle once, on release.
  function keys(handle, onStep, commit) {
    let moved = false;
    handle.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (!onStep(e)) return;
      e.preventDefault();
      moved = true;
    });
    const settle = () => { if (moved) { moved = false; commit(); } };
    handle.addEventListener('keyup', settle);
    handle.addEventListener('blur', settle);
  }

  // ---------- Range slider ----------

  function rangeSlider(root, { min = 0, max = 100, step = 1, value = min, label, format = String, onInput, onCommit }) {
    const steps = Math.floor((max - min) / step);
    const dots = steps <= 50
      ? Array.from({ length: steps + 1 }, (_, i) => `<i style="left:${(i / steps) * 100}%"></i>`).join('') : '';
    root.classList.add('beui-slider');
    root.innerHTML = `
      <div class="beui-slider-clip"><div class="beui-slider-fill"></div></div>
      <div class="beui-slider-dots">${dots}</div>
      <div class="beui-slider-thumb" role="slider" tabindex="0" aria-valuemin="${min}" aria-valuemax="${max}"></div>`;
    const [fill, thumb] = [root.querySelector('.beui-slider-fill'), root.querySelector('.beui-slider-thumb')];
    thumb.setAttribute('aria-label', label);

    let percent = 0, stretch = 1;
    const draw = () => {
      thumb.style.left = `calc(8px + (100% - 20px) * ${percent / 100})`;
      thumb.style.transform = `translateY(-50%) scaleY(${stretch})`;
      fill.style.transform = `translateX(${percent >= 100 ? '0%' : `calc(${percent - 100}% + ${14 - 0.16 * percent}px)`})`;
    };
    const toPercent = (v) => ((v - min) / (max - min)) * 100;
    const glide = spring(toPercent(value), GLIDE, (v) => { percent = v; draw(); });
    const grab = spring(1, BOUNCY, (v) => { stretch = v; draw(); });

    const show = (jump) => {
      thumb.setAttribute('aria-valuenow', value);
      thumb.setAttribute('aria-valuetext', format(value));
      glide[jump ? 'jump' : 'set'](toPercent(value));
    };
    const change = (next) => {
      const snapped = clamp(Math.round((next - min) / step) * step + min, min, max);
      if (snapped === value) return;
      value = snapped;
      show();
      onInput(value);
    };
    drag(root, root, thumb, {
      start: () => grab.set(1.35),
      point: (x) => change(min + x * (max - min)),
      end: () => { grab.set(1); onCommit(); },
    });
    keys(thumb, (e) => {
      const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 4, PageDown: -4 }[e.key];
      const next = by ? value + by * step : e.key === 'Home' ? min : e.key === 'End' ? max : null;
      if (next === null) return false;
      root.classList.add('beui-keyboard');
      change(next);
      return true;
    }, onCommit);
    thumb.addEventListener('focus', () => root.classList.toggle('beui-keyboard', thumb.matches(':focus-visible')));
    thumb.addEventListener('blur', () => root.classList.remove('beui-keyboard'));
    show(true);
    return { set(next) { if (next !== value) { value = next; show(); } } };
  }

  // ---------- Color math ----------

  const pair = (n) => Math.round(n).toString(16).padStart(2, '0');
  function hsvToRgb({ h, s, v }) {
    const f = (n) => {
      const k = (n + h / 60) % 6;
      return Math.round((v / 100 - (v / 100) * (s / 100) * Math.max(0, Math.min(k, 4 - k, 1))) * 255);
    };
    return { r: f(5), g: f(3), b: f(1) };
  }
  // `was` keeps the hue of grays and the saturation of black, which RGB can't hold
  function rgbToHsv({ r, g, b }, was = { h: 0, s: 0 }) {
    const top = Math.max(r, g, b), d = top - Math.min(r, g, b);
    let h = was.h;
    if (d) {
      h = top === r ? ((g - b) / d) % 6 : top === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h = (h * 60 + 360) % 360;
    }
    return { h, s: top ? (d / top) * 100 : was.s, v: (top / 255) * 100 };
  }
  const toHex = (hsv) => { const c = hsvToRgb(hsv); return `#${pair(c.r)}${pair(c.g)}${pair(c.b)}`; };
  function parseHex(text) {
    const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text.trim());
    if (!m) return null;
    const hex = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
    const n = (i) => parseInt(hex.slice(i, i + 2), 16);
    return { r: n(0), g: n(2), b: n(4) };
  }
  function hsvToHsl({ h, s, v }) {
    const l = (v / 100) * (1 - s / 200);
    return { h, s: l === 0 || l === 1 ? 0 : ((v / 100 - l) / Math.min(l, 1 - l)) * 100, l: l * 100 };
  }
  function hslToHsv({ h, s, l }, was) {
    const v = l / 100 + (s / 100) * Math.min(l / 100, 1 - l / 100);
    return { h, s: v ? 2 * (1 - l / 100 / v) * 100 : was.s, v: v * 100 };
  }

  // ---------- Color picker ----------

  const PIPETTE = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 9-8.400 8.400A2 2 0 0 0 3 18.800V21h2.200a2 2 0 0 0 1.400-.6L15 12M18 9l.4.4a1.500 1.500 0 1 1-2.100 2.100l-3.800-3.800a1.500 1.500 0 1 1 2.100-2.100l.4.4 2.500-2.500a2.100 2.100 0 1 1 3 3z"/></svg>';
  const thumbHTML = (attrs) => `
    <div class="beui-thumb" role="slider" tabindex="0" ${attrs}>
      <span class="beui-thumb-dot"></span><span class="beui-loupe"><span></span></span>
    </div>`;

  let current = null; // only one picker is open at a time

  // Opens under `anchor`. The `chip` inside it grows into the color area.
  function openColorPicker({ anchor, chip, host, value, label, presets, presetsLabel, onInput, onCommit }) {
    if (current) {
      const same = current.anchor === anchor;
      current.close(!same);
      if (same) return;
    }

    let hsv = rgbToHsv(parseHex(value));
    let format = 'HEX';
    const panel = make(`
      <div class="beui-picker" role="dialog">
        <div class="beui-area"><div class="beui-area-solid"></div><div class="beui-area-inner">
          ${thumbHTML('aria-label="Saturation and brightness" aria-roledescription="2D slider" aria-valuemin="0" aria-valuemax="100"')}
        </div></div>
        <div class="beui-row beui-item">
          ${window.EyeDropper ? `<button type="button" class="beui-round beui-dropper" aria-label="Pick a color from the screen" title="Pick a color from the screen">${PIPETTE}</button>` : ''}
          <div class="beui-hue"><div class="beui-rail">${thumbHTML('aria-label="Hue" aria-valuemin="0" aria-valuemax="360"')}</div></div>
        </div>
        <div class="beui-row beui-item">
          <button type="button" class="beui-round beui-format"></button>
          <div class="beui-fields"></div>
        </div>
        <div class="beui-presets beui-item" role="group"></div>
      </div>`);
    panel.setAttribute('aria-label', label);
    const get = (s) => panel.querySelector(s);
    const [area, hue, fields, formatBtn, presetBox] =
      ['.beui-area', '.beui-hue', '.beui-fields', '.beui-format', '.beui-presets'].map(get);
    const [areaThumb, hueThumb] = [area, hue].map((el) => el.querySelector('.beui-thumb'));

    // Thumbs glide on a spring, and the loupe swings with their speed
    const swing = (thumb) => {
      const tilt = spring(0, PRESS, (v) => thumb.style.setProperty('--tilt', `${v}deg`));
      return (velocity) => tilt.set(clamp(-velocity * 0.04, -16, 16));
    };
    const [swingArea, swingHue] = [swing(areaThumb), swing(hueThumb)];
    const areaX = spring(hsv.s, GLIDE, (v, speed) => { areaThumb.style.left = `${v}%`; swingArea(speed); });
    const areaY = spring(100 - hsv.v, GLIDE, (v) => { areaThumb.style.top = `${v}%`; });
    const hueX = spring(hsv.h / 3.6, GLIDE, (v, speed) => { hueThumb.style.left = `${v}%`; swingHue(speed); });

    function draw(move = 'set') {
      const hex = toHex(hsv);
      panel.style.setProperty('--hue', hsv.h);
      panel.style.setProperty('--color', hex);
      areaX[move](hsv.s); areaY[move](100 - hsv.v); hueX[move](hsv.h / 3.6);
      const [s, v, h] = [hsv.s, hsv.v, hsv.h].map(Math.round);
      areaThumb.setAttribute('aria-valuenow', s);
      areaThumb.setAttribute('aria-valuetext', `Saturation ${s}%, brightness ${v}%`);
      hueThumb.setAttribute('aria-valuenow', h);
      hueThumb.setAttribute('aria-valuetext', `${h} degrees`);
      presetBox.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.hex === hex)));
      fields.querySelectorAll('input').forEach((input) => { if (!input.dataset.draft) input.value = input.read(); });
    }
    function update(next) {
      const before = toHex(hsv);
      hsv = { h: clamp(next.h, 0, 360), s: clamp(next.s, 0, 100), v: clamp(next.v, 0, 100) };
      draw();
      const hex = toHex(hsv);
      if (hex !== before) onInput(hex);
    }

    const lift = (thumb) => ({
      start: () => thumb.classList.add('dragging'),
      end: () => { thumb.classList.remove('dragging'); onCommit(); },
    });
    drag(area, area, areaThumb, { ...lift(areaThumb), point: (x, y) => update({ ...hsv, s: x * 100, v: (1 - y) * 100 }) });
    drag(hue, get('.beui-rail'), hueThumb, { ...lift(hueThumb), point: (x) => update({ ...hsv, h: x * 360 }) });

    const step = (e) => {
      const n = e.shiftKey ? 10 : 1;
      return { ArrowRight: [n, 0], ArrowLeft: [-n, 0], ArrowUp: [0, n], ArrowDown: [0, -n], PageUp: [0, 10], PageDown: [0, -10] }[e.key];
    };
    keys(areaThumb, (e) => {
      const by = step(e);
      if (by) update({ ...hsv, s: hsv.s + by[0], v: hsv.v + by[1] });
      else if (e.key === 'Home' || e.key === 'End') update({ ...hsv, s: e.key === 'Home' ? 0 : 100 });
      else return false;
      return true;
    }, onCommit);
    keys(hueThumb, (e) => {
      const by = step(e);
      if (by) update({ ...hsv, h: Math.round(hsv.h) + by[0] + by[1] });
      else if (e.key === 'Home' || e.key === 'End') update({ ...hsv, h: e.key === 'Home' ? 0 : 360 });
      else return false;
      return true;
    }, onCommit);

    // ----- Hex, RGB and HSL fields
    const shake = (el) => {
      if (!calm()) el.animate({ translate: ['0', '-5px', '5px', '-3px', '3px', '0'] }, 300);
    };
    function hexField() {
      const wrap = make(`<div class="beui-hex"><span aria-hidden="true">#</span><input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="7" aria-label="Hex color"></div>`);
      const input = wrap.querySelector('input');
      input.read = () => toHex(hsv).slice(1).toUpperCase();
      const settle = () => {
        if (!input.dataset.draft) return;
        delete input.dataset.draft;
        const rgb = parseHex(input.value);
        if (rgb) { update(rgbToHsv(rgb, hsv)); onCommit(); } else shake(wrap);
        input.value = input.read();
      };
      input.addEventListener('input', () => {
        input.dataset.draft = '1';
        const text = input.value.replace(/^#/, '');
        if (text.length === 6 && parseHex(text)) update(rgbToHsv(parseHex(text), hsv));
      });
      input.addEventListener('blur', settle);
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); settle(); } });
      return [wrap, make('<span class="beui-swatch" aria-hidden="true"></span>')];
    }
    function numberField(short, name, max, read, write) {
      const wrap = make(`<label class="beui-channel"><input type="text" inputmode="numeric" autocomplete="off" aria-label="${name}"><span aria-hidden="true">${short}</span></label>`);
      const input = wrap.querySelector('input');
      input.read = () => String(Math.round(read()));
      input.addEventListener('input', () => {
        input.dataset.draft = '1';
        input.value = input.value.replace(/\D/g, '').slice(0, 3);
        if (input.value) update(write(clamp(Number(input.value), 0, max)));
      });
      const settle = () => {
        if (!input.dataset.draft) return;
        delete input.dataset.draft;
        input.value = input.read();
        onCommit();
      };
      input.addEventListener('blur', settle);
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); settle(); } });
      keys(input, (e) => {
        const by = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0;
        if (!by) return false;
        delete input.dataset.draft;
        update(write(clamp(Math.round(read()) + by * (e.shiftKey ? 10 : 1), 0, max)));
        return true;
      }, onCommit);
      return wrap;
    }
    const channels = {
      HEX: hexField,
      RGB: () => [['R', 'Red', 'r'], ['G', 'Green', 'g'], ['B', 'Blue', 'b']].map(([short, name, k]) =>
        numberField(short, name, 255, () => hsvToRgb(hsv)[k], (n) => rgbToHsv({ ...hsvToRgb(hsv), [k]: n }, hsv))),
      HSL: () => [['H', 'Hue', 'h', 360], ['S', 'Saturation', 's', 100], ['L', 'Lightness', 'l', 100]].map(([short, name, k, max]) =>
        numberField(short, name, max, () => hsvToHsl(hsv)[k], (n) => hslToHsv({ ...hsvToHsl(hsv), [k]: n }, hsv))),
    };
    const nextFormat = () => ({ HEX: 'RGB', RGB: 'HSL', HSL: 'HEX' })[format];
    function showFormat() {
      formatBtn.innerHTML = `<span>${format}</span>`;
      formatBtn.setAttribute('aria-label', `${format} values. Switch to ${nextFormat()}`);
      fields.replaceChildren(...channels[format]());
    }
    formatBtn.addEventListener('click', () => {
      format = nextFormat();
      showFormat();
      if (!calm()) formatBtn.firstChild.animate({ translate: ['0 10px', '0 0'], opacity: [0, 1] }, { duration: 260, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
      draw();
    });

    // ----- Presets and eyedropper
    presetBox.setAttribute('aria-label', presetsLabel);
    presetBox.append(...presets.map(({ hex, name }) => {
      const b = make(`<button type="button" class="beui-preset" data-hex="${hex}" style="--preset:${hex}"></button>`);
      b.title = name;
      b.setAttribute('aria-label', name);
      b.addEventListener('click', () => { update(rgbToHsv(parseHex(hex), hsv)); onCommit(); });
      return b;
    }));
    const dropper = get('.beui-dropper');
    if (dropper) dropper.addEventListener('click', async () => {
      try {
        const { sRGBHex } = await new window.EyeDropper().open();
        const rgb = parseHex(sRGBHex);
        if (rgb && current && current.panel === panel) { update(rgbToHsv(rgb, hsv)); onCommit(); }
      } catch (err) {} // closed with Escape
    });

    // ----- Open: place the panel, then grow the chip into the area
    showFormat();
    draw('jump');
    host.append(panel);
    const view = document.documentElement;
    const gap = 8, foot = parseFloat(getComputedStyle(view).scrollPaddingBottom) || 0;
    const base = anchor.getBoundingClientRect(), hostBox = host.getBoundingClientRect();
    const height = panel.offsetHeight, width = panel.offsetWidth;
    const fitsBelow = base.bottom + gap + height <= innerHeight - foot - gap;
    const above = !fitsBelow && base.top - gap - height >= gap;
    panel.style.top = `${above ? base.top - hostBox.top - gap - height : base.bottom - hostBox.top + gap}px`;
    panel.style.left = `${clamp(base.left, gap, view.clientWidth - width - gap) - hostBox.left}px`;
    if (!fitsBelow && !above) scrollBy({ top: base.bottom + gap + height - (innerHeight - foot - gap), behavior: calm() ? 'auto' : 'smooth' });

    function morph(opening) {
      const from = chip.getBoundingClientRect(), to = area.getBoundingClientRect();
      const frames = Array.from({ length: 41 }, (_, i) => {
        const p = i === 40 ? 1 : morphAt((i / 40) * 0.6);
        const q = opening ? p : 1 - p; // 0 is the chip, 1 is the area
        const w = Math.max(1, from.width + (to.width - from.width) * q), h = Math.max(1, from.height + (to.height - from.height) * q);
        const [sx, sy] = [w / to.width, h / to.height];
        const r = Math.max(0, from.width / 2 + (12 - from.width / 2) * q);
        return {
          transform: `translate(${(from.left - to.left) * (1 - q)}px, ${(from.top - to.top) * (1 - q)}px) scale(${sx}, ${sy})`,
          borderRadius: `${r / sx}px / ${r / sy}px`,
        };
      });
      return area.animate(frames, { duration: 600, fill: opening ? 'none' : 'forwards' });
    }

    chip.classList.add('beui-chip-out');
    anchor.setAttribute('aria-expanded', 'true');
    if (!calm()) { panel.classList.add('beui-opening'); morph(true); }

    const onPress = (e) => { if (!panel.contains(e.target) && !anchor.contains(e.target)) close(); };
    const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } };
    document.addEventListener('pointerdown', onPress, true);
    document.addEventListener('keydown', onKey);

    function close(instant) {
      if (!current || current.panel !== panel) return;
      if (panel.contains(document.activeElement)) anchor.focus({ preventScroll: true }); // also settles a typed value
      current = null;
      document.removeEventListener('pointerdown', onPress, true);
      document.removeEventListener('keydown', onKey);
      anchor.setAttribute('aria-expanded', 'false');
      const done = () => { panel.remove(); chip.classList.remove('beui-chip-out'); };
      if (instant || calm()) return done();
      panel.classList.remove('beui-opening');
      panel.classList.add('beui-closing');
      panel.inert = true;
      setTimeout(done, 380); // the spring is home by now, the rest is settling
      morph(false);
    }

    current = {
      anchor, panel, close,
      set(hex) { if (hex !== toHex(hsv)) { hsv = rgbToHsv(parseHex(hex), hsv); draw(); } },
    };
    areaThumb.focus({ preventScroll: true });
  }

  return {
    rangeSlider,
    openColorPicker,
    closeColorPicker: () => { if (current) current.close(true); },
    // Show a color that changed elsewhere, such as by undo
    syncColorPicker: (anchor, hex) => { if (current && current.anchor === anchor) current.set(hex); },
  };
})();
