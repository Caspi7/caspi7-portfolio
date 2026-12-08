import { svgEl } from '../utils/dom'

export type IconName =
  | 'refresh'
  | 'drive'
  | 'folder'
  | 'release'
  | 'cancel'
  | 'theme'
  | 'more'
  | 'help'
  | 'search'
  | 'clear'
  | 'repo'
  | 'code'
  | 'external'
  | 'download'
  | 'copy'
  | 'check'
  | 'info'
  | 'star'
  | 'grid'
  | 'list'
  | 'arrowUp'
  | 'arrowDown'
  | 'layers'

export interface IconOptions {
  className?: string
  row?: boolean
  folder?: boolean
}

function buildPaths(name: IconName): SVGElement[] {
  switch (name) {
    case 'refresh':
      return [
        svgEl('path', { d: 'M13.5 8a5.5 5.5 0 1 1-1.35-3.6' }),
        svgEl('path', { d: 'M13.5 2.5v3h-3' }),
      ]
    case 'drive':
      return [
        svgEl('rect', { x: 2.2, y: 4.2, width: 11.6, height: 7.6, rx: 1.6 }),
        svgEl('path', { d: 'M2.2 8.5h11.6' }),
        svgEl('circle', { cx: 11.4, cy: 10.2, r: 0.7, fill: 'currentColor', stroke: 'none' }),
      ]
    case 'folder':
      return [
        svgEl('path', {
          d: 'M2.2 4.5c0-.8.65-1.45 1.45-1.45h2.75l1.25 1.45h4.7c.8 0 1.45.65 1.45 1.45v5.6c0 .8-.65 1.45-1.45 1.45H3.65c-.8 0-1.45-.65-1.45-1.45V4.5z',
        }),
      ]
    case 'release':
      return [
        svgEl('path', { d: 'M8 2.2l5 2.6v6.4L8 13.8l-5-2.6V4.8L8 2.2z' }),
        svgEl('path', { d: 'M3.1 4.9L8 7.5l4.9-2.6' }),
        svgEl('path', { d: 'M8 7.5v6.3' }),
      ]
    case 'cancel':
      return [
        svgEl('circle', { cx: 8, cy: 8, r: 5.8 }),
        svgEl('path', { d: 'M5.8 5.8l4.4 4.4M10.2 5.8l-4.4 4.4' }),
      ]
    case 'theme':
      return [
        svgEl('path', {
          d: 'M10.8 10.7A4.9 4.9 0 0 1 5.3 5.2a5.2 5.2 0 1 0 7.7 5.5 4.8 4.8 0 0 1-2.2 0z',
        }),
        svgEl('path', { d: 'M11.6 3.2v1.6M10.8 4h1.6' }),
      ]
    case 'more':
      return [
        svgEl('circle', { cx: 4, cy: 8, r: 1, fill: 'currentColor', stroke: 'none' }),
        svgEl('circle', { cx: 8, cy: 8, r: 1, fill: 'currentColor', stroke: 'none' }),
        svgEl('circle', { cx: 12, cy: 8, r: 1, fill: 'currentColor', stroke: 'none' }),
      ]
    case 'help':
      return [
        svgEl('circle', { cx: 8, cy: 8, r: 5.8 }),
        svgEl('path', { d: 'M6.3 6.2a1.75 1.75 0 0 1 3.35.65c0 1.05-1.65 1.35-1.65 2.35' }),
        svgEl('circle', { cx: 8, cy: 11.4, r: 0.65, fill: 'currentColor', stroke: 'none' }),
      ]
    case 'search':
      return [
        svgEl('circle', { cx: 7.1, cy: 7.1, r: 4.3 }),
        svgEl('path', { d: 'M10.3 10.3L13.5 13.5' }),
      ]
    case 'clear':
      return [
        svgEl('path', { d: 'M4.5 4.5l7 7M11.5 4.5l-7 7' }),
      ]
    case 'repo':
      return [
        svgEl('path', { d: 'M4 2.5h7.2c.7 0 1.3.6 1.3 1.3v9.7H5.3c-.7 0-1.3-.6-1.3-1.3V2.5z' }),
        svgEl('path', { d: 'M4 10.8h8.5' }),
        svgEl('path', { d: 'M6.4 5.2h4M6.4 7.5h2.6' }),
      ]
    case 'code':
      return [
        svgEl('path', { d: 'M5.6 5.2L2.8 8l2.8 2.8' }),
        svgEl('path', { d: 'M10.4 5.2L13.2 8l-2.8 2.8' }),
        svgEl('path', { d: 'M9 3.6L7 12.4' }),
      ]
    case 'external':
      return [
        svgEl('path', { d: 'M9.5 2.5h4v4' }),
        svgEl('path', { d: 'M7.5 8.5l6-6' }),
        svgEl('path', { d: 'M12.5 9.2v3.1c0 .7-.5 1.2-1.2 1.2H3.7c-.7 0-1.2-.5-1.2-1.2V4.7c0-.7.5-1.2 1.2-1.2h3.1' }),
      ]
    case 'download':
      return [
        svgEl('path', { d: 'M8 2.6v7.4' }),
        svgEl('path', { d: 'M5.2 7.4L8 10.2l2.8-2.8' }),
        svgEl('path', { d: 'M3 11.8v1.3c0 .4.3.7.7.7h8.6c.4 0 .7-.3.7-.7v-1.3' }),
      ]
    case 'copy':
      return [
        svgEl('rect', { x: 5.5, y: 5.5, width: 7.5, height: 7.5, rx: 1.3 }),
        svgEl('path', { d: 'M10.5 5.5V4.2c0-.7-.6-1.2-1.2-1.2H4.2C3.5 3 3 3.5 3 4.2v5.1c0 .7.5 1.2 1.2 1.2h1.3' }),
      ]
    case 'check':
      return [
        svgEl('path', { d: 'M3.5 8.4l3 3 6-6.4' }),
      ]
    case 'info':
      return [
        svgEl('circle', { cx: 8, cy: 8, r: 5.8 }),
        svgEl('path', { d: 'M8 7.4v4.1' }),
        svgEl('circle', { cx: 8, cy: 4.9, r: 0.65, fill: 'currentColor', stroke: 'none' }),
      ]
    case 'star':
      return [
        svgEl('path', {
          d: 'M8 2.3l1.75 3.55 3.9.57-2.82 2.75.67 3.88L8 11.22l-3.5 1.83.67-3.88L2.35 6.42l3.9-.57L8 2.3z',
        }),
      ]
    case 'grid':
      return [
        svgEl('rect', { x: 2.5, y: 2.5, width: 4.5, height: 4.5, rx: 1 }),
        svgEl('rect', { x: 9, y: 2.5, width: 4.5, height: 4.5, rx: 1 }),
        svgEl('rect', { x: 2.5, y: 9, width: 4.5, height: 4.5, rx: 1 }),
        svgEl('rect', { x: 9, y: 9, width: 4.5, height: 4.5, rx: 1 }),
      ]
    case 'list':
      return [
        svgEl('path', { d: 'M5.5 4h8M5.5 8h8M5.5 12h8' }),
        svgEl('circle', { cx: 3, cy: 4, r: 0.75, fill: 'currentColor', stroke: 'none' }),
        svgEl('circle', { cx: 3, cy: 8, r: 0.75, fill: 'currentColor', stroke: 'none' }),
        svgEl('circle', { cx: 3, cy: 12, r: 0.75, fill: 'currentColor', stroke: 'none' }),
      ]
    case 'arrowUp':
      return [
        svgEl('path', { d: 'M8 13V3.5' }),
        svgEl('path', { d: 'M4.5 6.8L8 3.3l3.5 3.5' }),
      ]
    case 'arrowDown':
      return [
        svgEl('path', { d: 'M8 3v9.5' }),
        svgEl('path', { d: 'M4.5 9.2L8 12.7l3.5-3.5' }),
      ]
    case 'layers':
      return [
        svgEl('path', { d: 'M8 2.4l5.4 2.8L8 8 2.6 5.2 8 2.4z' }),
        svgEl('path', { d: 'M2.6 8.1L8 10.9l5.4-2.8' }),
        svgEl('path', { d: 'M2.6 10.9L8 13.7l5.4-2.8' }),
      ]
  }
}

