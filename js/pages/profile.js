/**
 * 我的书房：把收藏、发布和换书申请放在同一个本地数据面板里。
 * 这是跨页面业务闭环的“最后一站”：从书库申请换书后，回到这里标记完成。
 */

import { icon } from '../components/icons.js';
import { renderBookCard, renderBookSkeletons } from '../components/BookCard.js';
import { renderEmpty } from '../components/EmptyState.js';
import { confirmAction } from '../components/Modal.js';
import { toast } from '../components/Toast.js';
import { escapeHTML, formatDate, revealIn, timeGreeting } from '../utils.js';
import {
  cancelRequest,
  completeRequest,
  getAllBooks,
  getFavoriteIds,
  getRequests,
  resetLocalData,
} from '../store.js';

const TABS = ['favorites', 'published', 'requests'];
const TAB_COPY = {
  favorites: { label: '我的收藏', emptyTitle: '书房里还没有收藏', emptyText: '遇到喜欢的书，点一下心形，它就会留在这里。', actionLabel: '去书库逛逛', actionHref: 'books.html' },
  published: { label: '我的发布', emptyTitle: '书架还空着', emptyText: '把你读完的书放上书架，让下一位读者遇见它。', actionLabel: '发布一本书', actionHref: 'publish.html' },
  requests: { label: '换书申请', emptyTitle: '还没有换书申请', emptyText: '去书库挑一本想换的书，用你发布的书向它发出邀请。', actionLabel: '去书库看看', actionHref: 'books.html' },
};

let currentTab = 'favorites';
let panel;
let books = [];
let favoriteBooks = [];
let myBooks = [];
let requests = [];
let refreshTimer = 0;

function mapBooks() {
  return new Map(books.map((book) => [book.id, book]));
}

function setStats() {
  const stats = {
    favorites: favoriteBooks.length,
    published: myBooks.length,
    pending: requests.filter((item) => item.status === 'pending').length,
    done: requests.filter((item) => item.status === 'done').length,
  };
  document.querySelectorAll('[data-profile-stat]').forEach((el) => {
    const key = el.dataset.profileStat;
    el.textContent = String(stats[key] ?? 0);
  });
  const counts = {
    favorites: favoriteBooks.length,
    published: myBooks.length,
    requests: requests.length,
  };
  document.querySelectorAll('[data-tab-count]').forEach((el) => {
    el.textContent = String(counts[el.dataset.tabCount] ?? 0);
  });
}

function setTabState(tab) {
  currentTab = tab;
  document.querySelectorAll('.profile-tab').forEach((button) => {
    const active = button.dataset.tab === tab;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-selected', String(active));
    button.tabIndex = active ? 0 : -1;
  });
  panel?.setAttribute('aria-labelledby', `tab-${tab}`);
}

function renderEmptyFor(tab, custom = {}) {
  const copy = { ...TAB_COPY[tab], ...custom };
  return renderEmpty({
    title: copy.emptyTitle,
    text: copy.emptyText,
    actionLabel: copy.actionLabel,
    actionHref: copy.actionHref,
  });
}

function renderFavorites() {
  if (!favoriteBooks.length) return renderEmptyFor('favorites');
  return `<div class="book-grid">${favoriteBooks.map((book, index) => renderBookCard(book, { index })).join('')}</div>`;
}

function renderPublished() {
  if (!myBooks.length) return renderEmptyFor('published');
  return `<div class="book-grid">${myBooks.map((book, index) => renderBookCard(book, { index })).join('')}</div>`;
}

