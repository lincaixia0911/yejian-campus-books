/**
 * 发布页：表单校验 + 实时封面预览 + 写入 localStorage。
 * 发布成功后跳转到 book.html?id=... 的详情页，形成“发布 → 详情 → 申请交换”的入口。
 */

import { icon } from '../components/icons.js';
import { Modal } from '../components/Modal.js';
import { toast } from '../components/Toast.js';
import { COVER_THEMES, createUserCoverDataUrl } from '../components/Cover.js';
import { escapeHTML, parseTags } from '../utils.js';
import { addPublishedBook, createBookId, loadData } from '../store.js';

let form;
let categories = [];
let categorySelect;
let submitButton;
let formError;
let successModal;
let previewImage;
let previewTitle;
let previewAuthor;
let previewCategory;
let previewCondition;
let previewLocation;
let descriptionInput;
let descriptionCount;

const DEFAULT_TITLE = '你的下一本书';
const DEFAULT_AUTHOR = '页间同学';
const DEFAULT_THEME = 'persimmon';

function currentThemeId() {
  return form?.querySelector('input[name="coverTheme"]:checked')?.value || DEFAULT_THEME;
}

function currentCategory() {
  const slug = categorySelect?.value || '';
  return categories.find((item) => item.slug === slug) || null;
}

function renderThemeOptions() {
  const container = document.querySelector('#theme-options');
  if (!container) return;
  container.innerHTML = COVER_THEMES.map((theme, index) => `
    <label class="theme-option" style="--theme-bg:${theme.bg};--theme-ink:${theme.ink};--theme-accent:${theme.accent};--theme-soft:${theme.soft}">
      <input type="radio" name="coverTheme" value="${theme.id}" ${index === 0 ? 'checked' : ''}>
      <span class="theme-option__swatch">
        <i></i>
        <b>${escapeHTML(theme.label)}</b>
      </span>
    </label>
  `).join('');
}

function updatePreview() {
  if (!form) return;
  const title = form.querySelector('#book-title')?.value.trim() || DEFAULT_TITLE;
  const author = form.querySelector('#book-author')?.value.trim() || DEFAULT_AUTHOR;
  const category = currentCategory();
  const condition = form.querySelector('input[name="condition"]:checked')?.value || '九成新';
  const location = form.querySelector('#book-location')?.value || '图书馆北门';
  const themeId = currentThemeId();
  const themeIndex = Math.max(0, COVER_THEMES.findIndex((theme) => theme.id === themeId));
  const cover = createUserCoverDataUrl({
    title,
    author,
    themeId,
    pattern: themeIndex % 7,
    categorySlug: category?.slug || '',
  });

  if (previewImage) {
    previewImage.src = cover;
    previewImage.alt = `《${title}》的封面预览`;
  }
  if (previewTitle) previewTitle.textContent = title;
  if (previewAuthor) previewAuthor.textContent = `${author} 著`;
  if (previewCategory) previewCategory.textContent = category?.name || '待选择';
  if (previewCondition) previewCondition.textContent = condition;
  if (previewLocation) previewLocation.textContent = location;
  if (descriptionCount && descriptionInput) {
    descriptionCount.textContent = `${descriptionInput.value.length} / 300`;
  }
}

function setFieldError(name, message) {
  const errorEl = form.querySelector(`[data-error-for="${name}"]`);
  if (errorEl) {
    errorEl.textContent = message || '';
    errorEl.hidden = !message;
  }
  form.querySelectorAll(`[name="${name}"]`).forEach((field) => {
    if (message) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
  });
}

function clearFieldError(name) {
  if (!name) return;
  setFieldError(name, '');
}

function clearAllErrors() {
  ['title', 'author', 'category', 'publisher', 'year', 'condition', 'location', 'tags', 'description', 'note', 'theme', 'agree'].forEach((name) => {
    setFieldError(name, '');
  });
  if (formError) {
    formError.textContent = '';
    formError.hidden = true;
  }
}

function showFormError(message) {
  if (!formError) return;
  formError.textContent = message;
  formError.hidden = !message;
}

