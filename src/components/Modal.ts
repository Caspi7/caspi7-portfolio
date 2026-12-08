import { el, replaceChildren, type Child } from '../utils/dom'

export interface ModalOptions {
  title: string
  size?: 'standard' | 'large' | 'compact'
  onClose: () => void
  content: Child[]
}

export interface ModalInstance {
  element: HTMLElement
  body: HTMLElement
  close: () => void
  setContent: (...children: Child[]) => void
}

/**
 * Creates a Fluent modal dialog adhering to the Single-Close-Button Rule:
 * 21px title on left, single 28x28 close button on top-right, Esc & backdrop dismiss.
 */
export function createModal(options: ModalOptions): ModalInstance {
  const titleId = `modal-title-${Math.random().toString(36).slice(2, 8)}`
  const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null

  const closeBtn = el('button', {
    type: 'button',
    className: 'modal__close',
    text: '×',
    title: 'Close (Esc)',
    attrs: { 'aria-label': 'Close dialog' },
    on: { click: () => close() },
  })

  const header = el(
    'div',
    { className: 'modal__header' },
    el('h2', { id: titleId, className: 'modal__title', text: options.title }),
    closeBtn,
  )

  const body = el('div', { className: 'modal__body' }, ...options.content)

  const sizeClass =
    options.size === 'large'
      ? 'modal--large'
      : options.size === 'compact'
        ? 'modal--compact'
        : 'modal--standard'

  const dialog = el(
    'div',
    {
      className: `modal ${sizeClass}`,
      role: 'dialog',
      attrs: {
        'aria-modal': 'true',
        'aria-labelledby': titleId,
      },
      on: {
        click: (event) => event.stopPropagation(),
      },
    },
    header,
    body,
  )

  const backdrop = el(
    'div',
    {
      className: 'modal-backdrop',
      on: { click: () => close() },
    },
    dialog,
  )

  let closed = false

  function onKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      close()
    }
  }

  function close(): void {
    if (closed) return
    closed = true
    window.removeEventListener('keydown', onKeyDown, true)
    backdrop.remove()
    previousFocus?.focus()
    options.onClose()
  }

  window.addEventListener('keydown', onKeyDown, true)
  queueMicrotask(() => closeBtn.focus())

  return {
    element: backdrop,
    body,
    close,
    setContent: (...children: Child[]) => replaceChildren(body, ...children),
  }
}
