/**
 * 站点头尾组件：所有页面共用同一份导航、页脚和移动端底部导航。
 * 当前页通过 body[data-page] 判断；图书详情页高亮“书库”。
 */

import { icon } from './icons.js';
import { getFavoriteCount } from '../store.js';

const NAV_ITEMS = [
  { key: 'home', label: '首页', href: 'index.html' },
  { key: 'books', label: '书库', href: 'books.html' },
  { key: 'publish', label: '发布', href: 'publish.html' },
  { key: 'profile', label: '我的书房', href: 'profile.html' },
  { key: 'about', label: '关于', href: 'about.html' },
];

const PAGE_TO_NAV = {
  home: 'home',
  books: 'books',
  book: 'books',
  publish: 'publish',
  profile: 'profile',
  about: 'about',
};

const DOCK_ITEMS = [
  { key: 'home', label: '首页', href: 'index.html', icon: 'book-open' },
  { key: 'books', label: '书库', href: 'books.html', icon: 'books' },
  { key: 'publish', label: '发布', href: 'publish.html', icon: 'plus', primary: true },
  { key: 'profile', label: '书房', href: 'profile.html', icon: 'user' },
];

function headerTemplate(page) {
  const active = PAGE_TO_NAV[page] || page;
  const navItems = NAV_ITEMS.map((item) => `
    <a class="nav-link ${item.key === active ? 'is-active' : ''}" href="${item.href}" ${item.key === active ? 'aria-current="page"' : ''}>${item.label}</a>
  `).join('');
  const mobileItems = NAV_ITEMS.map((item) => `
    <a class="mobile-menu__link ${item.key === active ? 'is-active' : ''}" href="${item.href}" ${item.key === active ? 'aria-current="page"' : ''}>
      <span>${item.label}</span>
      ${icon('arrow-up-right', { size: 20 })}
    </a>
  `).join('');
  const favoriteCount = getFavoriteCount();

  return `
    <div class="site-header__inner container">
      <a class="brand" href="index.html" aria-label="页间 · 校园旧书循环首页">
        <img class="brand__mark" src="assets/images/logo-mark.svg" alt="" width="42" height="42">
        <span class="brand__text">
          <strong>页间</strong>
          <small>CAMPUS BOOK LOOP</small>
        </span>
      </a>

      <nav class="primary-nav" aria-label="主导航">
        ${navItems}
      </nav>

      <div class="site-header__actions">
        <a class="header-favorite" href="profile.html#favorites" aria-label="查看我的收藏">
          ${icon('heart', { size: 19 })}
          <span class="header-favorite__label">收藏</span>
          <span class="header-favorite__count" data-favorite-count>${favoriteCount}</span>
        </a>
        <a class="btn btn--primary btn--small header-publish" href="publish.html">
          ${icon('plus', { size: 16 })} 发布一本书
        </a>
        <a class="user-chip" href="profile.html" aria-label="进入林同学的书房">
          <img src="assets/images/avatar-lin.svg" alt="" width="38" height="38">
          <span><strong>林同学</strong><small>我的书房</small></span>
        </a>
        <button class="icon-button mobile-menu-button" type="button" aria-label="打开导航菜单" aria-controls="mobile-menu" aria-expanded="false">
          ${icon('menu', { size: 23 })}
        </button>
      </div>
    </div>

    <dialog class="mobile-menu" id="mobile-menu" aria-label="站点导航">
      <div class="mobile-menu__top">
        <span class="eyebrow">PAGE INDEX</span>
        <button class="icon-button mobile-menu__close" type="button" aria-label="关闭导航菜单">${icon('close', { size: 22 })}</button>
      </div>
      <div class="mobile-menu__brand">
        <strong>页间</strong>
        <p>让书，继续走在校园里。</p>
      </div>
      <nav class="mobile-menu__nav">${mobileItems}</nav>
      <div class="mobile-menu__foot">
        <a class="btn btn--primary" href="publish.html">${icon('plus', { size: 17 })} 发布一本书</a>
        <p>所有收藏与发布都保存在本机浏览器，刷新后仍在。</p>
      </div>
    </dialog>
  `;
}

