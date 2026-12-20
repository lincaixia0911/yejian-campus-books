/**
 * 数据访问层
 * ------------------------------------------------------------
 * - 基础书籍与分类：通过 fetch 异步读取 data/*.json；
 * - 用户收藏 / 发布 / 换书申请：保存在 localStorage，刷新后仍在；
 * - “完成交换”后，被换出的书与用来交换的书都会自动标记为不可再换；
 * - 数据变化时派发 yejian:change 事件，让页头计数与列表保持同步。
 */

import { wait } from './utils.js';

const NAMESPACE = 'yejian:v1:';
export const STORAGE_KEYS = Object.freeze({
  favorites: `${NAMESPACE}favorites`,
  published: `${NAMESPACE}published`,
  requests: `${NAMESPACE}requests`,
});

let baseData = null;
let basePromise = null;

function readJSON(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch (error) {
    console.warn(`[yejian] 读取 ${key} 失败，已回退为空数据`, error);
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error('[yejian] 写入本地存储失败', error);
    throw new Error('浏览器本地存储不可用，数据没有保存成功。请检查隐私模式或存储空间。');
  }
}

function emit(type, detail = {}) {
  document.dispatchEvent(new CustomEvent('yejian:change', { detail: { type, ...detail } }));
}

async function requestJSON(url) {
  let response;
  try {
    response = await fetch(url, { cache: 'no-store' });
  } catch (error) {
    throw new Error('读取数据失败。请通过本地服务器打开项目，不要直接双击 HTML 文件。');
  }
  if (!response.ok) {
    throw new Error(`数据文件 ${url} 读取失败（HTTP ${response.status}）`);
  }
  return response.json();
}

/**
 * 加载基础数据；用 220ms 的最短等待让本地 JSON 的 Loading 状态可见。
 * 真实项目中可以替换成后端接口，其余调用方无需改动。
 */
export async function loadData(force = false) {
  if (baseData && !force) return baseData;
  if (basePromise && !force) return basePromise;

  basePromise = (async () => {
    const [books, categories] = await Promise.all([
      requestJSON('data/books.json'),
      requestJSON('data/categories.json'),
    ]);
    if (!Array.isArray(books) || !Array.isArray(categories)) {
      throw new Error('数据格式不正确：books.json 与 categories.json 都应为数组。');
    }
    await wait(220);
    baseData = { books, categories };
    return baseData;
  })();

  try {
    return await basePromise;
  } finally {
    basePromise = null;
  }
}

function readPublishedRaw() {
  const list = readJSON(STORAGE_KEYS.published, []);
  return Array.isArray(list) ? list.filter((book) => book && typeof book.id === 'string') : [];
}

function readRequestsRaw() {
  const list = readJSON(STORAGE_KEYS.requests, []);
  return Array.isArray(list)
    ? list.filter((item) => item && typeof item.bookId === 'string' && typeof item.offeredBookId === 'string')
    : [];
}

function getDoneRequestIds() {
  return readRequestsRaw()
    .filter((item) => item.status === 'done')
    .reduce((ids, item) => {
      ids.add(item.bookId);
      ids.add(item.offeredBookId);
      return ids;
    }, new Set());
}

/**
 * 合并基础书库与用户发布的书，并根据已完成申请推导“已换出”状态。
 */
export async function getAllBooks() {
  const { books: seedBooks } = await loadData();
  const published = readPublishedRaw().map((book) => ({ ...book, isUserCreated: true, source: 'user' }));
  const seed = seedBooks.map((book) => ({ ...book, source: 'seed' }));
  const exchangedIds = getDoneRequestIds();
  const seen = new Set();

  return [...published, ...seed]
    .filter((book) => {
      if (seen.has(book.id)) return false;
      seen.add(book.id);
      return true;
    })
    .map((book) => {
      const wasExchanged = exchangedIds.has(book.id);
      return {
        ...book,
        available: Boolean(book.available) && !wasExchanged,
        exchanged: wasExchanged,
        statusLabel: wasExchanged ? '已完成交换' : book.available ? '可交换' : '已换出',
      };
    });
}

export async function getBookById(id) {
  const books = await getAllBooks();
  return books.find((book) => book.id === id) || null;
}

export async function getCategories() {
  const { categories } = await loadData();
  return categories;
}

export function getFavoriteIds() {
  const list = readJSON(STORAGE_KEYS.favorites, []);
  return Array.isArray(list) ? list.filter((id) => typeof id === 'string') : [];
}

export function getFavoriteCount() {
  return getFavoriteIds().length;
}

