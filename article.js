const id = new URLSearchParams(location.search).get('id');
const article = id ? Newsroom.getArticle(id) : null;
const page = document.querySelector('#article-page');
if (location.hostname.endsWith('github.io')) document.querySelector('.article-manage')?.remove();

if (!article) {
  page.innerHTML = '<section class="article-missing"><p class="eyebrow">Not found</p><h1>This article is unavailable.</h1><a href="index.html">Return to the front page</a></section>';
} else {
  document.title = `${article.title} — The Current`;
  page.innerHTML = `<article>
    <header class="article-hero">
      <div class="article-category-line">${article.categories.map((category) => `<span>${Newsroom.escapeHtml(category)}</span>`).join('')}<b>${Newsroom.escapeHtml(article.type)}</b></div>
      <h1>${Newsroom.escapeHtml(article.title)}</h1>
      ${article.dek ? `<p class="article-dek">${Newsroom.escapeHtml(article.dek)}</p>` : ''}
      <div class="article-byline"><strong>By ${Newsroom.escapeHtml(article.author || 'The Current staff')}</strong><time>${Newsroom.formatDate(article.liveAt || article.createdAt, true)}</time></div>
    </header>
    <div class="article-body">${article.body}</div>
  </article>`;
}