function validateForm() {
  const errors = [];
  const add = (name, message) => errors.push({ name, message });

  const title = form.querySelector('#book-title').value.trim();
  const author = form.querySelector('#book-author').value.trim();
  const publisher = form.querySelector('#book-publisher').value.trim();
  const yearValue = form.querySelector('#book-year').value.trim();
  const location = form.querySelector('#book-location').value;
  const rawTags = form.querySelector('#book-tags').value.trim();
  const description = form.querySelector('#book-description').value.trim();
  const note = form.querySelector('#book-note').value.trim();
  const category = currentCategory();
  const condition = form.querySelector('input[name="condition"]:checked')?.value;
  const themeId = currentThemeId();
  const agreed = form.querySelector('#book-agree').checked;

  if (title.length < 2 || title.length > 40) add('title', '书名需要 2-40 个字。');
  if (!author) add('author', '请填写作者。');
  if (!category) add('category', '请选择一个分类。');
  if (publisher.length > 30) add('publisher', '出版社名称不超过 30 个字。');
  if (yearValue) {
    const year = Number(yearValue);
    if (!Number.isInteger(year) || year < 1800 || year > new Date().getFullYear()) {
      add('year', `出版年份需要在 1800-${new Date().getFullYear()} 之间。`);
    }
  }
  if (!condition) add('condition', '请选择书况。');
  if (!location) add('location', '请选择方便见面的交换点。');
  const rawTagList = rawTags ? rawTags.split(/[,，、\s]+/).filter(Boolean) : [];
  if (rawTagList.length > 3) add('tags', '最多写 3 个标签，用逗号分隔。');
  if (description.length < 15 || description.length > 300) add('description', '简介需要 15-300 个字，让别人更了解这本书。');
  if (note.length > 120) add('note', '纸条最多 120 个字。');
  if (!themeId) add('theme', '请选择一张封面。');
  if (!agreed) add('agree', '请确认你愿意遵守交换公约。');

  return { errors, values: { title, author, publisher, yearValue, location, rawTags, description, note, category, condition, themeId } };
}

function resetForm() {
  if (!form) return;
  form.reset();
  categorySelect.value = '';
  const defaultCondition = form.querySelector('input[name="condition"][value="九成新"]');
  if (defaultCondition) defaultCondition.checked = true;
  const defaultTheme = form.querySelector(`input[name="coverTheme"][value="${DEFAULT_THEME}"]`);
  if (defaultTheme) defaultTheme.checked = true;
  categorySelect.disabled = false;
  clearAllErrors();
  updatePreview();
}

function showSuccess(book) {
  successModal.open({
    title: '已经放上书架',
    eyebrow: 'NEW BOOK ON THE SHELF',
    body: `
      <div class="success-book">
        <img class="success-book__cover" src="${escapeHTML(book.cover)}" alt="《${escapeHTML(book.title)}》封面" width="420" height="580">
        <div>
          <p class="success-book__kicker">谢谢你，让一本书继续旅行。</p>
          <h3>《${escapeHTML(book.title)}》</h3>
          <p>它现在出现在书库里，也可以被交换。你可以在“我的书房”里看到它的进度。</p>
          <p class="form-hint form-hint--quiet">本次发布只保存在当前浏览器，刷新后仍然有效。</p>
        </div>
      </div>
    `,
    actions: [
      {
        label: '继续发布',
        onClick() {
          resetForm();
        },
      },
      {
        label: '查看这本书',
        variant: 'primary',
        onClick() {
          window.location.href = `book.html?id=${encodeURIComponent(book.id)}`;
        },
      },
    ],
  });
}

