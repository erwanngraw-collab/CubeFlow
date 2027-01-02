/* A fixed star field and two translucent ribbons. Motion is CSS-only, so
   removing the host stops the scene without a resize loop or frame timer. */
(() => {
  const styles = document.createElement('style');
  styles.textContent = `
    .cf-sky{pointer-events:none;overflow:hidden;background:
      radial-gradient(ellipse 49% 54% at 52% 45%,#07091bd9,transparent),
      radial-gradient(ellipse 43% 52% at 96% 56%,#10397370,transparent),
      radial-gradient(ellipse 43% 66% at -5% 69%,#482187ab,transparent),
      radial-gradient(ellipse 64% 60% at 7% -6%,#31245e99,transparent),
      radial-gradient(ellipse 62% 52% at 75% 107%,#31148188,transparent),
      linear-gradient(155deg,#101027,#090b20 58%,#0f0d23)}
    .cf-sky canvas{position:absolute;pointer-events:none;display:block;inset:-7%;width:114%;height:114%;max-width:none;opacity:.55}
  `;
  document.head.append(styles);
  const key = 'cubeflow.sky.v1';
  const colors = {
    Lavender: { rotation: 0, accent: '#c8b4ff', decimal: '#e1d6ff' },
    Ocean: { rotation: -48, accent: '#70cbff', decimal: '#a8e4ff' },
    Mint: { rotation: -99, accent: '#65e4bc', decimal: '#a0f8da' },
    Rose: { rotation: 76, accent: '#ff93b5', decimal: '#ffc0d3' },
    Amber: { rotation: 146, accent: '#ffc46b', decimal: '#ffe0a2' },
    Slate: { rotation: null, accent: '#c1cfdf', decimal: '#dce6f2' },
  };
  const designs = ['Ribbons', 'Stars', 'Grid', 'Gradient', 'Aurora'];
  const motions = ['Drift', 'Orbit', 'Wave', 'Breathe', 'Zoom', 'Still'];
  const speeds = ['Slow', 'Normal', 'Fast'];
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(key)) || {}; } catch {}
  if (!Object.hasOwn(colors, saved.color)) saved.color = 'Lavender';
  function theme(prefs) {
    const root = document.documentElement;
    root.classList.toggle('monochrome', !!prefs.monochrome);
    root.style.setProperty('--accent', colors[prefs.color].accent);
    root.style.setProperty('--decimal', colors[prefs.color].decimal);
    const sky = document.getElementById('atmo');
    if (sky) paint(sky, prefs);
  }
  theme(saved);
  function paint(el, prefs) {
    const hue = colors[prefs.color].rotation;
    el.classList.add('cf-sky');
    el.style.filter = hue === null ? 'grayscale(1)' : hue ? 'hue-rotate(' + hue + 'deg)' : '';
    el.dataset.design = prefs.design || 'Ribbons';
    el.dataset.motion = prefs.motion || 'Drift';
    el.dataset.speed = prefs.speed || 'Normal';
  }
  function settings(host) {
    const appearance = document.createElement('div');
    appearance.className = 'sky-theme';
    appearance.innerHTML = '<label><input id="sky-mono" type="checkbox">Black &amp; white dark mode</label><small>Cube stickers keep their original colors.</small>';
    const presets = document.createElement('fieldset');
    presets.className = 'site-colors';
    presets.innerHTML = '<legend>Site color</legend>' + Object.entries(colors).map(([name, color]) =>
      `<button type="button" style="--swatch:${color.accent}" value="${name}">${name}</button>`).join('');
    host.prepend(presets, appearance);
    const mono = appearance.querySelector('input');
    mono.checked = !!saved.monochrome;
    host.closest('dialog').addEventListener('close', () => theme(saved), {once:true});
    const panel = document.createElement('div');
    panel.className = 'sky-settings';
    panel.innerHTML = '<div class="sky-preview"><div></div><span>12.34</span></div><div class="opt-row"></div>';
    host.querySelector('.cf-wall > span').after(panel);
    const preview = panel.querySelector('.sky-preview div');
    if (!cachedLayers) mount(preview);
    else for (const layer of cachedLayers) {
      const copy = document.createElement('canvas');
      copy.width = 760;
      copy.height = 230;
      copy.getContext('2d').drawImage(layer, 0, 0, copy.width, copy.height);
      preview.append(copy);
    }
    preview.setAttribute('aria-hidden', 'true');
    const prefs = { color: saved.color }, fields = {};
    function refresh() {
      for (const button of presets.querySelectorAll('button'))
        button.setAttribute('aria-pressed', !mono.checked && button.value === prefs.color);
      presets.dataset.color = prefs.color;
      prefs.monochrome = mono.checked;
      fields.speed.disabled = prefs.motion === 'Still';
      theme(prefs);
      paint(preview, prefs);
    }
    for (const [name, choices] of Object.entries({ Design: designs, Motion: motions, Speed: speeds })) {
      const id = name.toLowerCase();
      const label = document.createElement('label');
      const select = document.createElement('select');
      const initial = saved[id] ?? (id === 'speed' ? 'Normal' : choices[0]);
      for (const choice of choices) select.add(new Option(choice, choice, false, initial === choice));
      fields[id] = select;
      prefs[id] = select.value;
      select.name = id;
      select.onchange = () => { prefs[id] = select.value; refresh(); };
      label.append(name, select);
      panel.querySelector('.opt-row').append(label);
    }
    for (const button of presets.querySelectorAll('button')) button.onclick = () => {
      mono.checked = false;
      prefs.color = button.value;
      refresh();
      window.TimerLook.previewColor(colors[prefs.color].decimal);
    };
    mono.onchange = refresh;
    refresh();
  }
  function save() {
    const fields = document.querySelectorAll('#wall-settings .sky-settings select');
    if (!fields.length) return;
    saved = Object.fromEntries(Array.from(fields, field => [field.name, field.value]));
    saved.color = document.querySelector('#wall-settings .site-colors').dataset.color;
    saved.monochrome = document.getElementById('sky-mono').checked;
    try { localStorage.setItem(key, JSON.stringify(saved)); } catch { toast('Appearance settings will last for this visit only.'); }
    theme(saved);
  }
  let cachedLayers;
  function mount(el) {
    if (!el || el.querySelector('canvas[data-sky]')) return;
    paint(el, saved);
    el.setAttribute('aria-hidden', 'true');
    const w = Math.max(440, Math.min(1480, Math.round(innerWidth * 1.1)));
    const h = Math.max(560, Math.min(980, Math.round(innerHeight * 1.1)));
    if (cachedLayers && cachedLayers[0].width === w && cachedLayers[0].height === h) {
      el.append(...cachedLayers);
      return;
    }
    cachedLayers = [];
    const unit = Math.min(w, h) / 1050;
    const layer = () => {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      canvas.dataset.sky = '';
      cachedLayers.push(canvas);
      el.append(canvas);
      return canvas.getContext('2d', { willReadFrequently: true });
    };
    let seed = 314157;
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const field = layer();
    function glow(x, y, r, c, power, disc = false) {
      const g = field.createRadialGradient(x, y, 0, x, y, r);
      const stops = disc
        ? [
            [0, 0.74],
            [0.53, 0.72],
            [0.71, 0.96],
            [0.83, 0.51],
            [1, 0],
          ]
        : [
            [0, 1],
            [0.18, 0.75],
            [0.46, 0.37],
            [0.76, 0.1],
            [1, 0],
          ];
      for (const [t, v] of stops) g.addColorStop(t, 'rgba(' + c + ',' + power * v + ')');
      field.fillStyle = g;
      field.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    for (const [x, y, r, c, p] of [
      [0.01, 0.33, 0.42, '129,66,254', 0.27],
      [0.11, 0.67, 0.34, '97,46,252', 0.37],
      [0.34, 0.91, 0.42, '100,48,255', 0.23],
      [0.98, 0.41, 0.34, '75,93,245', 0.22],
      [0.97, 0.65, 0.23, '46,222,230', 0.22],
      [0.82, 0.82, 0.38, '119,56,255', 0.33],
      [0.82, -0.03, 0.41, '92,73,230', 0.21],
    ])
      glow(x * w, y * h, r * h, c, p);
    for (let i = 0; i < 95; i++) {
      const right = random() > 0.5;
      const x = right ? 1 - random() ** 2 * 0.32 : random() ** 2 * 0.32,
        y = random();
      const radius = (3 + random() ** 3 * 69) * unit;
      const c =
        right && y > 0.42 && y < 0.74 && i % 3 === 0
          ? '50,208,240'
          : i % 2
            ? '161,108,255'
            : '88,114,255';
      const a = (0.03 + random() ** 2 * 0.18) * (0.48 + Math.abs(x - 0.5));
      glow(x * w, y * h, radius * 2.1, c, a * 0.65);
      glow(x * w, y * h, radius, c, a, i % 3 !== 0);
    }
    for (let i = 0; i < Math.min((w * h) / 2900, 620); i++) {
      const x = random(),
        y = random(),
        strength = 1 - Math.exp(-((x - 0.5) ** 2 * 13 + (y - 0.45) ** 2 * 11));
      const r = (0.35 + random() ** 4 * 1.45) * Math.max(0.7, unit);
      const opacity = (0.12 + random() * 0.69) * strength;
      if (r > unit * 1.25) glow(x * w, y * h, r * 6, '163,148,255', opacity * 0.5);
      field.fillStyle = 'rgba(225,218,255,' + opacity + ')';
      field.beginPath();
      field.arc(x * w, y * h, r, 0, Math.PI * 2);
      field.fill();
    }
    // Strand intersections form bright folds; opacity tapers toward
    // the central readout and the distant end of each strand.
    function ribbon(ctx, points, palette, power) {
      const gradient = ctx.createLinearGradient(0, 0, w, 0);
      palette.forEach(([pos, color]) => gradient.addColorStop(pos, color));
      ctx.strokeStyle = gradient;
      ctx.globalCompositeOperation = 'lighter';
      const trace = (t, width, alpha) => {
        const p = points.map(
          (v, i) => (v[0] + v[1] * t + (v[2] || 0) * Math.sin(t * Math.PI)) * (i % 2 ? h : w),
        );
        ctx.lineWidth = width;
        ctx.globalAlpha = alpha * power;
        ctx.beginPath();
        ctx.moveTo(p[0], p[1]);
        ctx.bezierCurveTo(...p.slice(2, 8));
        ctx.bezierCurveTo(...p.slice(8));
        ctx.stroke();
      };
      for (let i = 0; i <= 32; i++) {
        const t = i / 32;
        trace(t, h * 0.039, 0.018 * Math.sin(Math.PI * t));
      }
      for (let i = 0; i <= 155; i++) {
        const t = i / 155;
        const crest = Math.exp(-((t - 0.265) ** 2) / 0.002);
        trace(
          t,
          Math.max(1, 1.85 * unit),
          (0.018 + 0.064 * crest + 0.019 * Math.sin(Math.PI * t)) * (0.76 + 0.45 * random()),
        );
      }
      for (const t of [0.21, 0.25, 0.265, 0.3, 0.42, 0.73, 0.93])
        trace(t, Math.max(0.75, 1.2 * unit), 0.18);
    }
    const left = layer(),
      right = layer();
    const lilac = [
      [0, '#9c56ff'],
      [0.14, '#c691ff'],
      [0.25, '#845fff'],
      [0.49, '#49239940'],
      [0.78, '#36147500'],
      [1, '#5c6fff00'],
    ];
    const blue = [
      [0, '#4a38a000'],
      [0.29, '#5538ec00'],
      [0.54, '#4b30dc65'],
      [0.74, '#7663ff'],
      [0.89, '#ba90ff'],
      [1, '#539afa'],
    ];
    ribbon(
      left,
      [
        [-0.12, 0],
        [0.36, 0.29],
        [0.12, 0.05],
        [0.49, 0.21, 0.1],
        [0.18, 0.08],
        [0.91, -0.23],
        [0.39, 0.09],
        [0.88, 0.09],
        [0.56, 0.02],
        [0.85, 0.19],
        [0.68, 0],
        [0.72, 0.04],
        [1.1, 0],
        [0.46, 0.27],
      ],
      lilac,
      1,
    );
    ribbon(
      left,
      [
        [-0.15, 0],
        [0.96, -0.08],
        [0.01, 0.01],
        [0.49, 0.06],
        [0.18, 0.08],
        [0.6, 0.18],
        [0.28, 0.05],
        [0.77, 0.07],
        [0.42, 0],
        [0.99, 0.09],
        [0.61, 0],
        [1.02, 0],
        [1.05, 0],
        [0.87, 0],
      ],
      lilac,
      0.39,
    );
    ribbon(
      right,
      [
        [-0.05, 0],
        [0.75, 0.1],
        [0.19, 0],
        [1.04, 0],
        [0.39, 0],
        [0.98, 0.12],
        [0.61, 0.03],
        [0.86, 0.1],
        [0.82, 0.14],
        [0.77, -0.15, -0.05],
        [0.86, -0.02],
        [0.5, 0.28],
        [1.15, 0],
        [0.39, 0.31],
      ],
      blue,
      1,
    );
    ribbon(
      right,
      [
        [-0.12, 0],
        [1.1, 0],
        [0.21, 0],
        [1.07, 0],
        [0.35, 0],
        [0.71, -0.02],
        [0.57, 0],
        [0.76, 0.1],
        [0.78, 0.02],
        [0.82, 0.2],
        [0.94, 0.04],
        [0.8, -0.27],
        [1.12, 0],
        [0.39, 0.03],
      ],
      blue,
      0.42,
    );
  }
  window.Atmosphere = { mount, settings, save };
})();
