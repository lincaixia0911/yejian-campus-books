/**
 * 通用书籍卡片组件。
 * 首页推荐、书库结果、详情页相似书目、书房收藏与发布列表都复用这一份模板。
 * 收藏按钮采用事件委托，由 main.js 统一处理。
 */

import { icon } from './icons.js';
import { escapeHTML } from '../utils.js';
import { isFavorite } from '../store.js';

export function renderBookCard(book, { index = 0 } = {}) {
  const favorite = isFavorite(book.id);
  const categoryHref = `books.html?category=${encodeURIComponent(book.categorySlug || '')}`;
  const cover = book.cover || `assets/covers/${book.id}.svg`;
  const available = Boolean(book.available);
  const statusLabel = book.statusLabel || (available ? '可交换' : '已换出');

  return `
    <article class="book-card" data-book-id="${escapeHTML(book.id)}" data-reveal style="--reveal-delay:${Math.min(index, 7) * 55}ms">
      <div class="book-card__media">
        <a class="book-card__cover-link" href="book.html?id=${encodeURIComponent(book.id)}" aria-label="查看《${escapeHTML(book.title)}》的详情">
          <img class="book-card__cover" src="${escapeHTML(cover)}" alt="《${escapeHTML(book.title)}》封面" width="420" height="580" loading="lazy">
          <span class="book-card__condition">${escapeHTML(book.condition || '书况待定')}</span>
          <span class="book-card__hover">翻开看看 ${icon('arrow-up-right', { size: 16 })}</span>
          ${available ? '' : `<span class="book-card__unavailable">${escapeHTML(statusLabel)}</span>`}
        </a>
        <button
          type="button"
          class="favorite-button js-favorite ${favorite ? 'is-active' : ''}"
          data-favorite-id="${escapeHTML(book.id)}"
          data-book-title="${escapeHTML(book.title)}"
          aria-pressed="${favorite ? 'true' : 'false'}"
          aria-label="${favorite ? '取消收藏' : '收藏'}《${escapeHTML(book.title)}》"
          title="${favorite ? '取消收藏' : '收藏'}"
        >${icon('heart', { size: 19 })}</button>
      </div>
      <div class="book-card__body">
        <div class="book-card__meta">
          <a class="book-card__category" href="${categoryHref}">${escapeHTML(book.category || '未分类')}</a>
          <span class="book-card__heat">${Number(book.heat) || 0} 人想换</span>
        </div>
        <h3 class="book-card__title">
          <a href="book.html?id=${encodeURIComponent(book.id)}">${escapeHTML(book.title)}</a>
        </h3>
        <p class="book-card__author">${escapeHTML(book.author)}</p>
        <p class="book-card__foot">
          <span class="book-card__location">${icon('map-pin', { size: 14 })}${escapeHTML(book.owner)} · ${escapeHTML(book.location || '待约定')}</span>
        </p>
      </div>
    </article>
  `;
}

export function renderBookSkeletons(count = 6) {
  return Array.from({ length: count }, () => `
    <article class="book-card book-card--skeleton" aria-hidden="true">
      <div class="skeleton skeleton--cover"></div>
      <div class="book-card__body">
        <div class="skeleton skeleton--line skeleton--short"></div>
        <div class="skeleton skeleton--line skeleton--title"></div>
        <div class="skeleton skeleton--line"></div>
        <div class="skeleton skeleton--line skeleton--short"></div>
      </div>
    </article>
  `).join('');
}