function renderRequestCard(request, target, offered) {
  const done = request.status === 'done';
  const targetCover = target.cover || `assets/covers/${target.id}.svg`;
  const offeredCover = offered.cover || `assets/covers/${offered.id}.svg`;
  const statusLabel = done ? '已完成交换' : '等待线下交换';
  const timeLabel = done ? `完成于 ${formatDate(request.completedAt)}` : `发起于 ${formatDate(request.createdAt)}`;

  return `
    <article class="request-card ${done ? 'is-done' : ''}" data-request-id="${escapeHTML(request.id)}">
      <div class="request-card__pair">
        <a class="mini-book" href="book.html?id=${encodeURIComponent(target.id)}">
          <img src="${escapeHTML(targetCover)}" alt="《${escapeHTML(target.title)}》封面" width="92" height="128" loading="lazy">
          <span><small>想换</small><strong>${escapeHTML(target.title)}</strong><em>${escapeHTML(target.author)}</em></span>
        </a>
        <span class="request-card__swap">${icon('repeat', { size: 19 })}</span>
        <a class="mini-book" href="book.html?id=${encodeURIComponent(offered.id)}">
          <img src="${escapeHTML(offeredCover)}" alt="《${escapeHTML(offered.title)}》封面" width="92" height="128" loading="lazy">
          <span><small>用我的</small><strong>${escapeHTML(offered.title)}</strong><em>${escapeHTML(offered.author)}</em></span>
        </a>
      </div>

      <div class="request-card__info">
        <div class="request-card__statusline">
          <span class="status-chip ${done ? 'status-chip--done' : 'status-chip--pending'}">${done ? icon('check', { size: 14 }) : icon('clock', { size: 14 })}${statusLabel}</span>
          <time class="request-card__time">${escapeHTML(timeLabel)}</time>
        </div>
        ${request.note ? `<p class="request-card__note">“${escapeHTML(request.note)}”</p>` : ''}
        ${done
          ? '<p class="request-card__closed">两本书都已经找到下一位读者。</p>'
          : `
            <div class="request-card__actions">
              <button type="button" class="btn btn--small btn--primary" data-request-done="${escapeHTML(request.id)}">标记完成</button>
              <button type="button" class="btn btn--small btn--ghost" data-request-cancel="${escapeHTML(request.id)}">取消申请</button>
            </div>
          `}
      </div>
    </article>
  `;
}

function renderRequests() {
  if (!requests.length) return renderEmptyFor('requests');
  const map = mapBooks();
  const cards = requests.map((request) => {
    const target = map.get(request.bookId);
    const offered = map.get(request.offeredBookId);
    if (!target || !offered) return '';
    return renderRequestCard(request, target, offered);
  }).join('');
  if (!cards) return renderEmptyFor('requests');
  return `<div class="request-list">${cards}</div>`;
}

function renderTab() {
  if (!panel) return;
  setStats();
  const renderers = {
    favorites: renderFavorites,
    published: renderPublished,
    requests: renderRequests,
  };
  panel.classList.remove('is-entering');
  panel.innerHTML = renderers[currentTab]();
  panel.setAttribute('aria-busy', 'false');
  // 让键盘/屏幕阅读器知道当前面板内容
  panel.dataset.tab = currentTab;
  revealIn(panel);
  // 在下一帧加回场动画
  requestAnimationFrame(() => panel.classList.add('is-entering'));
}

async function loadProfileData() {
  const [allBooks, requestList] = await Promise.all([getAllBooks(), Promise.resolve(getRequests())]);
  books = allBooks;
  const map = mapBooks();
  favoriteBooks = getFavoriteIds().map((id) => map.get(id)).filter(Boolean);
  myBooks = books
    .filter((book) => book.isUserCreated)
    .sort((a, b) => String(b.dateAdded || '').localeCompare(String(a.dateAdded || '')));
  requests = requestList;
}

async function refreshProfile({ loading = false } = {}) {
  if (loading && panel) {
    panel.setAttribute('aria-busy', 'true');
    panel.innerHTML = renderBookSkeletons(3);
  }
  try {
    await loadProfileData();
    renderTab();
  } catch (error) {
    console.error('[yejian] 书房数据加载失败', error);
    toast.error(error?.message || '书房数据加载失败，请刷新重试。');
    if (panel) {
      panel.setAttribute('aria-busy', 'false');
      panel.innerHTML = renderEmpty({
        title: '书房暂时打不开',
        text: error?.message || '请通过本地服务器打开项目后刷新页面。',
        actionLabel: '重新加载',
        actionId: 'profile-reload',
      });
      document.querySelector('#profile-reload')?.addEventListener('click', () => window.location.reload());
    }
  }
}