function footerTemplate() {
  const year = new Date().getFullYear();
  return `
    <div class="container">
      <div class="footer-grid">
        <div class="footer-brand">
          <div class="footer-brand__top">
            <img src="assets/images/logo-mark.svg" alt="" width="40" height="40">
            <span>页间</span>
          </div>
          <h2>让书，继续走在校园里。</h2>
          <p>一个以“以书换书”为核心的校园旧书循环计划。把读完的书交到下一个人手里，也把自己的阅读轨迹留在这座校园。</p>
        </div>
        <div class="footer-col">
          <h3>浏览</h3>
          <a href="index.html">首页</a>
          <a href="books.html">全部书库</a>
          <a href="books.html?category=literature">文学书架</a>
          <a href="books.html?category=tech">科技书架</a>
        </div>
        <div class="footer-col">
          <h3>参与</h3>
          <a href="publish.html">发布一本书</a>
          <a href="profile.html#favorites">我的收藏</a>
          <a href="profile.html#requests">换书申请</a>
          <a href="about.html">交换公约</a>
        </div>
        <div class="footer-col footer-col--note">
          <h3>交换点</h3>
          <p>图书馆北门<br>一饭门口<br>湖畔长廊</p>
          <small>本地数据 · 无需登录</small>
        </div>
      </div>
      <div class="footer-bottom">
        <span>© ${year} 页间 · Campus Book Loop</span>
        <span>Web 前端技术期末大作业 · 20250305 林彩霞</span>
      </div>
    </div>
  `;
}

function dockTemplate(page) {
  const active = PAGE_TO_NAV[page] || page;
  const items = DOCK_ITEMS.map((item) => `
    <a class="mobile-dock__item ${item.primary ? 'mobile-dock__item--primary' : ''} ${item.key === active ? 'is-active' : ''}" href="${item.href}" ${item.key === active ? 'aria-current="page"' : ''}>
      <span class="mobile-dock__icon">${icon(item.icon, { size: item.primary ? 24 : 21 })}</span>
      <span class="mobile-dock__label">${item.label}</span>
    </a>
  `).join('');
  return `<nav class="mobile-dock" aria-label="移动端快捷导航">${items}</nav>`;
}

function updateFavoriteCount() {
  const count = getFavoriteCount();
  document.querySelectorAll('[data-favorite-count]').forEach((el) => {
    el.textContent = String(count);
    el.classList.toggle('is-zero', count === 0);
  });
}

export function mountChrome(page = document.body.dataset.page || 'home') {
  const header = document.querySelector('#site-header');
  const footer = document.querySelector('#site-footer');

  if (header) {
    header.className = 'site-header';
    header.innerHTML = headerTemplate(page);
  }
  if (footer) {
    footer.className = 'site-footer';
    footer.innerHTML = footerTemplate();
  }

  if (!document.querySelector('.mobile-dock')) {
    document.body.insertAdjacentHTML('beforeend', dockTemplate(page));
  }

  updateFavoriteCount();
  document.addEventListener('yejian:change', (event) => {
    if (['favorite', 'reset'].includes(event.detail?.type)) updateFavoriteCount();
  });
  window.addEventListener('storage', (event) => {
    if (event.key && event.key.startsWith('yejian:v1:')) updateFavoriteCount();
  });

  const headerEl = document.querySelector('#site-header');
  const onScroll = () => headerEl?.classList.toggle('is-scrolled', window.scrollY > 10);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const menu = document.querySelector('#mobile-menu');
  const openButton = document.querySelector('.mobile-menu-button');
  const closeButton = document.querySelector('.mobile-menu__close');

  if (menu && openButton) {
    openButton.addEventListener('click', () => {
      if (typeof menu.showModal === 'function') {
        menu.showModal();
      } else {
        menu.setAttribute('open', '');
      }
      openButton.setAttribute('aria-expanded', 'true');
    });
    const closeMenu = () => {
      if (menu.open) menu.close();
      else menu.removeAttribute('open');
      openButton.setAttribute('aria-expanded', 'false');
    };
    closeButton?.addEventListener('click', closeMenu);
    menu.addEventListener('close', () => openButton.setAttribute('aria-expanded', 'false'));
    menu.addEventListener('click', (event) => {
      if (event.target === menu) closeMenu();
    });
    menu.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
  }
}
