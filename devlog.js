// Newest updates first. Dates are local calendar dates.
const devLogEntries = [];

function devLogHTML() {
  return `<details class="dev-log">
    <summary>Dev log</summary>
    ${devLogEntries.map(({date, title, changes}) => `
      <article>
        <time datetime="${date}">${new Date(date + 'T00:00:00').toLocaleDateString('en', {dateStyle: 'medium'})}</time>
        <h3>${title}</h3>
        <ul>${changes.map(change => `<li>${change}</li>`).join('') || '<p>No updates yet.</p>'}</ul>
      </article>`).join('') || '<p>No updates yet.</p>'}
  </details>`;
}
