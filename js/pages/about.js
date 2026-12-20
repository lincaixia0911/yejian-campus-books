/**
 * 关于页：品牌理念、交换规则与常见问题。
 * 书架数量从数据层读取，让“正在流转”的数字是真实的。
 */

import { getAllBooks, getCategories } from '../store.js';

export async function init() {
  const count = document.querySelector('#about-book-count');
  const shelf = document.querySelector('#about-shelf-count');
  try {
    const [books, categories] = await Promise.all([getAllBooks(), getCategories()]);
    if (count) count.textContent = String(books.filter((book) => book.available).length);
    if (shelf) shelf.textContent = String(categories.length);
  } catch (error) {
    console.warn('[yejian] 关于页数字暂未更新', error);
  }
}
