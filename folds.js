// Shared disclosures for the navigation and timer. A closed tray cannot take focus.
function fold(key, label, items, style = '') {
  return `<div class="fold ${style}"><button type="button" aria-expanded="false" aria-controls="fold-${key}" data-fold="${key}">${label}${icon('down')}</button><div class="tray" id="fold-${key}" hidden>${items}</div></div>`;
}
function closeFolds(restore = false) {
  for (const b of document.querySelectorAll('[data-fold][aria-expanded=true]')) {
    b.setAttribute('aria-expanded', 'false');
    b.nextElementSibling.hidden = true;
    if (restore) b.focus({ preventScroll: true });
  }
}
document.addEventListener(
  'click',
  (e) => {
    const b = e.target.closest('[data-fold]');
    const opened = b?.getAttribute('aria-expanded') === 'true';
    closeFolds();
    if (b && !opened) {
      b.setAttribute('aria-expanded', 'true');
      const menu = b.nextElementSibling;
      menu.hidden = false;
      menu.style.removeProperty('--nudge');
      const box = menu.getBoundingClientRect();
      menu.style.setProperty(
        '--nudge',
        Math.min(0, innerWidth - box.right - 10) + Math.max(0, 10 - box.left) + 'px',
      );
      if (e.detail === 0) menu.querySelector('button')?.focus({ preventScroll: true });
    }
  },
  true,
);
document.addEventListener(
  'pointerdown',
  (e) => {
    if (!e.target.closest('.fold') && document.querySelector('[data-fold][aria-expanded=true]')) {
      e.foldDismissed = true;
      closeFolds();
    }
  },
  true,
);
document.addEventListener('focusin', (e) => {
  if (!e.target.closest('.fold:has([aria-expanded=true])')) closeFolds();
});
document.addEventListener(
  'keydown',
  (e) => {
    const trigger = document.querySelector('[data-fold][aria-expanded=true]');
    if (!trigger) return;
    if (e.key === 'Escape') {
      e.stopImmediatePropagation();
      e.preventDefault();
      closeFolds(true);
    }
    if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
      e.preventDefault();
      const items = [...trigger.nextElementSibling.querySelectorAll('button')].filter(item => item.offsetWidth);
      const idx = items.indexOf(document.activeElement);
      const next = e.key === 'ArrowDown' ? idx + 1 : idx < 0 ? items.length - 1 : idx - 1;
      items[(next + items.length) % items.length]?.focus();
    }
  },
  true,
);

// Open trays have offsets measured against the previous viewport.
matchMedia('(orientation: landscape)').addEventListener('change', () => closeFolds());
