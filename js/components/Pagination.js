/**
 * 可复用分页器组件。
 * 使用方式：const nav = createPagination({ total, page, pageSize, onChange });
 * 页面容器.appendChild(nav) 即可。
 */

import { icon } from './icons.js';

function buildPageModel(current, total) {
  if (total <= 7) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }
  const pages = new Set([1, total, current, current - 1, current + 1]);
  if (current <= 3) [2, 3, 4].forEach((page) => pages.add(page));
  if (current >= total - 2) [total - 1, total - 2, total - 3].forEach((page) => pages.add(page));

  const sorted = [...pages].filter((page) => page >= 1 && page <= total).sort((a, b) => a - b);
  const result = [];
  sorted.forEach((page, index) => {
    if (index > 0 && page - sorted[index - 1] > 1) result.push('ellipsis');
    result.push(page);
  });
  return result;
}

export function createPagination({ total, page, pageSize, onChange }) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (totalPages <= 1) return null;

  const current = Math.min(Math.max(1, Number(page) || 1), totalPages);
  const nav = document.createElement('nav');
  nav.className = 'pagination';
  nav.setAttribute('aria-label', '书库分页');
  nav.dataset.totalPages = String(totalPages);

  const makeButton = (label, target, options = {}) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `pagination__button ${options.current ? 'is-current' : ''}`.trim();
    if (options.current) button.setAttribute('aria-current', 'page');
    if (options.ariaLabel) button.setAttribute('aria-label', options.ariaLabel);
    if (options.disabled) button.disabled = true;
    button.innerHTML = label;
    if (!options.disabled && !options.current) {
      button.addEventListener('click', () => onChange(target));
    }
    return button;
  };

  nav.appendChild(makeButton(icon('chevron-left', { size: 18 }), current - 1, {
    disabled: current === 1,
    ariaLabel: '上一页',
  }));

  buildPageModel(current, totalPages).forEach((item) => {
    if (item === 'ellipsis') {
      const ellipsis = document.createElement('span');
      ellipsis.className = 'pagination__ellipsis';
      ellipsis.textContent = '…';
      ellipsis.setAttribute('aria-hidden', 'true');
      nav.appendChild(ellipsis);
      return;
    }
    nav.appendChild(makeButton(String(item), item, {
      current: item === current,
      ariaLabel: item === current ? `第 ${item} 页，当前页` : `第 ${item} 页`,
    }));
  });

  nav.appendChild(makeButton(icon('chevron-right', { size: 18 }), current + 1, {
    disabled: current === totalPages,
    ariaLabel: '下一页',
  }));

  return nav;
}
