(function () {
  'use strict';

  const STORAGE_KEY = 'the-current-articles-v1';
  const CATEGORIES = ['World', 'Politics', 'Climate', 'Culture', 'Science', 'Sport', 'Opinion', 'Local', 'Business', 'Technology', 'Health'];
  const TYPES = ['News', 'Opinion', 'Letter to the editor', 'Analysis', 'Review', 'Explainer', 'Photo essay', 'Editorial'];
  let serverSyncStarted = false;
  const SAMPLE_TITLES = [
    'A new blueprint for the cities of tomorrow',
    'Coalition talks enter decisive weekend after late breakthrough',
    'The deep ocean is revealing its secrets, one signal at a time',
    'Progress begins when we stop mistaking speed for direction',
    'Regional summit opens with trade and security high on the agenda',
    'The small galleries changing how a generation sees art',
    'The final lap: a season defined by risk, resilience and one last race',
    'What the new housing bill could mean for renters',
    'Researchers turn to ancient seeds to protect future harvests',
    'Five remarkable novels to carry into the long weekend',
    'Night buses return as the city redraws its transit map',
    'The quiet library at the heart of a neighborhood revival',
    'New telescope offers the clearest view yet of a distant world',
    'Why the next decade of energy will be built close to home',
    'Markets steady as investors weigh a week of mixed signals',
    'Inside the community kitchen serving more than meals',
    'A composer finds a new language in the sounds of the street',
    'Schools rethink the timetable for a changing generation',
    'The overlooked wetland making a remarkable comeback',
    'Can a new generation of batteries transform the grid?',
    'After the storm, volunteers begin the long work of recovery',
    'The independent bookshops refusing to disappear',
    'Local club completes an improbable journey to the final',
    'Health workers call for a renewed focus on prevention',
    'A letter from the coast: what we choose to preserve',
    'The week in pictures: small moments, wide horizons',
    'New public spaces put play at the center of city life',
    'The case for optimism is stronger than the headlines suggest'
  ];
  const SAMPLE_CATEGORIES = ['Climate', 'Politics', 'Science', 'Opinion', 'World', 'Culture', 'Sport', 'Politics', 'Science', 'Culture', 'Local', 'Culture', 'Science', 'Climate', 'Business', 'Local', 'Culture', 'Politics', 'Climate', 'Technology', 'Local', 'Culture', 'Sport', 'Health', 'Climate', 'Culture', 'Local', 'Opinion'];

  function seedArticles() {
    const now = Date.now();
    return SAMPLE_TITLES.map((title, index) => {
      const category = SAMPLE_CATEGORIES[index];
      const type = category === 'Opinion' ? 'Opinion' : index === 24 ? 'Letter to the editor' : index === 25 ? 'Photo essay' : index % 7 === 0 ? 'Explainer' : 'News';
      const publishedAt = new Date(now - index * 60 * 60 * 1000).toISOString();
      return {
        id: `sample-${index + 1}`,
        title,
        dek: 'Placeholder reporting and thoughtful context from The Current newsroom. Open the story to read the full article.',
        author: ['Amara Mensah', 'Rafael Ortiz', 'Noor Patel', 'Isaac Cole', 'Eva Marin'][index % 5],
        type,
        categories: category === 'Opinion' ? ['Opinion'] : [category],
        body: `<p>This is placeholder article text for <strong>${escapeHtml(title)}</strong>. Use the article builder to replace it with your own reporting, analysis and images.</p><p>The editor supports headings, quotations, links and images placed directly between paragraphs. Everything is saved locally in this browser.</p><h2>A closer look</h2><p>Lorem ipsum dolor sit amet, consectetur adipiscing elit. Integer vitae justo sed mauris posuere volutpat. Curabitur non interdum justo. Donec euismod, sapien at consequat tristique, arcu purus consequat arcu, a feugiat metus sapien vitae augue.</p>`,
        status: 'published',
        liveAt: publishedAt,
        offlineAt: '',
        createdAt: publishedAt,
        updatedAt: publishedAt,
        publishedAt
      };
    });
  }

  function getArticles() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const articles = JSON.parse(saved);
        syncToLocalFile(articles);
        return articles;
      }
      if (Array.isArray(window.__CURRENT_ARTICLES__)) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(window.__CURRENT_ARTICLES__));
        return window.__CURRENT_ARTICLES__;
      }
      const seeded = seedArticles();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      syncToLocalFile(seeded);
      return seeded;
    } catch (error) {
      console.warn('Could not read newsroom storage.', error);
      return seedArticles();
    }
  }

  function saveArticles(articles) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(articles));
    window.__CURRENT_ARTICLES__ = articles;
    syncToLocalFile(articles, true);
    window.dispatchEvent(new CustomEvent('newsroom:change'));
  }

  function syncToLocalFile(articles, force = false) {
    if ((!force && serverSyncStarted) || location.hostname.endsWith('github.io')) return;
    serverSyncStarted = true;
    fetch('/api/articles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(articles)
    }).catch(() => {});
  }

  function upsertArticle(article) {
    const articles = getArticles();
    const index = articles.findIndex((item) => item.id === article.id);
    if (index >= 0) articles[index] = article;
    else articles.unshift(article);
    saveArticles(articles);
    return article;
  }

  function deleteArticle(id) {
    saveArticles(getArticles().filter((article) => article.id !== id));
  }

  function getArticle(id) {
    return getArticles().find((article) => article.id === id);
  }

  function statusOf(article, now = Date.now()) {
    if (article.status === 'draft') return 'Draft';
    const live = article.liveAt ? new Date(article.liveAt).getTime() : new Date(article.publishedAt || article.createdAt).getTime();
    const offline = article.offlineAt ? new Date(article.offlineAt).getTime() : Infinity;
    if (live > now) return 'Scheduled';
    if (offline <= now) return 'Offline';
    return 'Live';
  }

  function liveArticles() {
    return getArticles()
      .filter((article) => statusOf(article) === 'Live')
      .sort((a, b) => new Date(b.liveAt || b.publishedAt) - new Date(a.liveAt || a.publishedAt));
  }

  function escapeHtml(value = '') {
    return String(value).replace(/[&<>'"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[char]);
  }

  function stripHtml(html = '') {
    const node = document.createElement('div');
    node.innerHTML = html;
    return node.textContent || '';
  }

  function firstImage(html = '') {
    const match = html.match(/<img[^>]+src=["']([^"']+)["']/i);
    return match ? match[1] : '';
  }

  function formatDate(value, withTime = false) {
    if (!value) return '—';
    const options = { month: 'short', day: 'numeric', year: 'numeric' };
    if (withTime) Object.assign(options, { hour: 'numeric', minute: '2-digit' });
    return new Intl.DateTimeFormat('en-US', options).format(new Date(value));
  }

  function toLocalInput(value) {
    if (!value) return '';
    const date = new Date(value);
    const offset = date.getTimezoneOffset() * 60000;
    return new Date(date.getTime() - offset).toISOString().slice(0, 16);
  }

  function makeId() {
    return window.crypto?.randomUUID?.() || `article-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  window.Newsroom = { CATEGORIES, TYPES, getArticles, saveArticles, upsertArticle, deleteArticle, getArticle, statusOf, liveArticles, escapeHtml, stripHtml, firstImage, formatDate, toLocalInput, makeId };
})();
