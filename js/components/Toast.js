/**
 * 全局提示条（Toast）。
 * 收藏、申请换书、发布书籍等操作完成后都通过它给出即时反馈。
 */

import { icon } from './icons.js';

const ICONS = {
  success: 'check',
  error: 'alert-circle',
  info: 'info',
};

let region = null;

function ensureRegion() {
  if (region && document.body.contains(region)) return region;
  region = document.querySelector('[data-toast-region]');
  if (!region) {
    region = document.createElement('div');
    region.className = 'toast-region';
    region.dataset.toastRegion = '';
    region.setAttribute('aria-live', 'polite');
    region.setAttribute('aria-atomic', 'true');
    document.body.appendChild(region);
  }
  return region;
}

function show(message, type = 'info', options = {}) {
  const { duration = 2800, title = '' } = options;
  const root = ensureRegion();
  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
  toast.innerHTML = `
    <span class="toast__icon">${icon(ICONS[type] || 'info', { size: 18 })}</span>
    <div class="toast__copy">
      ${title ? `<strong>${title}</strong>` : ''}
      <span class="toast__message"></span>
    </div>
    <button type="button" class="toast__close" aria-label="关闭提示">${icon('close', { size: 15 })}</button>
  `;
  toast.querySelector('.toast__message').textContent = message;

  const remove = () => {
    if (toast.classList.contains('is-leaving')) return;
    toast.classList.add('is-leaving');
    window.setTimeout(() => toast.remove(), 220);
  };
  toast.querySelector('.toast__close').addEventListener('click', remove);
  root.appendChild(toast);

  let timer = window.setTimeout(remove, duration);
  toast.addEventListener('mouseenter', () => window.clearTimeout(timer));
  toast.addEventListener('mouseleave', () => {
    timer = window.setTimeout(remove, 1200);
  });
  return { close: remove };
}

export const toast = {
  success(message, options) {
    return show(message, 'success', options);
  },
  error(message, options) {
    return show(message, 'error', options);
  },
  info(message, options) {
    return show(message, 'info', options);
  },
};
