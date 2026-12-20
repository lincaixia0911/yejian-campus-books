/**
 * 书库页：搜索、分类、书况、只看可换与排序。
 * 所有结果都由 data/books.json 动态渲染，并同步到地址栏，刷新后筛选条件仍然保留。
 */

import { icon } from '../components/icons.js';
import { renderBookCard, renderBookSkeletons } from '../components/BookCard.js';
import { renderEmpty } from '../components/EmptyState.js';
import { createPagination } from '../components/Pagination.js';
import { toast } from '../components/Toast.js';
import { debounce, escapeHTML, revealIn } from '../utils.js';
import { getAllBooks, loadData } from '../store.js';

const PAGE_SIZE = 6;
const SORT_OPTIONS = ['newest', 'heat', 'title', 'year'];

const state = {
  q: '',
  category: '',
  condition: '',
  available: false,
  sort: 'newest',
  page: 1,
};

let allBooks = [];
let categories = [];
let filterForm;
let searchInput;
let sortSelect;
let bookGrid;
let resultSummary;
let paginationRoot;
let activeFiltersEl;
let filtersToggle;

function normalize(value) {
  return String(value || '').trim().toLowerCase();
}

function readUrlState() {
  const params = new URLSearchParams(window.location.search);
  state.q = params.get('q')?.trim() || '';
  state.category = params.get('category')?.trim() || '';
  state.condition = params.get('condition')?.trim() || '';
  state.available = params.get('available') === '1';
  const sort = params.get('sort');
  state.sort = SORT_OPTIONS.includes(sort) ? sort : 'newest';
  const page = Number(params.get('page'));
  state.page = Number.isInteger(page) && page > 0 ? page : 1;
}

function syncUrl() {
  const params = new URLSearchParams();
  if (state.q) params.set('q', state.q);
  if (state.category) params.set('category', state.category);
  if (state.condition) params.set('condition', state.condition);
  if (state.available) params.set('available', '1');
  if (state.sort !== 'newest') params.set('sort', state.sort);
  if (state.page > 1) params.set('page', String(state.page));
  const query = params.toString();
  window.history.replaceState(null, '', `books.html${query ? `?${query}` : ''}`);
}

function syncFormFromState() {
  if (!filterForm) return;
  if (searchInput) searchInput.value = state.q;
  if (sortSelect) sortSelect.value = state.sort;
  filterForm.querySelectorAll('input[name="category"]').forEach((input) => {
    input.checked = input.value === state.category;
  });
  filterForm.querySelectorAll('input[name="condition"]').forEach((input) => {
    input.checked = input.value === state.condition;
  });
  const availableInput = filterForm.querySelector('input[name="available"]');
  if (availableInput) availableInput.checked = state.available;
}

function getFilteredBooks() {
  const terms = normalize(state.q).split(/\s+/).filter(Boolean);
  const filtered = allBooks.filter((book) => {
    if (state.category && book.categorySlug !== state.category) return false;
    if (state.condition && book.condition !== state.condition) return false;
    if (state.available && !book.available) return false;
    if (!terms.length) return true;
    const haystack = normalize([
      book.title,
      book.author,
      book.category,
      book.owner,
      book.location,
      book.publisher,
      ...(book.tags || []),
      book.summary,
    ].join(' '));
    return terms.every((term) => haystack.includes(term));
  });

  const sorters = {
    newest: (a, b) => String(b.dateAdded || '').localeCompare(String(a.dateAdded || '')),
    heat: (a, b) => (Number(b.heat) || 0) - (Number(a.heat) || 0),
    title: (a, b) => String(a.title).localeCompare(String(b.title), 'zh-CN'),
    year: (a, b) => (Number(b.year) || 0) - (Number(a.year) || 0),
  };
  return filtered.sort(sorters[state.sort] || sorters.newest);
}

function renderCategories() {
  const container = filterForm?.querySelector('#category-options');
  if (!container) return;
  const options = [
    { slug: '', name: '全部', count: allBooks.length },
    ...categories.map((category) => ({
      slug: category.slug,
      name: category.name,
      count: allBooks.filter((book) => book.categorySlug === category.slug).length,
    })),
  ];

  container.innerHTML = options.map((option) => `
    <label class="filter-option">
      <input type="radio" name="category" value="${escapeHTML(option.slug)}">
      <span>${escapeHTML(option.name)}</span>
      <em>${option.count}</em>
    </label>
  `).join('');
  syncFormFromState();
}

function renderActiveFilters() {
  if (!activeFiltersEl) return;
  const chips = [];
  if (state.q) chips.push({ key: 'q', label: `搜索“${state.q}”` });
  if (state.category) {
    const category = categories.find((item) => item.slug === state.category);
    chips.push({ key: 'category', label: category?.name || state.category });
  }
  if (state.condition) chips.push({ key: 'condition', label: state.condition });
  if (state.available) chips.push({ key: 'available', label: '只看可换' });

  if (!chips.length) {
    activeFiltersEl.innerHTML = '';
    return;
  }

  activeFiltersEl.innerHTML = `
    <div class="active-filters__inner">
      <span class="active-filters__label">正在筛选</span>
      ${chips.map((chip) => `
        <button type="button" class="filter-chip" data-clear-filter="${chip.key}">
          ${escapeHTML(chip.label)} ${icon('close', { size: 13 })}
        </button>
      `).join('')}
      <button type="button" class="text-button" data-clear-filter="all">清空全部</button>
    </div>
  `;
}

function renderSummary(total, totalPages) {
  if (!resultSummary) return;
  if (!total) {
    resultSummary.textContent = '没有找到匹配的书';
    return;
  }
  resultSummary.innerHTML = `共 <strong>${total}</strong> 本 · 第 <strong>${Math.min(state.page, totalPages)}</strong> / ${totalPages} 页`;
}

