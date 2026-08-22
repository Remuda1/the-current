const grid = document.querySelector('#calendar-grid');
const monthLabel = document.querySelector('#calendar-month');
const rows = document.querySelector('#article-rows');
const searchInput = document.querySelector('#table-search');
const statusFilter = document.querySelector('#status-filter');
const clearDate = document.querySelector('#clear-date');
let calendarDate = new Date();
calendarDate.setDate(1);
let selectedDay = '';

const query = new URLSearchParams(location.search);
if (query.get('saved')) document.querySelector('#management-message').textContent = `Article saved — status: ${query.get('saved')}.`;

function dayKey(value) {
  const date = new Date(value);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function renderStats() {
  const articles = Newsroom.getArticles();
  const counts = ['Live', 'Scheduled', 'Draft', 'Offline'].map((status) => [status, articles.filter((article) => Newsroom.statusOf(article) === status).length]);
  document.querySelector('#stats-grid').innerHTML = counts.map(([label, value]) => `<article><span>${value}</span><p>${label}</p></article>`).join('');
}

function renderCalendar() {
  monthLabel.textContent = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(calendarDate);
  grid.innerHTML = '';
  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth();
  const firstWeekday = new Date(year, month, 1).getDay();
  const days = new Date(year, month + 1, 0).getDate();
  const previousDays = new Date(year, month, 0).getDate();
  const articlesByDay = {};
  Newsroom.getArticles().filter((article) => article.liveAt).forEach((article) => {
    const key = dayKey(article.liveAt);
    (articlesByDay[key] ||= []).push(article);
  });
  for (let cell = 0; cell < 42; cell += 1) {
    let date;
    let muted = false;
    if (cell < firstWeekday) { date = new Date(year, month - 1, previousDays - firstWeekday + cell + 1); muted = true; }
    else if (cell >= firstWeekday + days) { date = new Date(year, month + 1, cell - firstWeekday - days + 1); muted = true; }
    else date = new Date(year, month, cell - firstWeekday + 1);
    const key = dayKey(date);
    const articles = articlesByDay[key] || [];
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `calendar-day${muted ? ' muted' : ''}${key === selectedDay ? ' selected' : ''}${key === dayKey(new Date()) ? ' today' : ''}`;
    button.innerHTML = `<span>${date.getDate()}</span>${articles.length ? `<b>${articles.length}</b><small>${Newsroom.escapeHtml(articles[0].title)}</small>` : ''}`;
    button.setAttribute('aria-label', `${Newsroom.formatDate(date)}${articles.length ? `, ${articles.length} article${articles.length === 1 ? '' : 's'}` : ''}`);
    button.addEventListener('click', () => { selectedDay = key; clearDate.hidden = false; renderCalendar(); renderTable(); });
    grid.append(button);
  }
}

function renderTable() {
  const needle = searchInput.value.trim().toLowerCase();
  const wantedStatus = statusFilter.value;
  const articles = Newsroom.getArticles()
    .filter((article) => !needle || `${article.title} ${article.author} ${article.categories.join(' ')}`.toLowerCase().includes(needle))
    .filter((article) => wantedStatus === 'all' || Newsroom.statusOf(article) === wantedStatus)
    .filter((article) => !selectedDay || (article.liveAt && dayKey(article.liveAt) === selectedDay))
    .sort((a, b) => new Date(b.liveAt || b.updatedAt) - new Date(a.liveAt || a.updatedAt));
  rows.innerHTML = articles.map((article) => {
    const status = Newsroom.statusOf(article);
    return `<tr>
      <td><strong>${Newsroom.escapeHtml(article.title)}</strong><small>${Newsroom.escapeHtml(article.author || 'No author')}</small></td>
      <td>${Newsroom.escapeHtml(article.type)}</td>
      <td><div class="table-tags">${article.categories.slice(0, 5).map((category) => `<span>${Newsroom.escapeHtml(category)}</span>`).join('')}</div></td>
      <td>${Newsroom.formatDate(article.liveAt, true)}</td>
      <td>${Newsroom.formatDate(article.offlineAt, true)}</td>
      <td><span class="status-pill status-${status.toLowerCase()}">${status}</span></td>
      <td><div class="row-actions"><a href="builder.html?id=${encodeURIComponent(article.id)}">Edit</a><a href="article.html?id=${encodeURIComponent(article.id)}">View</a><button type="button" data-delete="${Newsroom.escapeHtml(article.id)}">Delete</button></div></td>
    </tr>`;
  }).join('');
  document.querySelector('#table-empty').hidden = articles.length > 0;
}

rows.addEventListener('click', (event) => {
  const button = event.target.closest('[data-delete]');
  if (!button) return;
  const article = Newsroom.getArticle(button.dataset.delete);
  if (article && confirm(`Delete “${article.title}”? This cannot be undone.`)) {
    Newsroom.deleteArticle(article.id);
    renderAll();
  }
});

searchInput.addEventListener('input', renderTable);
statusFilter.addEventListener('change', renderTable);
clearDate.addEventListener('click', () => { selectedDay = ''; clearDate.hidden = true; renderCalendar(); renderTable(); });
document.querySelector('#prev-month').addEventListener('click', () => { calendarDate.setMonth(calendarDate.getMonth() - 1); renderCalendar(); });
document.querySelector('#next-month').addEventListener('click', () => { calendarDate.setMonth(calendarDate.getMonth() + 1); renderCalendar(); });
document.querySelector('#today-month').addEventListener('click', () => { calendarDate = new Date(); calendarDate.setDate(1); renderCalendar(); });

function renderAll() { renderStats(); renderCalendar(); renderTable(); }
renderAll();
setInterval(renderAll, 60000);
