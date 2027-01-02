(() => {
  const key = 'cubeflow.timer-look.v1';
  const defaults = { font: 'Inter', size: 100, digits: '#ffffff', fraction: document.documentElement.style.getPropertyValue('--decimal') || '#e1d6ff', animation: 'Rise', glow: true };
  const fonts = {
    Inter: 'Inter, sans-serif',
    Mono: 'Consolas, "Courier New", monospace',
    Rounded: '"Arial Rounded MT Bold", "Trebuchet MS", ui-rounded, sans-serif',
    Serif: 'Georgia, serif',
  };
  const effects = {
    Rise: [{ opacity: .45, transform: 'translateY(.06em)' }, { opacity: 1, transform: 'none' }],
    Flip: [{ transform: 'perspective(8em) rotateX(-55deg)' }, { transform: 'none' }],
    Pop: [{ transform: 'scale(.86)' }, { transform: 'scale(1.03)' }, { transform: 'none' }],
    Off: null,
  };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let previewColor;
  let prefs = { ...defaults }, draft, display, previous, animation;
  try {
    const stored = JSON.parse(localStorage.getItem(key));
    if (stored) {
      if (typeof stored.glow === 'boolean') prefs.glow = stored.glow;
      if (Object.hasOwn(fonts, stored.font)) prefs.font = stored.font;
      if (Object.hasOwn(effects, stored.animation)) prefs.animation = stored.animation;
      if (Number.isFinite(stored.size)) prefs.size = Math.min(130, Math.max(60, stored.size));
      for (const field of ['digits', 'fraction'])
        if (/^#[\da-f]{6}$/i.test(stored[field])) prefs[field] = stored[field];
    }
  } catch {}

  function apply(el, p) {
    el.style.fontFamily = fonts[p.font];
    el.style.setProperty('--digit-size', p.size / 100);
    el.style.setProperty('--digits', p.digits);
    el.style.setProperty('--fraction', p.fraction);
    el.dataset.effect = p.animation;
    el.dataset.glow = p.glow;
  }
  function play(el, effect) {
    animation?.cancel();
    if (effects[effect] && !reduced.matches)
      animation = el.animate(effects[effect], { duration: 250, easing: 'ease-out' });
  }
  reduced.addEventListener('change', () => animation?.cancel());

  function settings(host) {
    draft = { ...prefs };
    const panel = document.createElement('fieldset');
    panel.className = 'timer-look';
    panel.innerHTML = `<legend>Timer digits</legend>
      <div class="look-preview"><div>12<span>.34</span></div></div>
      <label class="look-glow"><input type="checkbox" name="glow"> Timer glow</label>
      <div class="opt-row">
        <label>Font<select name="font"></select></label>
        <label>Animation<select name="animation"></select></label>
      </div>
      <label class="look-size">Size<input type="range" name="size" min="60" max="130" step="5"><output></output></label>
      <div class="look-colors">
        <label><input type="color" name="digits">Seconds</label>
        <label><input type="color" name="fraction">Decimals</label>
        <button type="button" class="link">Reset digits</button>
      </div>`;
    host.querySelector('.cf-wall').before(panel);
    const preview = panel.querySelector('.look-preview div');
    for (const [name, choices] of Object.entries({font: fonts, animation: effects}))
      for (const option of Object.keys(choices)) panel.elements[name].add(new Option(option));
    function refresh() {
      for (const name of Object.keys(defaults)) {
        if (name === 'glow') panel.elements.glow.checked = draft.glow;
        else panel.elements[name].value = draft[name];
      }
      panel.querySelector('output').value = draft.size + '%';
      apply(preview, draft);
    }
    panel.oninput = ({target}) => {
      draft[target.name] = target.type === 'checkbox' ? target.checked : target.name === 'size' ? target.valueAsNumber : target.value;
      refresh();
      if (target.name === 'animation') play(preview, draft.animation);
    };
    previewColor = fraction => {
      draft.fraction = fraction;
      refresh();
    };
    panel.querySelector('button').onclick = () => {
      draft = { ...defaults, fraction: document.documentElement.style.getPropertyValue('--decimal') };
      refresh();
    };
    refresh();
  }
  function save() {
    if (!draft) return;
    prefs = { ...draft };
    try { localStorage.setItem(key, JSON.stringify(prefs)); } catch {}
    mount();
  }
  function mount() {
    display = document.getElementById('readout');
    if (!display) return;
    previous = display.textContent;
    apply(display, prefs);
  }
  function read(value) {
    if (!display || value === previous) return;
    if (value.length !== previous.length || !display.style.getPropertyValue('--digit-count'))
      display.style.setProperty('--digit-count', value.length);
    previous = value;
    const phase = document.getElementById('timerApp')?.dataset.phase;
    if (phase === 'idle' || phase === 'inspection') play(display, prefs.animation);
  }
  window.TimerLook = { settings, save, mount, read, previewColor: color => previewColor?.(color) };
})();
