const form = document.querySelector('#article-form');
const titleInput = document.querySelector('#title');
const dekInput = document.querySelector('#dek');
const authorInput = document.querySelector('#author');
const typeInput = document.querySelector('#type');
const liveInput = document.querySelector('#live-at');
const offlineInput = document.querySelector('#offline-at');
const editor = document.querySelector('#body-editor');
const imageInput = document.querySelector('#image-input');
const categoryOptions = document.querySelector('#category-options');
const categoryWarning = document.querySelector('#category-warning');
const scheduleWarning = document.querySelector('#schedule-warning');
const params = new URLSearchParams(location.search);
const editingId = params.get('id');
let savedRange = null;

Newsroom.TYPES.forEach((type) => typeInput.add(new Option(type, type)));
Newsroom.CATEGORIES.forEach((category) => {
  const label = document.createElement('label');
  label.className = 'category-choice';
  label.innerHTML = `<input type="checkbox" value="${Newsroom.escapeHtml(category)}"><span>${Newsroom.escapeHtml(category)}</span>`;
  categoryOptions.append(label);
});

function selectedCategories() {
  return [...categoryOptions.querySelectorAll('input:checked')].map((input) => input.value);
}

categoryOptions.addEventListener('change', (event) => {
  const selected = selectedCategories();
  if (selected.length > 5) {
    event.target.checked = false;
    categoryWarning.textContent = 'You can choose a maximum of five categories.';
  } else categoryWarning.textContent = `${selected.length} of 5 selected`;
});

titleInput.addEventListener('input', () => {
  document.querySelector('#title-count').textContent = titleInput.value.length;
});

document.querySelectorAll('[data-command]').forEach((button) => button.addEventListener('click', () => {
  editor.focus();
  document.execCommand(button.dataset.command, false, button.dataset.value || null);
}));

document.querySelector('#link-button').addEventListener('click', () => {
  const url = prompt('Paste the link address:');
  if (url) {
    editor.focus();
    document.execCommand('createLink', false, url);
  }
});

function rememberSelection() {
  const selection = window.getSelection();
  if (selection.rangeCount && editor.contains(selection.anchorNode)) savedRange = selection.getRangeAt(0).cloneRange();
}
editor.addEventListener('keyup', rememberSelection);
editor.addEventListener('mouseup', rememberSelection);

document.querySelector('#image-button').addEventListener('click', () => {
  rememberSelection();
  imageInput.click();
});

function resizeImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const image = new Image();
      image.onerror = reject;
      image.onload = () => {
        const maxWidth = 1400;
        const scale = Math.min(1, maxWidth / image.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);
        canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', .82));
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

imageInput.addEventListener('change', async () => {
  const file = imageInput.files[0];
  if (!file) return;
  document.querySelector('#save-state').textContent = 'Preparing image…';
  try {
    const source = await resizeImage(file);
    editor.focus();
    const selection = window.getSelection();
    if (savedRange) {
      selection.removeAllRanges();
      selection.addRange(savedRange);
    }
    document.execCommand('insertHTML', false, `<figure><img src="${source}" alt=""><figcaption>Click to add a caption</figcaption></figure><p><br></p>`);
    document.querySelector('#save-state').textContent = 'Image embedded';
  } catch (error) {
    document.querySelector('#save-state').textContent = 'Could not add image';
  }
  imageInput.value = '';
});

function sanitizeBody(html) {
  const template = document.createElement('template');
  template.innerHTML = html;
  const allowed = new Set(['P', 'BR', 'H2', 'H3', 'STRONG', 'B', 'EM', 'I', 'BLOCKQUOTE', 'A', 'FIGURE', 'IMG', 'FIGCAPTION', 'UL', 'OL', 'LI']);
  [...template.content.querySelectorAll('*')].forEach((node) => {
    if (!allowed.has(node.tagName)) node.replaceWith(...node.childNodes);
    else [...node.attributes].forEach((attribute) => {
      const okay = (node.tagName === 'A' && attribute.name === 'href') || (node.tagName === 'IMG' && ['src', 'alt'].includes(attribute.name));
      if (!okay) node.removeAttribute(attribute.name);
    });
  });
  return template.innerHTML;
}

function validateSchedule() {
  scheduleWarning.textContent = '';
  if (liveInput.value && offlineInput.value && new Date(offlineInput.value) <= new Date(liveInput.value)) {
    scheduleWarning.textContent = 'The offline time must be later than the go-live time.';
    return false;
  }
  return true;
}

function collectArticle(status) {
  const now = new Date().toISOString();
  const existing = editingId ? Newsroom.getArticle(editingId) : null;
  const liveAt = status === 'published' ? (liveInput.value ? new Date(liveInput.value).toISOString() : now) : (liveInput.value ? new Date(liveInput.value).toISOString() : '');
  return {
    id: existing?.id || Newsroom.makeId(),
    title: titleInput.value.trim(),
    dek: dekInput.value.trim(),
    author: authorInput.value.trim(),
    type: typeInput.value,
    categories: selectedCategories(),
    body: sanitizeBody(editor.innerHTML),
    status,
    liveAt,
    offlineAt: offlineInput.value ? new Date(offlineInput.value).toISOString() : '',
    createdAt: existing?.createdAt || now,
    updatedAt: now,
    publishedAt: status === 'published' ? (existing?.publishedAt || now) : (existing?.publishedAt || '')
  };
}

function save(status) {
  if (!form.reportValidity() || !validateSchedule()) return;
  if (!editor.textContent.trim() && !editor.querySelector('img')) {
    editor.focus();
    document.querySelector('#save-state').textContent = 'Add article text first';
    return;
  }
  if (!selectedCategories().length) {
    categoryWarning.textContent = 'Choose at least one category.';
    categoryOptions.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }
  try {
    const article = Newsroom.upsertArticle(collectArticle(status));
    const state = Newsroom.statusOf(article);
    location.href = `management.html?saved=${encodeURIComponent(state)}&id=${encodeURIComponent(article.id)}`;
  } catch (error) {
    document.querySelector('#save-state').textContent = 'Storage is full. Try a smaller image.';
  }
}

form.addEventListener('submit', (event) => { event.preventDefault(); save('published'); });
document.querySelector('#save-draft').addEventListener('click', () => save('draft'));

if (editingId) {
  const article = Newsroom.getArticle(editingId);
  if (article) {
    document.querySelector('#page-title').textContent = 'Edit article';
    document.querySelector('#save-state').textContent = Newsroom.statusOf(article);
    titleInput.value = article.title;
    dekInput.value = article.dek || '';
    authorInput.value = article.author || '';
    typeInput.value = article.type || 'News';
    liveInput.value = Newsroom.toLocalInput(article.liveAt);
    offlineInput.value = Newsroom.toLocalInput(article.offlineAt);
    editor.innerHTML = article.body || '';
    article.categories.forEach((category) => {
      const input = [...categoryOptions.querySelectorAll('input')].find((item) => item.value === category);
      if (input) input.checked = true;
    });
    titleInput.dispatchEvent(new Event('input'));
    categoryWarning.textContent = `${selectedCategories().length} of 5 selected`;
  }
}
