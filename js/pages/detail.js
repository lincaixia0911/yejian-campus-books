/**
 * 图书详情页：根据 ?id=xxx 动态展示一本书。
 * 同一份 book.html 承载全部书目，通过“我的书房”完成跨页面换书闭环。
 */

import { icon } from '../components/icons.js';
import { renderBookCard } from '../components/BookCard.js';
import { renderEmpty } from '../components/EmptyState.js';
import { Modal } from '../components/Modal.js';
import { toast } from '../components/Toast.js';
import { escapeHTML, getQueryParam, revealIn } from '../utils.js';
import {
  addRequest,
  getActiveRequestForBook,
  getAllBooks,
  getCategories,
  getOfferableBooks,
  isFavorite,
} from '../store.js';

let detailRoot;
let exchangeModal;

function setTitle(book) {
  document.title = book ? `《${book.title}》｜页间` : '没有找到这本书｜页间';
}

function renderLoading() {
  detailRoot.setAttribute('aria-busy', 'true');
  detailRoot.innerHTML = `
    <div class="detail-loading" aria-live="polite" aria-label="正在翻阅书目">
      <div class="skeleton detail-skeleton__cover"></div>
      <div class="detail-skeleton__content">
        <div class="skeleton skeleton--line skeleton--short"></div>
        <div class="skeleton skeleton--line skeleton--headline"></div>
        <div class="skeleton skeleton--line"></div>
        <div class="skeleton skeleton--line skeleton--medium"></div>
        <div class="detail-skeleton__facts">
          <div class="skeleton skeleton--fact"></div>
          <div class="skeleton skeleton--fact"></div>
          <div class="skeleton skeleton--fact"></div>
          <div class="skeleton skeleton--fact"></div>
        </div>
        <div class="skeleton skeleton--line skeleton--medium"></div>
      </div>
    </div>
  `;
}

function renderNotFound(message = '书架翻了一圈，也没有找到这本书。') {
  setTitle(null);
  detailRoot.setAttribute('aria-busy', 'false');
  detailRoot.innerHTML = `
    <div class="detail-empty">
      ${renderEmpty({
        title: '这本书好像不在书架上',
        text: message,
        actionLabel: '回到书库',
        actionHref: 'books.html',
      })}
    </div>
  `;
}

function exchangeAction(book) {
  const activeRequest = getActiveRequestForBook(book.id);

  if (book.isUserCreated) {
    return `
      <div class="detail-action-stack">
        <div class="notice notice--soft">${icon('book-open', { size: 18 })} 这是你发布的书，不需要再申请交换。</div>
        <a class="btn btn--primary btn--large" href="profile.html#published">去我的书房管理</a>
      </div>
    `;
  }

  if (!book.available) {
    return `
      <div class="detail-action-stack">
        <button class="btn btn--large btn--disabled" type="button" disabled>${icon('check', { size: 18 })} ${escapeHTML(book.statusLabel || '已换出')}</button>
        <p class="detail-action-note">这本书已经找到了下一位读者。去书库看看，还会有新的书等你。</p>
      </div>
    `;
  }

  if (activeRequest) {
    return `
      <div class="detail-action-stack">
        <a class="btn btn--primary btn--large" id="exchange-cta" href="profile.html#requests">${icon('clock', { size: 18 })} 已申请 · 去书房查看</a>
        <p class="detail-action-note">申请已经保存在“我的书房”，线下完成交换后记得去标记哦。</p>
      </div>
    `;
  }

  return `
    <div class="detail-action-stack">
      <button class="btn btn--primary btn--large" id="exchange-cta" type="button" data-exchange-trigger>
        ${icon('repeat', { size: 18 })} 申请换书
      </button>
      <p class="detail-action-note">换书免费：用你发布的一本书，交换这本书。</p>
    </div>
  `;
}