function buildBook(values) {
  const themeIndex = Math.max(0, COVER_THEMES.findIndex((theme) => theme.id === values.themeId));
  const cover = createUserCoverDataUrl({
    title: values.title,
    author: values.author,
    themeId: values.themeId,
    pattern: themeIndex % 7,
    categorySlug: values.category.slug,
  });

  return {
    id: createBookId(),
    title: values.title,
    author: values.author,
    category: values.category.name,
    categorySlug: values.category.slug,
    condition: values.condition,
    owner: '林同学',
    ownerNote: '数据1班 · 2025级',
    location: values.location,
    publisher: values.publisher || '个人藏书',
    year: values.yearValue ? Number(values.yearValue) : null,
    pages: null,
    heat: 0,
    rating: 5,
    tags: parseTags(values.rawTags),
    summary: values.description,
    note: values.note || '书主没有留下额外说明，欢迎线下聊一聊这本书。',
    coverTheme: values.themeId,
    coverPattern: themeIndex % 7,
    cover,
    featured: false,
    available: true,
    dateAdded: new Date().toISOString().slice(0, 10),
    isUserCreated: true,
    source: 'user',
  };
}

async function handleSubmit(event) {
  event.preventDefault();
  if (!categories.length) {
    showFormError('分类还没有加载完成，请稍等片刻再发布。');
    return;
  }

  clearAllErrors();
  const result = validateForm();
  if (result.errors.length) {
    result.errors.forEach(({ name, message }) => setFieldError(name, message));
    showFormError(`还有 ${result.errors.length} 处需要补充，已为你标出。`);
    const first = form.querySelector(`[name="${result.errors[0].name}"]`);
    first?.focus({ preventScroll: false });
    first?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }

  submitButton.disabled = true;
  submitButton.classList.add('is-loading');
  const originalHTML = submitButton.innerHTML;
  submitButton.innerHTML = '正在上架…';

  try {
    const book = buildBook(result.values);
    addPublishedBook(book);
    showSuccess(book);
    toast.success('新书已放上书架。', { duration: 2200 });
  } catch (error) {
    console.error('[yejian] 发布失败', error);
    showFormError(error?.message || '发布没有成功，请稍后再试。');
    toast.error(error?.message || '发布没有成功，请稍后再试。');
  } finally {
    submitButton.disabled = false;
    submitButton.classList.remove('is-loading');
    submitButton.innerHTML = originalHTML;
  }
}

export async function init() {
  form = document.querySelector('#publish-form');
  categorySelect = document.querySelector('#book-category');
  submitButton = document.querySelector('#publish-submit');
  formError = document.querySelector('#publish-form-error');
  descriptionInput = document.querySelector('#book-description');
  descriptionCount = document.querySelector('#description-count');
  previewImage = document.querySelector('#preview-cover');
  previewTitle = document.querySelector('#preview-title');
  previewAuthor = document.querySelector('#preview-author');
  previewCategory = document.querySelector('#preview-category');
  previewCondition = document.querySelector('#preview-condition');
  previewLocation = document.querySelector('#preview-location');
  successModal = new Modal();

  const yearInput = form?.querySelector('#book-year');
  if (yearInput) {
    yearInput.max = String(new Date().getFullYear());
    yearInput.placeholder = `例如 ${new Date().getFullYear() - 3}`;
  }

  renderThemeOptions();
  updatePreview();

  form?.addEventListener('input', (event) => {
    clearFieldError(event.target.name);
    if (formError && !formError.hidden) showFormError('');
    updatePreview();
  });
  form?.addEventListener('change', (event) => {
    clearFieldError(event.target.name);
    if (formError && !formError.hidden) showFormError('');
    updatePreview();
  });
  form?.addEventListener('submit', handleSubmit);

  if (!form || !categorySelect) return;
  submitButton.disabled = true;
  categorySelect.disabled = true;

  try {
    const data = await loadData();
    categories = data.categories;
    categorySelect.innerHTML = `
      <option value="" disabled selected>选择分类</option>
      ${categories.map((category) => `<option value="${escapeHTML(category.slug)}">${escapeHTML(category.name)}</option>`).join('')}
    `;
    categorySelect.disabled = false;
    submitButton.disabled = false;
    updatePreview();
  } catch (error) {
    console.error('[yejian] 发布页分类加载失败', error);
    submitButton.disabled = true;
    categorySelect.disabled = true;
    showFormError(error?.message || '分类没有加载出来，请刷新后再试。');
    toast.error(error?.message || '分类没有加载出来，请刷新后再试。');
  }
}
