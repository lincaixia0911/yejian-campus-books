/**
 * 可复用的原生 <dialog> 弹窗组件。
 * 换书申请、发布成功、确认完成/取消等流程都使用它。
 */

import { icon } from './icons.js';
import { escapeHTML } from '../utils.js';

export class Modal {
  constructor() {
    this.dialog = document.createElement('dialog');
    this.dialog.className = 'modal';
    this.dialog.innerHTML = `
      <div class="modal__panel">
        <header class="modal__head">
          <div class="modal__titles">
            <p class="eyebrow modal__eyebrow"></p>
            <h2 class="modal__title" id="modal-title"></h2>
          </div>
          <button type="button" class="icon-button modal__close" aria-label="关闭弹窗">${icon('close', { size: 20 })}</button>
        </header>
        <div class="modal__body"></div>
        <div class="modal__error" role="alert" hidden></div>
        <footer class="modal__actions"></footer>
      </div>
    `;
    this.dialog.setAttribute('aria-labelledby', 'modal-title');
    this.eyebrowEl = this.dialog.querySelector('.modal__eyebrow');
    this.titleEl = this.dialog.querySelector('.modal__title');
    this.bodyEl = this.dialog.querySelector('.modal__body');
    this.errorEl = this.dialog.querySelector('.modal__error');
    this.actionsEl = this.dialog.querySelector('.modal__actions');
    this._onClose = null;
    this._result = 'dismiss';

    this.dialog.querySelector('.modal__close').addEventListener('click', () => this.close('dismiss'));
    this.dialog.addEventListener('click', (event) => {
      if (event.target === this.dialog) this.close('dismiss');
    });
    this.dialog.addEventListener('close', () => {
      const callback = this._onClose;
      const result = this._result;
      this._onClose = null;
      this._result = 'dismiss';
      if (typeof callback === 'function') callback(result);
    });

    document.body.appendChild(this.dialog);
  }

  setError(message) {
    this.errorEl.textContent = message || '';
    this.errorEl.hidden = !message;
  }

  open({ title, eyebrow = '', body = '', actions = [], onClose = null, className = '' } = {}) {
    if (this.dialog.open) this.close('dismiss');
    this.eyebrowEl.textContent = eyebrow;
    this.eyebrowEl.hidden = !eyebrow;
    this.titleEl.textContent = title || '';
    this.bodyEl.innerHTML = body;
    this.setError('');
    this.dialog.className = `modal ${className}`.trim();
    this._onClose = onClose;
    this._result = 'dismiss';

    this.actionsEl.innerHTML = '';
    actions.forEach((action, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `btn ${action.variant === 'primary' ? 'btn--primary' : action.variant === 'danger' ? 'btn--danger' : 'btn--ghost'}`;
      button.dataset.modalAction = String(index);
      button.textContent = action.label;
      button.addEventListener('click', async () => {
        if (button.disabled) return;
        button.disabled = true;
        try {
          const result = action.onClick ? await action.onClick(this) : undefined;
          if (result === false) {
            button.disabled = false;
            return;
          }
          this.close(result ?? action.value ?? 'close');
        } catch (error) {
          console.error('[yejian] 弹窗操作失败', error);
          this.setError(error?.message || '操作没有成功，请再试一次。');
          button.disabled = false;
        }
      });
      this.actionsEl.appendChild(button);
    });
    this.actionsEl.hidden = actions.length === 0;
    this.dialog.showModal();

    const focusTarget =
      this.dialog.querySelector('[autofocus]') ||
      this.bodyEl.querySelector('select, input, textarea, button') ||
      this.dialog.querySelector('.modal__close');
    if (focusTarget) window.setTimeout(() => focusTarget.focus(), 30);
    return this;
  }

  close(result = 'dismiss') {
    if (!this.dialog.open) return;
    this._result = result;
    this.dialog.close();
  }
}

/**
 * 简易确认框：返回 Promise，只有点击主按钮才 resolve(true)。
 */
export function confirmAction({ title, eyebrow = '请确认', message, confirmLabel = '确认', cancelLabel = '再想想', danger = false }) {
  return new Promise((resolve) => {
    const modal = new Modal();
    modal.open({
      title,
      eyebrow,
      body: `<p class="modal__message">${escapeHTML(message || '')}</p>`,
      onClose: (result) => {
        modal.dialog.remove();
        resolve(result === 'confirm');
      },
      actions: [
        { label: cancelLabel, value: 'cancel' },
        {
          label: confirmLabel,
          variant: danger ? 'danger' : 'primary',
          value: 'confirm',
        },
      ],
    });
  });
}