export function isFavorite(id) {
  return getFavoriteIds().includes(id);
}

export function toggleFavorite(id) {
  const favorites = getFavoriteIds();
  const active = !favorites.includes(id);
  const next = active ? [id, ...favorites] : favorites.filter((item) => item !== id);
  writeJSON(STORAGE_KEYS.favorites, next);
  emit('favorite', { id, active });
  return active;
}

export async function getFavoriteBooks() {
  const [books, favoriteIds] = await Promise.all([getAllBooks(), Promise.resolve(getFavoriteIds())]);
  const map = new Map(books.map((book) => [book.id, book]));
  return favoriteIds.map((id) => map.get(id)).filter(Boolean);
}

export function createBookId() {
  return `u${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export function addPublishedBook(book) {
  const list = readPublishedRaw();
  list.unshift({ ...book, isUserCreated: true, source: 'user' });
  writeJSON(STORAGE_KEYS.published, list);
  emit('book:add', { bookId: book.id });
  return book;
}

export async function getMyBooks() {
  const books = await getAllBooks();
  return books
    .filter((book) => book.isUserCreated)
    .sort((a, b) => String(b.dateAdded || '').localeCompare(String(a.dateAdded || '')));
}

export function getRequests() {
  return readRequestsRaw()
    .filter((item) => ['pending', 'done'].includes(item.status))
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
}

export function getActiveRequestForBook(bookId) {
  return getRequests().find((item) => item.status === 'pending' && item.bookId === bookId) || null;
}

export function getActiveRequestForOffered(offeredId) {
  return getRequests().find((item) => item.status === 'pending' && item.offeredBookId === offeredId) || null;
}

/**
 * 申请用自己发布的一本书，交换目标书。
 */
export async function addRequest({ bookId, offeredBookId, note = '' }) {
  const books = await getAllBooks();
  const target = books.find((book) => book.id === bookId);
  const offered = books.find((book) => book.id === offeredBookId);

  if (!target) throw new Error('这本书已经不在书库里了。');
  if (target.isUserCreated) throw new Error('这是你自己发布的书，不需要申请交换。');
  if (!target.available) throw new Error('这本书已经被换出，去看看别的书吧。');
  if (!offered || !offered.isUserCreated) throw new Error('请选择一本你自己发布的书来交换。');
  if (!offered.available) throw new Error('用来交换的这本书已经不可用了，请换一本。');
  if (target.id === offered.id) throw new Error('不能拿同一本书交换自己。');
  if (getActiveRequestForBook(bookId)) throw new Error('这本书已经有一条进行中的申请，请到“我的书房”查看。');
  if (getActiveRequestForOffered(offeredBookId)) throw new Error('这本书正在另一笔换书中，等它完成或取消后再用。');

  const request = {
    id: `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`,
    bookId,
    offeredBookId,
    note: String(note || '').trim().slice(0, 120),
    status: 'pending',
    createdAt: new Date().toISOString(),
  };

  const list = readRequestsRaw();
  list.unshift(request);
  writeJSON(STORAGE_KEYS.requests, list);
  emit('request:add', { requestId: request.id, bookId });
  return request;
}

export function completeRequest(requestId) {
  const list = readRequestsRaw();
  const target = list.find((item) => item.id === requestId);
  if (!target) throw new Error('没有找到这条换书申请。');
  if (target.status !== 'pending') throw new Error('这条申请已经处理过了。');
  target.status = 'done';
  target.completedAt = new Date().toISOString();
  writeJSON(STORAGE_KEYS.requests, list);
  emit('request:complete', { requestId, bookId: target.bookId });
  return target;
}

export function cancelRequest(requestId) {
  const list = readRequestsRaw();
  const next = list.filter((item) => item.id !== requestId);
  if (next.length === list.length) throw new Error('没有找到这条换书申请。');
  writeJSON(STORAGE_KEYS.requests, next);
  emit('request:cancel', { requestId });
}

export async function getOfferableBooks() {
  const [mine, requests] = await Promise.all([getMyBooks(), Promise.resolve(getRequests())]);
  const usedIds = new Set(requests.filter((item) => item.status === 'pending').map((item) => item.offeredBookId));
  return mine.filter((book) => book.available && !usedIds.has(book.id));
}

export function resetLocalData() {
  [STORAGE_KEYS.favorites, STORAGE_KEYS.published, STORAGE_KEYS.requests].forEach((key) => {
    window.localStorage.removeItem(key);
  });
  emit('reset');
}
