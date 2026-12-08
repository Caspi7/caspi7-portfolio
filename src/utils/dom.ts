export type Child = Node | string | number | null | undefined | false

export interface ElementOptions<K extends keyof HTMLElementTagNameMap> {
  className?: string
  id?: string
  text?: string
  title?: string
  role?: string
  tabIndex?: number
  hidden?: boolean
  disabled?: boolean
  type?: K extends 'button' ? 'button' | 'submit' | 'reset' : string
  href?: string
  target?: string
  rel?: string
  src?: string
  alt?: string
  placeholder?: string
  value?: string
  checked?: boolean
  attrs?: Record<string, string | number | boolean | null | undefined>
  dataset?: Record<string, string | undefined>
  on?: {
    [E in keyof HTMLElementEventMap]?: (event: HTMLElementEventMap[E]) => void
  }
}

/**
 * Safely creates an HTML element without raw HTML interpolation.
 */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  options?: ElementOptions<K> | null,
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)

  if (options) {
    if (options.className) node.className = options.className
    if (options.id) node.id = options.id
    if (options.text !== undefined) node.textContent = options.text
    if (options.title !== undefined) node.title = options.title
    if (options.role !== undefined) node.setAttribute('role', options.role)
    if (options.tabIndex !== undefined) node.tabIndex = options.tabIndex
    if (options.hidden !== undefined) node.hidden = options.hidden

    if ('disabled' in node && options.disabled !== undefined) {
      ;(node as HTMLButtonElement | HTMLInputElement).disabled = options.disabled
    }
    if ('type' in node && options.type !== undefined) {
      ;(node as HTMLButtonElement | HTMLInputElement).type = options.type
    }
    if (node instanceof HTMLAnchorElement) {
      if (options.href !== undefined) node.href = options.href
      if (options.target !== undefined) node.target = options.target
      if (options.rel !== undefined) node.rel = options.rel
    }
    if (node instanceof HTMLImageElement) {
      if (options.src !== undefined) node.src = options.src
      if (options.alt !== undefined) node.alt = options.alt
    }
    if (node instanceof HTMLInputElement) {
      if (options.placeholder !== undefined) node.placeholder = options.placeholder
      if (options.value !== undefined) node.value = options.value
      if (options.checked !== undefined) node.checked = options.checked
    }

    if (options.attrs) {
      for (const [key, val] of Object.entries(options.attrs)) {
        if (val === undefined || val === null || val === false) continue
        node.setAttribute(key, val === true ? '' : String(val))
      }
    }

    if (options.dataset) {
      for (const [key, val] of Object.entries(options.dataset)) {
        if (val !== undefined) node.dataset[key] = val
      }
    }

    if (options.on) {
      for (const [eventName, handler] of Object.entries(options.on)) {
        if (handler) {
          node.addEventListener(eventName, handler as EventListener)
        }
      }
    }
  }

  appendChildren(node, children)
  return node
}

export function appendChildren(parent: Node, children: Child[]): void {
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue
    if (typeof child === 'string' || typeof child === 'number') {
      parent.appendChild(document.createTextNode(String(child)))
    } else {
      parent.appendChild(child)
    }
  }
}

export function replaceChildren(parent: Element, ...children: Child[]): void {
  parent.replaceChildren()
  appendChildren(parent, children)
}

/**
 * Validates that an external URL uses http: or https: before attaching it to links or images.
 */
export function safeExternalUrl(url: string | null | undefined): string | null {
  if (!url) return null
  try {
    const parsed = new URL(url)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href
    }
    return null
  } catch {
    return null
  }
}

export function openExternalUrl(url: string | null | undefined): void {
  const safe = safeExternalUrl(url)
  if (!safe) return
  window.open(safe, '_blank', 'noopener,noreferrer')
}

export const SVG_NS = 'http://www.w3.org/2000/svg'

export function svgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs?: Record<string, string | number>,
  ...children: SVGElement[]
): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG_NS, tag)
  if (attrs) {
    for (const [key, val] of Object.entries(attrs)) {
      node.setAttribute(key, String(val))
    }
  }
  for (const child of children) {
    node.appendChild(child)
  }
  return node
}