function scheduleRefresh(delay = 0) {
  window.clearTimeout(refreshTimer);
  refreshTimer = window.setTimeout(() => refreshProfile(), delay);
}

function activateTab(tab, { updateHash = true } = {}) {
  if (!TABS.includes(tab)) tab = 'favorites';
  setTabState(tab);
  renderTab();
  if (updateHash) {
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#${tab}`);
  }
}

async function handleComplete(requestId) {
  const request = requests.find((item) => item.id === requestId);
  if (!request) return;
  const map = mapBooks();
  const target = map.get(request.bookId);
  const offered = map.get(request.offeredBookId);
  if (!target || !offered) {
    toast.error('这条申请关联的书目已经找不到了。');
    return;
  }

  const confirmed = await confirmAction({
    title: '已经线下完成交换了吗？',
    message: `确认后，《${target.title}》和《${offered.title}》都会标记为已换出，不能再被申请。`,
    confirmLabel: '确认完成',
  });
  if (!confirmed) return;

  try {
    completeRequest(requestId);
    toast.success('交换完成，两本书都有了新读者。');
    scheduleRefresh(0);
  } catch (error) {
    toast.error(error?.message || '标记完成失败，请稍后再试。');
  }
}

async function handleCancel(requestId) {
  const confirmed = await confirmAction({
    title: '取消这次换书申请？',
    message: '取消后，这条申请会从列表中移除，两本书会恢复可交换状态。',
    confirmLabel: '取消申请',
    cancelLabel: '再想想',
    danger: true,
  });
  if (!confirmed) return;

  try {
    cancelRequest(requestId);
    toast.info('这次换书申请已取消。');
    scheduleRefresh(0);
  } catch (error) {
    toast.error(error?.message || '取消申请失败，请稍后再试。');
  }
}

function bindEvents() {
  const tabList = document.querySelector('.profile-tabs');
  tabList?.addEventListener('click', (event) => {
    const button = event.target.closest('.profile-tab');
    if (!button) return;
    activateTab(button.dataset.tab);
  });
  tabList?.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const tabs = [...tabList.querySelectorAll('.profile-tab')];
    const index = tabs.indexOf(document.activeElement);
    let next = index;
    if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
    if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = tabs.length - 1;
    tabs[next]?.focus();
    activateTab(tabs[next].dataset.tab);
  });

  panel?.addEventListener('click', (event) => {
    const done = event.target.closest('[data-request-done]');
    if (done) {
      handleComplete(done.dataset.requestDone);
      return;
    }
    const cancel = event.target.closest('[data-request-cancel]');
    if (cancel) handleCancel(cancel.dataset.requestCancel);
  });

  document.querySelector('#reset-local-data')?.addEventListener('click', async () => {
    const confirmed = await confirmAction({
      title: '清空这台浏览器里的书房数据？',
      message: '收藏、你发布的书和所有换书申请都会被删除，且无法恢复。书库里的基础书目不受影响。',
      confirmLabel: '清空数据',
      cancelLabel: '保留数据',
      danger: true,
    });
    if (!confirmed) return;
    resetLocalData();
    toast.info('本地数据已清空。');
    currentTab = 'favorites';
    activateTab('favorites');
    scheduleRefresh(0);
  });

  window.addEventListener('hashchange', () => {
    const tab = window.location.hash.replace('#', '');
    if (TABS.includes(tab) && tab !== currentTab) activateTab(tab, { updateHash: false });
  });

  document.addEventListener('yejian:change', (event) => {
    if (!['favorite', 'book:add', 'request:add', 'request:complete', 'request:cancel', 'reset'].includes(event.detail?.type)) return;
    scheduleRefresh(180);
  });
}

export async function init() {
  panel = document.querySelector('#profile-panel');
  const greeting = document.querySelector('#profile-greeting');
  if (greeting) greeting.textContent = timeGreeting();

  const hashTab = window.location.hash.replace('#', '');
  currentTab = TABS.includes(hashTab) ? hashTab : 'favorites';
  setTabState(currentTab);
  panel.setAttribute('aria-busy', 'true');
  panel.innerHTML = renderBookSkeletons(3);
  bindEvents();
  await refreshProfile();
}
