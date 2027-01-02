const idleKeys = [
  ['F', 'Toggle fullscreen', 'expand'],
  ['←', 'Previous scramble', 'previous', 'ArrowLeft'],
  ['→', 'Next scramble', 'skip', 'ArrowRight'],
  ['P', 'Preview scramble', 'view'],
  ['Y', 'Copy scramble', 'copy'],
  ['U', 'Enter a custom scramble', 'custom'],
  ['I', 'Toggle inspection', 'inspect'],
  ['S', 'Manage sessions', 'sessions'],
  ['E', 'Enter a time manually', 'manual'],
  ['L', 'View last solve', 'edit'],
  ['2', 'Toggle +2 on last solve', 'plus'],
  ['D', 'Toggle DNF on last solve', 'dnf'],
];
const timerKeys = new Map(idleKeys.map(([label, , action, key = label]) => [key.toLowerCase(), action]));

function shortcutHTML() {
  const group = (title, rows) => `<h3>${title}</h3>${rows.map(([key, text]) =>
    `<div><span>${text}</span><kbd>${key}</kbd></div>`).join('')}`;
  return `<details class="shortcut-guide"><summary>Shortcut keys</summary>
    ${group('Timing', [
      ['Space', 'Hold and release to start'],
      ['Space', 'Stop or record a split'],
      ["A G H J K ; '", 'Any one stops or splits'],
      ['C V B N M , .', 'Any one stops or splits'],
      ['Alt / AltGr', 'Stop or record a split'],
      ['Backspace', 'Stop and save as DNF'],
      ['Esc', 'Cancel attempt or exit fullscreen'],
    ])}
    ${group('Timer controls', idleKeys)}
    <p>F also works during a solve. Other controls here work between solves when the corresponding button is enabled.</p>
    ${group('Timer and history', [['T', 'Toggle today’s solves'], ['Ctrl/⌘ + Z', 'Delete latest solve']])}
    ${group('Learning', [['/', 'Search the library'], ['Space', 'Run trainer timer or advance']])}
  </details>`;
}
