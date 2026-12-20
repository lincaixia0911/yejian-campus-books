/**
 * 空状态组件：收藏为空、搜索无结果、还没发布过书时复用。
 */

import { escapeHTML } from '../utils.js';

export function renderEmpty({
  title = '这里暂时空着',
  text = '换一个条件找找看，或者让一本书先住进来。',
  actionLabel = '',
  actionHref = '',
  actionId = '',
  image = 'assets/images/empty-shelf.svg',
  imageAlt = '一只空书架，上面放着几本书和一盆小植物',
} = {}) {
  const action = actionLabel
    ? actionHref
      ? `<a class="btn btn--primary empty-state__action" href="${escapeHTML(actionHref)}">${escapeHTML(actionLabel)}</a>`
      : `<button type="button" class="btn btn--primary empty-state__action" id="${escapeHTML(actionId)}">${escapeHTML(actionLabel)}</button>`
    : '';

  return `
    <section class="empty-state" role="status">
      <img class="empty-state__art" src="${escapeHTML(image)}" alt="${escapeHTML(imageAlt)}" width="380" height="270" loading="lazy">
      <h3 class="empty-state__title">${escapeHTML(title)}</h3>
      <p class="empty-state__text">${escapeHTML(text)}</p>
      ${action}
    </section>
  `;
}