function detailTemplate(book, category, similar) {
  const cover = book.cover || `assets/covers/${book.id}.svg`;
  const tags = (book.tags || []).map((tag) => `<span class="tag"># ${escapeHTML(tag)}</span>`).join('');
  const categoryAccent = category?.accent || '#275542';
  const categorySoft = category?.soft || '#E5E8DB';
  const condition = escapeHTML(book.condition || '书况待定');

  return `
    <nav class="breadcrumbs" aria-label="面包屑导航">
      <a href="index.html">首页</a>
      <span aria-hidden="true">/</span>
      <a href="books.html">书库</a>
      <span aria-hidden="true">/</span>
      <a href="books.html?category=${encodeURIComponent(book.categorySlug || '')}">${escapeHTML(book.category)}</a>
      <span aria-hidden="true">/</span>
      <span aria-current="page">${escapeHTML(book.title)}</span>
    </nav>

    <article class="detail-grid">
      <aside class="detail-cover-col" data-reveal>
        <div class="detail-cover-frame">
          <img class="detail-cover" src="${escapeHTML(cover)}" alt="《${escapeHTML(book.title)}》封面" width="420" height="580">
          ${book.available ? '' : `<div class="detail-cover__stamp">${escapeHTML(book.statusLabel || '已换出')}</div>`}
          <button
            type="button"
            class="favorite-button favorite-button--detail js-favorite ${isFavorite(book.id) ? 'is-active' : ''}"
            data-favorite-id="${escapeHTML(book.id)}"
            data-book-title="${escapeHTML(book.title)}"
            aria-pressed="${isFavorite(book.id) ? 'true' : 'false'}"
            aria-label="${isFavorite(book.id) ? '取消收藏' : '收藏'}《${escapeHTML(book.title)}》"
          >${icon('heart', { size: 20 })}<span class="js-favorite-label">${isFavorite(book.id) ? '已收藏' : '收藏'}</span></button>
        </div>
        <div class="detail-condition-card">
          <span class="detail-condition-card__label">当前书况</span>
          <strong>${condition}</strong>
          <p>${escapeHTML(book.note || '书况以线下见面时双方确认为准。')}</p>
        </div>
      </aside>

      <div class="detail-info" data-reveal>
        <div class="detail-kicker">
          <a href="books.html?category=${encodeURIComponent(book.categorySlug || '')}" style="--cat-accent:${escapeHTML(categoryAccent)};--cat-soft:${escapeHTML(categorySoft)}">${escapeHTML(book.category)}</a>
          <span class="detail-kicker__condition">${condition}</span>
          ${book.isUserCreated ? '<span class="detail-kicker__mine">我的发布</span>' : ''}
        </div>

        <h1 class="detail-title">${escapeHTML(book.title)}</h1>
        <p class="detail-author">${escapeHTML(book.author)} <span>著</span></p>
        <p class="detail-summary">${escapeHTML(book.summary || '')}</p>

        <div class="detail-tags">${tags}</div>

        <div class="owner-card">
          <span class="owner-card__avatar">${escapeHTML((book.owner || '书').slice(0, 1))}</span>
          <div class="owner-card__copy">
            <p>${escapeHTML(book.owner || '页间同学')}</p>
            <small>${escapeHTML(book.ownerNote || '校园换书人')} · 交换点：${escapeHTML(book.location || '待约定')}</small>
          </div>
          <span class="owner-card__badge">${icon('leaf', { size: 15 })} 书页流转中</span>
        </div>

        ${exchangeAction(book)}

        <dl class="detail-facts">
          <div><dt>出版社</dt><dd>${escapeHTML(book.publisher || '—')}</dd></div>
          <div><dt>出版年份</dt><dd>${book.year ? `${book.year} 年` : '—'}</dd></div>
          <div><dt>页数</dt><dd>${book.pages ? `${book.pages} 页` : '—'}</dd></div>
          <div><dt>想换人数</dt><dd>${Number(book.heat) || 0} 人</dd></div>
        </dl>

        <section class="detail-section">
          <p class="eyebrow">A NOTE FROM THE OWNER</p>
          <h2>书主留下的纸条</h2>
          <blockquote class="owner-note">“${escapeHTML(book.note || '希望你也会喜欢这本书。')}”</blockquote>
        </section>

        <section class="detail-section detail-section--rules">
          <p class="eyebrow">HOW IT WORKS</p>
          <h2>一次以书换书的约定</h2>
          <ol class="detail-rules">
            <li><span>01</span><p>先发布一本自己的书，让它进入书库。</p></li>
            <li><span>02</span><p>在这里发起申请，写一句话给书主。</p></li>
            <li><span>03</span><p>约在图书馆北门、一饭门口或湖畔长廊见面。</p></li>
            <li><span>04</span><p>线下交换完成后，在“我的书房”标记完成。</p></li>
          </ol>
        </section>
      </div>
    </article>

    <section class="similar-section" aria-labelledby="similar-title">
      <div class="section-head section-head--compact">
        <div>
          <p class="eyebrow">BECAUSE YOU LOOKED AT THIS</p>
          <h2 id="similar-title">下一本相遇</h2>
        </div>
        <a class="text-link" href="books.html?category=${encodeURIComponent(book.categorySlug || '')}">更多${escapeHTML(book.category)}书 ${icon('arrow-right', { size: 17 })}</a>
      </div>
      ${similar.length
        ? `<div class="featured-grid similar-grid">${similar.map((item, index) => renderBookCard(item, { index })).join('')}</div>`
        : '<p class="similar-empty">这个书架暂时只有这一本书，去书库看看其他书架吧。</p>'}
    </section>
  `;
}

function updateRequestedState() {
  const cta = document.querySelector('#exchange-cta');
  if (cta) {
    cta.outerHTML = `<a class="btn btn--primary btn--large" id="exchange-cta" href="profile.html#requests">${icon('clock', { size: 18 })} 已申请 · 去书房查看</a>`;
  }
  const note = document.querySelector('.detail-action-note');
  if (note) note.textContent = '申请已经保存在“我的书房”，线下完成交换后记得去标记哦。';
}

