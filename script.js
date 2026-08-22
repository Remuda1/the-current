const dateNode = document.querySelector('#current-date');
const yearNode = document.querySelector('#year');
const today = new Date();
dateNode.textContent = new Intl.DateTimeFormat('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }).format(today);
yearNode.textContent = today.getFullYear();

const menuButton = document.querySelector('#menu-button');
const navigation = document.querySelector('#primary-nav');
menuButton.addEventListener('click', () => {
  const open = navigation.classList.toggle('open');
  menuButton.setAttribute('aria-expanded', String(open));
});

const searchButton = document.querySelector('#search-button');
const searchPanel = document.querySelector('#search-panel');
const searchInput = document.querySelector('#search-input');
searchButton.addEventListener('click', () => {
  const willOpen = searchPanel.hidden;
  searchPanel.hidden = !willOpen;
  searchButton.setAttribute('aria-expanded', String(willOpen));
  if (willOpen) searchInput.focus();
});

const oldLead = document.querySelector('.lead-section');
const oldLatest = document.querySelector('.latest-section');
const managedSection = document.createElement('section');
managedSection.className = 'managed-section';
managedSection.id = 'top';
const editorLinks = location.hostname.endsWith('github.io') ? '' : '<a href="builder.html">＋ Create article</a><a href="management.html">Manage stories</a>';
managedSection.innerHTML = `<div class="wrap">
  <header class="section-heading managed-heading">
    <div><p class="eyebrow">Top stories</p><h1>News that moves with the world.</h1></div>
    <div class="managed-intro"><p>Independent reporting, sharp analysis and ideas for a changing planet.</p>${editorLinks}</div>
  </header>
  <div class="filter-status managed-status" id="filter-status" aria-live="polite"></div>
  <div id="managed-feed" class="managed-feed"></div>
  <nav id="pagination" class="pagination" aria-label="Article pages"></nav>
</div>`;
oldLead.replaceWith(managedSection);
oldLatest.remove();

const feed = document.querySelector('#managed-feed');
const pagination = document.querySelector('#pagination');
const filterStatus = document.querySelector('#filter-status');
const filterLinks = [...document.querySelectorAll('[data-filter]')];
const PER_PAGE = 25;
let currentPage = Math.max(1, Number(new URLSearchParams(location.search).get('page')) || 1);
let activeFilter = 'all';
let searchQuery = '';

function gradientFor(index) {
  const gradients = [
    'linear-gradient(145deg,#a9c9c2,#2f6571 55%,#082b4f)',
    'linear-gradient(145deg,#d1a55c,#944d48 55%,#3c2c4f)',
    'linear-gradient(145deg,#8abed0,#245a76 55%,#082039)',
    'linear-gradient(145deg,#cdbb8b,#66806e 55%,#294d55)',
    'linear-gradient(145deg,#c98b9d,#75538e 55%,#27314f)',
    'linear-gradient(145deg,#d6b56d,#4d8973 55%,#12464c)'
  ];
  return gradients[index % gradients.length];
}

function articleCard(article, index, featured = false) {
  const image = Newsroom.firstImage(article.body);
  const categories = article.categories.join(' · ');
  const href = `article.html?id=${encodeURIComponent(article.id)}`;
  const safeImage = image.replace(/'/g, '%27');
  const mediaStyle = image ? `background-image:url('${safeImage}')` : `background:${gradientFor(index)}`;
  return `<article class="managed-card${featured ? ' managed-featured' : ''}">
    <a class="managed-card-image" href="${href}" style="${mediaStyle}"><span>${Newsroom.escapeHtml(article.type)}</span></a>
    <div class="managed-card-copy">
      <p class="tag">${Newsroom.escapeHtml(categories)}</p>
      <h${featured ? '2' : '3'}><a href="${href}">${Newsroom.escapeHtml(article.title)}</a></h${featured ? '2' : '3'}>
      ${article.dek ? `<p>${Newsroom.escapeHtml(article.dek)}</p>` : ''}
      <div class="managed-meta"><span>By ${Newsroom.escapeHtml(article.author || 'The Current staff')}</span><time>${Newsroom.formatDate(article.liveAt || article.publishedAt, true)}</time></div>
    </div>
  </article>`;
}

function visibleArticles() {
  const needle = searchQuery.toLowerCase();
  return Newsroom.liveArticles().filter((article) => {
    const categoryMatch = activeFilter === 'all' || article.categories.some((category) => category.toLowerCase() === activeFilter);
    const searchMatch = !needle || `${article.title} ${article.dek} ${article.author} ${article.categories.join(' ')} ${Newsroom.stripHtml(article.body)}`.toLowerCase().includes(needle);
    return categoryMatch && searchMatch;
  });
}

function renderHomepage() {
  const articles = visibleArticles();
  const pageCount = Math.max(1, Math.ceil(articles.length / PER_PAGE));
  currentPage = Math.min(currentPage, pageCount);
  const start = (currentPage - 1) * PER_PAGE;
  const pageArticles = articles.slice(start, start + PER_PAGE);
  filterStatus.textContent = searchQuery
    ? `${articles.length} result${articles.length === 1 ? '' : 's'} for “${searchQuery}”`
    : `${articles.length} live stor${articles.length === 1 ? 'y' : 'ies'} · Page ${currentPage} of ${pageCount}`;
  if (!pageArticles.length) feed.innerHTML = '<div class="no-stories"><h2>No stories found</h2><p>Try another section or search phrase.</p></div>';
  else feed.innerHTML = pageArticles.map((article, index) => articleCard(article, start + index, currentPage === 1 && index === 0)).join('');
  pagination.innerHTML = pageCount <= 1 ? '' : [
    `<button type="button" data-page="${currentPage - 1}" ${currentPage === 1 ? 'disabled' : ''}>← Previous</button>`,
    ...Array.from({ length: pageCount }, (_, index) => `<button type="button" data-page="${index + 1}" class="${currentPage === index + 1 ? 'active' : ''}" aria-label="Page ${index + 1}" ${currentPage === index + 1 ? 'aria-current="page"' : ''}>${index + 1}</button>`),
    `<button type="button" data-page="${currentPage + 1}" ${currentPage === pageCount ? 'disabled' : ''}>Next →</button>`
  ].join('');
}

pagination.addEventListener('click', (event) => {
  const button = event.target.closest('[data-page]');
  if (!button || button.disabled) return;
  currentPage = Number(button.dataset.page);
  const url = new URL(location.href);
  if (currentPage === 1) url.searchParams.delete('page'); else url.searchParams.set('page', currentPage);
  history.replaceState({}, '', url);
  renderHomepage();
  managedSection.scrollIntoView({ behavior: 'smooth' });
});

filterLinks.forEach((link) => link.addEventListener('click', (event) => {
  event.preventDefault();
  filterLinks.forEach((item) => item.classList.remove('active'));
  link.classList.add('active');
  activeFilter = link.dataset.filter;
  currentPage = 1;
  renderHomepage();
  navigation.classList.remove('open');
  menuButton.setAttribute('aria-expanded', 'false');
  managedSection.scrollIntoView({ behavior: 'smooth' });
}));

document.querySelector('#search-form').addEventListener('submit', (event) => {
  event.preventDefault();
  searchQuery = searchInput.value.trim();
  activeFilter = 'all';
  currentPage = 1;
  filterLinks.forEach((item) => item.classList.toggle('active', item.dataset.filter === 'all'));
  renderHomepage();
  managedSection.scrollIntoView({ behavior: 'smooth' });
});

const themeButton = document.querySelector('#theme-toggle');
themeButton.addEventListener('click', () => {
  const dark = document.body.classList.toggle('dark');
  themeButton.textContent = dark ? 'Light' : 'Dark';
  themeButton.setAttribute('aria-label', `Switch to ${dark ? 'light' : 'dark'} theme`);
  themeButton.setAttribute('aria-pressed', String(dark));
});

window.addEventListener('storage', renderHomepage);
window.addEventListener('newsroom:change', renderHomepage);
renderHomepage();
setInterval(renderHomepage, 60000);
