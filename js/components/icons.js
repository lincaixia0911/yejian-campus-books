/**
 * 轻量内联 SVG 图标组件。
 * 统一用 currentColor 描边，避免引入额外的图标字体与网络请求。
 */

const ICON_PATHS = {
  'arrow-right': '<path d="M4 12h15"/><path d="m13 6 6 6-6 6"/>',
  'arrow-left': '<path d="M20 12H5"/><path d="m11 6-6 6 6 6"/>',
  'arrow-up-right': '<path d="M7 17 17 7"/><path d="M9 7h8v8"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/>',
  heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
  'map-pin': '<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  'book-open': '<path d="M12 6c-2.4-1.7-5.1-2.2-8-1.5v14c2.9-.7 5.6-.2 8 1.5 2.4-1.7 5.1-2.2 8-1.5V4.5c-2.9-.7-5.6-.2-8 1.5Z"/><path d="M12 6v14"/>',
  books: '<path d="M5 4.5h3v15H5zM9.5 4.5h3v15h-3z"/><path d="m14.5 5.5 2.8-.8 3.6 14-2.8.8z"/>',
  user: '<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c1.1-3.6 3.7-5.4 7.5-5.4s6.4 1.8 7.5 5.4"/>',
  filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
  'chevron-left': '<path d="m14 6-6 6 6 6"/>',
  'chevron-right': '<path d="m10 6 6 6-6 6"/>',
  'chevron-down': '<path d="m6 10 6 6 6-6"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  repeat: '<path d="M17 3l3 3-3 3"/><path d="M4 11V9a3 3 0 0 1 3-3h13M7 21l-3-3 3-3"/><path d="M20 13v2a3 3 0 0 1-3 3H4"/>',
  sparkles: '<path d="m12 3 1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3ZM19 15l.7 2.3L22 18l-2.3.7L19 21l-.7-2.3L16 18l2.3-.7L19 15Z"/>',
  quote: '<path d="M9.5 6C6 7.5 4 10 4 13.2v4.3h6.2v-6.2H6.7c.2-1.7 1.2-2.8 3.3-3.6L9.5 6Zm10 0c-3.5 1.5-5.5 4-5.5 7.2v4.3h6.2v-6.2h-3.5c.2-1.7 1.2-2.8 3.3-3.6L19.5 6Z"/>',
  leaf: '<path d="M20 4C11 4 5 8.7 5 15c0 2.5 1.8 4.5 4.4 4.5C16 19.5 20 12.3 20 4Z"/><path d="M4 21 15 11"/>',
  feather: '<path d="M20.3 3.7c-3.8-.4-7.3.6-9.8 3.1-2.2 2.2-2.9 5.4-3.1 8.5L3.7 20l4.7-3.7c3.1-.2 6.3-.9 8.5-3.1 2.5-2.5 3.5-6 3.4-9.5Z"/><path d="m8.2 15.8 7.3-7.3"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/>',
  cpu: '<rect x="7" y="7" width="10" height="10" rx="2"/><rect x="10" y="10" width="4" height="4" rx=".7"/><path d="M9 4v3M15 4v3M9 17v3M15 17v3M4 9h3M4 15h3M17 9h3M17 15h3"/>',
  palette: '<path d="M12 21a9 9 0 1 1 9-9c0 2.7-2.4 3.6-4.4 3.6h-1.7a1.9 1.9 0 0 0-1.2 3.4c1 .7.6 2-1.7 2Z"/><circle cx="7.8" cy="11" r="1"/><circle cx="10" cy="7.5" r="1"/><circle cx="14" cy="7.5" r="1"/><circle cx="16.4" cy="11" r="1"/>',
  coffee: '<path d="M5 8h11v6.5A4.5 4.5 0 0 1 11.5 19h-2A4.5 4.5 0 0 1 5 14.5V8Z"/><path d="M16 9h1.8a3 3 0 0 1 0 6H16M7 3v2M10.5 3v2M14 3v2"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13"/><path d="M10 11v5M14 11v5"/>',
  'alert-circle': '<circle cx="12" cy="12" r="9"/><path d="M12 7v6M12 16.5v.1"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.1"/>',
  star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9L7.5 14 3 9.6l6.2-.9L12 3Z"/>',
  inbox: '<path d="M4 5h16l2 9v5H2v-5l2-9Z"/><path d="M2 14h5l1.5 3h7L17 14h5"/>',
  edit: '<path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3Z"/><path d="m13.5 7.5 3 3"/>',
  shield: '<path d="M12 3 20 6v6c0 4.3-3 7.7-8 9-5-1.3-8-4.7-8-9V6l8-3Z"/><path d="m9 12 2 2 4-4"/>',
  hand: '<path d="M8 12V5.5a1.5 1.5 0 0 1 3 0V11M11 11V4.5a1.5 1.5 0 0 1 3 0V11M14 11V6.5a1.5 1.5 0 0 1 3 0V13M17 12V9.5a1.5 1.5 0 0 1 3 0V15c0 3.5-2.8 6-6.5 6H12c-3.5 0-6.2-2.6-6.2-6.2V13a1.5 1.5 0 0 1 2.2-1.3"/>',
};

export function icon(name, options = {}) {
  const { size = 20, className = '' } = typeof options === 'number' ? { size: options } : options;
  const paths = ICON_PATHS[name] || ICON_PATHS.info;
  return `<svg class="icon ${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths}</svg>`;
}