function openExchange(book) {
  const openNoOffer = () => {
    exchangeModal.open({
      title: '先放一本书上书架吧',
      eyebrow: 'ONE BOOK IN, ONE BOOK OUT',
      body: `
        <div class="exchange-empty">
          <span class="exchange-empty__icon">${icon('books', { size: 34 })}</span>
          <p>换书前，需要先发布一本你自己的书。它会成为这次交换的“邀请函”。</p>
          <small>发布之后回到这里，就可以用另一本书来交换《${escapeHTML(book.title)}》。</small>
        </div>
      `,
      actions: [
        { label: '先看看别的', value: 'cancel' },
        {
          label: '去发布一本书',
          variant: 'primary',
          onClick() {
            window.location.href = 'publish.html';
          },
        },
      ],
    });
  };

  const openForm = (offers) => {
    const options = offers.map((item) => `
      <option value="${escapeHTML(item.id)}">《${escapeHTML(item.title)}》 · ${escapeHTML(item.condition)} · ${escapeHTML(item.location)}</option>
    `).join('');

    exchangeModal.open({
      title: `想用哪本书交换《${escapeHTML(book.title)}》？`,
      eyebrow: 'MAKE AN OFFER',
      body: `
        <form class="exchange-form" id="exchange-form">
          <div class="form-field">
            <label for="offer-select">我的交换书</label>
            <select class="form-select" id="offer-select" name="offeredBookId" required>
              <option value="" disabled selected>选择一本自己发布的书</option>
              ${options}
            </select>
            <p class="form-hint">只显示还没被换出、也没有正在进行中的交换的书。</p>
          </div>
          <div class="form-field">
            <label for="exchange-note">给书主的一句话 <span>选填</span></label>
            <textarea class="form-control" id="exchange-note" name="note" rows="3" maxlength="120" placeholder="比如：我也很喜欢这本书，想用一本同类型的书和你交换。"></textarea>
          </div>
          <p class="form-hint form-hint--quiet">提交后申请会保存在本机“我的书房”，线下完成交换后可以回来标记完成。</p>
        </form>
      `,
      actions: [
        { label: '先不申请', value: 'cancel' },
        {
          label: '提交换书申请',
          variant: 'primary',
          async onClick(modal) {
            const form = modal.dialog.querySelector('#exchange-form');
            const offeredBookId = form?.querySelector('#offer-select')?.value;
            const note = form?.querySelector('#exchange-note')?.value?.trim() || '';
            if (!offeredBookId) {
              modal.setError('请先选择一本你的书作为交换。');
              return false;
            }
            try {
              await addRequest({ bookId: book.id, offeredBookId, note });
              modal.close('sent');
              updateRequestedState();
              toast.success('换书申请已保存，去“我的书房”看进度。', { duration: 3200 });
              return false;
            } catch (error) {
              modal.setError(error?.message || '申请没有提交成功。');
              return false;
            }
          },
        },
      ],
    });
  };

  getOfferableBooks()
    .then((offers) => {
      if (!offers.length) openNoOffer();
      else openForm(offers);
    })
    .catch((error) => {
      console.error('[yejian] 读取可交换书目失败', error);
      toast.error(error?.message || '读取你的书架失败，请稍后再试。');
    });
}

export async function init() {
  detailRoot = document.querySelector('#detail-root');
  exchangeModal = new Modal();

  const id = getQueryParam('id');
  if (!detailRoot) return;
  if (!id) {
    renderNotFound('链接里缺少图书编号。回到书库重新选一本吧。');
    return;
  }

  renderLoading();
  try {
    const [categories, books] = await Promise.all([getCategories(), getAllBooks()]);
    const book = books.find((item) => item.id === id);
    if (!book) {
      renderNotFound();
      return;
    }

    const category = categories.find((item) => item.slug === book.categorySlug);
    const sameShelf = books.filter((item) => item.id !== book.id && item.categorySlug === book.categorySlug && item.available);
    const otherShelf = books.filter((item) => item.id !== book.id && item.categorySlug !== book.categorySlug && item.available);
    const similar = [...sameShelf, ...otherShelf].slice(0, 3);

    setTitle(book);
    detailRoot.innerHTML = detailTemplate(book, category, similar);
    detailRoot.setAttribute('aria-busy', 'false');
    revealIn(detailRoot);

    detailRoot.querySelector('[data-exchange-trigger]')?.addEventListener('click', () => openExchange(book));
  } catch (error) {
    console.error('[yejian] 详情页加载失败', error);
    renderNotFound(error?.message || '这本书暂时没有加载出来，请刷新后再试。');
    toast.error(error?.message || '详情页加载失败，请刷新重试。');
  }
}
