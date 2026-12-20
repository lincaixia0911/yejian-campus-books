/**
 * 通用工具：转义、日期、查询参数、动效与滚动显现。
 * 页面内所有来自 JSON / localStorage 的文本，在拼进模板前都要经过 escapeHTML。
 */

export function escapeHTML(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function formatNumber(value) {
  return new Intl.NumberFormat('zh-CN').format(Number(value) || 0);
}

export function getQueryParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

export function debounce(fn, wait = 220) {
  let timer = 0;
  return function debounced(...args) {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => fn.apply(this, args), wait);
  };
}

export function wait(ms = 0) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export function timeGreeting() {
  const hour = new Date().getHours();
  if (hour < 6) return '夜深了';
  if (hour < 11) return '早上好';
  if (hour < 14) return '中午好';
  if (hour < 18) return '下午好';
  return '晚上好';
}

export function parseTags(value = '') {
  return [...new Set(
    value
      .split(/[,，、\s]+/)
      .map((tag) => tag.trim())
      .filter(Boolean),
  )].slice(0, 3);
}

/* ---------- 滚动显现 ---------- */
let revealObserver = null;

function showAllReveals(root = document) {
  root.querySelectorAll('[data-reveal]').forEach((el) => el.classList.add('is-visible'));
}

export function initReveal() {
  const items = document.querySelectorAll('[data-reveal]');
  if (!items.length) return;

  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    showAllReveals();
    return;
  }

  revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      });
    },
    { threshold: 0.08, rootMargin: '0px 0px -6% 0px' },
  );

  items.forEach((el) => revealObserver.observe(el));
}

export function revealIn(root = document) {
  if (!revealObserver) {
    root.querySelectorAll('[data-reveal]').forEach((el) => el.classList.add('is-visible'));
    return;
  }
  root.querySelectorAll('[data-reveal]:not(.is-visible)').forEach((el) => revealObserver.observe(el));
}

/* ---------- 数字递增 ---------- */
export function animateNumber(el, target, duration = 900) {
  const finalValue = Number(target) || 0;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) {
    el.textContent = formatNumber(finalValue);
    return;
  }

  const start = performance.now();
  const tick = (now) => {
    const progress = Math.max(0, Math.min((now - start) / duration, 1));
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = formatNumber(Math.round(finalValue * eased));
    if (progress < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