function renderResults({ scroll = false } = {}) {
  if (!bookGrid) return;
  bookGrid.setAttribute('aria-busy', 'false');
  const filtered = getFilteredBooks();
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  state.page = Math.min(Math.max(1, state.page), totalPages);
  const pageBooks = filtered.slice((state.page - 1) * PAGE_SIZE, state.page * PAGE_SIZE);

  renderActiveFilters();
  renderSummary(filtered.length, totalPages);
  syncFormFromState();
  paginationRoot.innerHTML = '';

  if (!filtered.length) {
    bookGrid.innerHTML = renderEmpty({
      title: '这一本，暂时没有找到',
      text: state.q
        ? `没有和“${state.q}”匹配的书。换一个关键词，或者把筛选条件放宽一点。`
        : '这个组合暂时空着，换一个书况或分类试试看。',
      actionLabel: '清空筛选条件',
      actionId: 'empty-clear-filters',
    });
    document.querySelector('#empty-clear-filters')?.addEventListener('click', resetFilters);
    return;
  }

  bookGrid.innerHTML = pageBooks.map((book, index) => renderBookCard(book, { index })).join('');
  revealIn(bookGrid);

  const pagination = createPagination({
    total: filtered.length,
    page: state.page,
    pageSize: PAGE_SIZE,
    onChange(nextPage) {
      state.page = nextPage;
      syncUrl();
      renderResults({ scroll: true });
    },
  });
  if (pagination) paginationRoot.appendChild(pagination);

  if (scroll) {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const target = document.querySelector('.catalog-main');
    target?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }
}

function resetFilters() {
  state.q = '';
  state.category = '';
  state.condition = '';
  state.available = false;
  state.page = 1;
  syncFormFromState();
  syncUrl();
  renderResults();
}

function bindFilterEvents() {
  if (!filterForm) return;
  filterForm.addEventListener('submit', (event) => {
    event.preventDefault();
    state.q = searchInput?.value.trim() || '';
    state.page = 1;
    syncUrl();
    renderResults();
  });

  filterForm.addEventListener('reset', (event) => {
    event.preventDefault();
    resetFilters();
  });

  filterForm.addEventListener('change', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) return;
    // 搜索框只在 input 事件里做防抖，避免失焦时用旧状态覆盖输入内容
    if (!['category', 'condition', 'available'].includes(target.name)) return;
    if (target.name === 'category') state.category = target.value;
    if (target.name === 'condition') state.condition = target.value;
    if (target.name === 'available') state.available = target.checked;
    state.page = 1;
    syncUrl();
    renderResults();
  });

  const onSearch = debounce(() => {
    state.q = searchInput?.value.trim() || '';
    state.page = 1;
    syncUrl();
    renderResults();
  }, 260);
  searchInput?.addEventListener('input', onSearch);

  sortSelect?.addEventListener('change', () => {
    state.sort = SORT_OPTIONS.includes(sortSelect.value) ? sortSelect.value : 'newest';
    state.page = 1;
    syncUrl();
    renderResults();
  });

  activeFiltersEl?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-clear-filter]');
    if (!button) return;
    const key = button.dataset.clearFilter;
    if (key === 'all') {
      resetFilters();
      return;
    }
    if (key === 'q') state.q = '';
    if (key === 'category') state.category = '';
    if (key === 'condition') state.condition = '';
    if (key === 'available') state.available = false;
    state.page = 1;
    syncFormFromState();
    syncUrl();
    renderResults();
  });

  filtersToggle?.addEventListener('click', () => {
    const open = filterForm.classList.toggle('is-open');
    filtersToggle.setAttribute('aria-expanded', String(open));
  });

  filterForm.querySelector('.filters-mobile-done')?.addEventListener('click', () => {
    filterForm.classList.remove('is-open');
    filtersToggle?.setAttribute('aria-expanded', 'false');
  });
}

export async function init() {
  filterForm = document.querySelector('#filter-form');
  searchInput = document.querySelector('#catalog-search');
  sortSelect = document.querySelector('#sort-select');
  bookGrid = document.querySelector('#book-grid');
  resultSummary = document.querySelector('#result-summary');
  paginationRoot = document.querySelector('#pagination-root');
  activeFiltersEl = document.querySelector('#active-filters');
  filtersToggle = document.querySelector('#filters-toggle');

  readUrlState();
  if (bookGrid) bookGrid.innerHTML = renderBookSkeletons(PAGE_SIZE);

  try {
    const [{ categories: categoryData }, books] = await Promise.all([loadData(), getAllBooks()]);
    categories = categoryData;
    if (state.category && !categories.some((item) => item.slug === state.category)) {
      state.category = '';
    }
    allBooks = books;
    renderCategories();
    bindFilterEvents();
    syncFormFromState();
    renderResults();
  } catch (error) {
    console.error('[yejian] 书库加载失败', error);
    toast.error(error?.message || '书库加载失败，请刷新重试。', { duration: 3600 });
    if (resultSummary) resultSummary.textContent = '书架暂时打不开';
    if (bookGrid) {
      bookGrid.setAttribute('aria-busy', 'false');
      bookGrid.innerHTML = renderEmpty({
        title: '书库暂时没有打开',
        text: error?.message || '请通过本地服务器打开项目后刷新页面。',
        actionLabel: '重新加载',
        actionId: 'catalog-reload',
      });
      document.querySelector('#catalog-reload')?.addEventListener('click', () => window.location.reload());
    }
    paginationRoot.innerHTML = '';
  }
}
