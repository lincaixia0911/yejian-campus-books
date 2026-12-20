/**
 * 站点入口。
 * 1. 注入公共头尾；
 * 2. 绑定全站收藏事件；
 * 3. 根据 body[data-page] 动态加载对应页面模块。
 */

import { mountChrome } from './components/SiteChrome.js';
import { toast } from './components/Toast.js';
import { initReveal } from './utils.js';
import { toggleFavorite } from './store.js';

document.documentElement.classList.add('js');

function syncFavoriteButtons(bookId, active) {
  document.querySelectorAll('[data-favorite-id]').forEach((button) => {
    if (button.dataset.favoriteId !== bookId) return;
    const title = button.dataset.bookTitle || '这本书';
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', active ? 'true' : 'false');
    button.setAttribute('aria-label', `${active ? '取消收藏' : '收藏'}《${title}》`);
    button.setAttribute('title', active ? '取消收藏' : '收藏');
    const label = button.querySelector('.js-favorite-label');
    if (label) label.textContent = active ? '已收藏' : '收藏';
  });
}

function bindFavoriteEvents() {
  document.addEventListener('click', (event) => {
    const button = event.target.closest('.js-favorite');
    if (!button) return;
    event.preventDefault();
    event.stopPropagation();
    const id = button.dataset.favoriteId;
    if (!id) return;

    try {
      const active = toggleFavorite(id);
      syncFavoriteButtons(id, active);
      toast.success(active ? '已收进书房，之后可以随时回来找它。' : '已从书房里取下。', { duration: 1700 });
    } catch (error) {
      toast.error(error?.message || '收藏失败了，请稍后再试。');
    }
  });
}

const PAGE_LOADERS = {
  home: () => import('./pages/home.js'),
  books: () => import('./pages/catalog.js'),
  book: () => import('./pages/detail.js'),
  publish: () => import('./pages/publish.js'),
  profile: () => import('./pages/profile.js'),
  about: () => import('./pages/about.js'),
};

async function boot() {
  const page = document.body.dataset.page || 'home';
  mountChrome(page);
  initReveal();
  bindFavoriteEvents();

  const loader = PAGE_LOADERS[page];
  if (!loader) {
    console.warn(`[yejian] 未找到页面模块：${page}`);
    return;
  }

  try {
    const module = await loader();
    if (typeof module.init === 'function') await module.init();
  } catch (error) {
    console.error('[yejian] 页面初始化失败', error);
    toast.error('页面初始化没有完成，请刷新后再试。', { duration: 4200 });
    const main = document.querySelector('#main');
    if (main) {
      const fallback = document.createElement('div');
      fallback.className = 'container page-fallback';
      fallback.innerHTML = `
        <h1>页面暂时走神了</h1>
        <p>数据没有成功加载。请确认你通过本地服务器打开项目，然后刷新页面。</p>
        <a class="btn btn--primary" href="index.html">回到首页</a>
      `;
      main.prepend(fallback);
    }
  }
}

boot();