/**
 * Creates a crisp 16x16 viewBox Fluent UI geometric SVG icon.
 */
export function createIcon(name: IconName, options?: IconOptions): SVGSVGElement {
  const classes = ['ui-icon']
  if (options?.row) classes.push('ui-icon--row')
  if (options?.folder || name === 'folder') classes.push('ui-icon--folder')
  if (options?.className) classes.push(options.className)

  return svgEl(
    'svg',
    {
      viewBox: '0 0 16 16',
      class: classes.join(' '),
      'aria-hidden': 'true',
      focusable: 'false',
    },
    ...buildPaths(name),
  )
}

/**
 * Creates the File Inventory-inspired 256x256 squircle app brand logo.
 */
export function createBrandLogoSvg(className = 'nav-brand__logo'): SVGSVGElement {
  return svgEl(
    'svg',
    {
      viewBox: '0 0 256 256',
      width: 24,
      height: 24,
      class: className,
      'aria-hidden': 'true',
      focusable: 'false',
    },
    svgEl('rect', { x: 12, y: 12, width: 232, height: 232, rx: 54, fill: '#10334c' }),
    svgEl('rect', {
      x: 14,
      y: 14,
      width: 228,
      height: 228,
      rx: 52,
      fill: 'none',
      stroke: '#1e4d6e',
      'stroke-width': 2,
    }),
    svgEl('path', {
      d: 'M52 84 C52 72.954 60.954 64 72 64 L106 64 C112.5 64 118.4 67.1 122 72.3 L127.5 80 L184 80 C195.046 80 204 88.954 204 100 L204 172 C204 183.046 195.046 192 184 192 L72 192 C60.954 192 52 183.046 52 172 Z',
      fill: '#5fc4e9',
    }),
    svgEl('path', {
      d: 'M52 104 C52 95.163 59.163 88 68 88 L188 88 C196.837 88 204 95.163 204 104 L204 112 C204 103.163 196.837 96 188 96 L68 96 C59.163 96 52 103.163 52 112 Z',
      fill: '#e6f7ff',
      opacity: 0.85,
    }),
    svgEl('rect', { x: 74, y: 118, width: 66, height: 10, rx: 5, fill: '#10334c', opacity: 0.28 }),
    svgEl('rect', { x: 74, y: 138, width: 48, height: 10, rx: 5, fill: '#10334c', opacity: 0.22 }),
    svgEl('rect', { x: 74, y: 158, width: 76, height: 10, rx: 5, fill: '#10334c', opacity: 0.18 }),
    svgEl('path', {
      d: 'M150 56 L194 56 C199.523 56 204 60.477 204 66 L204 134 L172 114 L140 134 L140 66 C140 60.477 144.477 56 150 56 Z',
      fill: '#ffd373',
      stroke: '#10334c',
      'stroke-width': 8,
      'stroke-linejoin': 'round',
    }),
    svgEl('circle', { cx: 172, cy: 84, r: 9, fill: '#10334c' }),
  )
}
