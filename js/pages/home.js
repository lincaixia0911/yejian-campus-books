/**
 * 首页：异步加载书目，渲染数据统计、本季荐读与六个主题书架。
 */

import { icon } from '../components/icons.js';
import { renderBookCard, renderBookSkeletons } from '../components/BookCard.js';
import { renderEmpty } from '../components/EmptyState.js';
import { toast } from '../components/Toast.js';
import { animateNumber, escapeHTML, revealIn } from '../utils.js';
import { getAllBooks, loadData } from '../store.js';

export async function init() {
  const featuredEl = document.querySelector('#featured-grid');
  const categoryEl = document.querySelector('#category-grid');
  const statBooks = document.querySelector('[data-stat="books"]');
  const statCategories = document.querySelector('[data-stat="categories"]');
  const statHeat = document.querySelector('[data-stat="heat"]');
  const statPoints = document.querySelector('[data-stat="points"]');

  if (featuredEl) featuredEl.innerHTML = renderBookSkeletons(4);
  if (categoryEl) categoryEl.innerHTML = Array.from({ length: 6 }, () => '<div class="skeleton skeleton--category" aria-hidden="true"></div>').join('');

  try {
    const [{ categories }, books] = await Promise.all([loadData(), getAllBooks()]);
    const available = books.filter((book) => book.available);
    const heatTotal = books.reduce((total, book) => total + (Number(book.heat) || 0), 0);
    const featured = books.filter((book) => book.featured).slice(0, 4);

    if (statBooks) animateNumber(statBooks, available.length);
    if (statCategories) animateNumber(statCategories, categories.length);
    if (statHeat) animateNumber(statHeat, heatTotal);
    if (statPoints) animateNumber(statPoints, 3);

    if (featuredEl) {
      featuredEl.innerHTML = featured.map((book, index) => renderBookCard(book, { index })).join('');
      revealIn(featuredEl);
    }

    if (categoryEl) {
      categoryEl.innerHTML = categories.map((category, index) => {
        const count = available.filter((book) => book.categorySlug === category.slug).length;
        return `
          <a class="category-card" href="books.html?category=${encodeURIComponent(category.slug)}" style="--cat-accent:${escapeHTML(category.accent)};--cat-soft:${escapeHTML(category.soft)};--reveal-delay:${index * 60}ms" data-reveal>
            <span class="category-card__icon">${icon(category.icon, { size: 26 })}</span>
            <span class="category-card__body">
              <small>${escapeHTML(category.en)}</small>
              <strong>${escapeHTML(category.name)}</strong>
              <span>${escapeHTML(category.description)}</span>
            </span>
            <span class="category-card__meta">
              <span class="category-card__count">${count}<small>本在架</small></span>
              <span class="category-card__arrow">${icon('arrow-up-right', { size: 19 })}</span>
            </span>
          </a>
        `;
      }).join('');
      revealIn(categoryEl);
    }
  } catch (error) {
    console.error('[yejian] 首页数据加载失败', error);
    toast.error(error?.message || '首页数据加载失败，请刷新重试。', { duration: 3600 });
    if (featuredEl) {
      featuredEl.innerHTML = renderEmpty({
        title: '书架暂时没有打开',
        text: error?.message || '请通过本地服务器打开项目后刷新页面。',
        actionLabel: '重新加载',
        actionId: 'home-reload',
      });
      const reload = document.querySelector('#home-reload');
      reload?.addEventListener('click', () => window.location.reload());
    }
    if (categoryEl) categoryEl.innerHTML = '';
  }
}
