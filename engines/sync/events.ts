type Match = { css: string; label?: string }
type Target = Match[]

export type MirrorEvent =
  | { kind: 'scroll'; target: Target; x: number; y: number; primary: boolean }
  | { kind: 'click'; target: Target; open?: boolean; toggle?: string }
  | { kind: 'input'; target: Target; value: string; commit: boolean }

function visible(node: Element): node is HTMLElement {
  return node instanceof HTMLElement && !!node.getClientRects().length &&
    !node.closest('[inert], [aria-disabled="true"], [data-pv-ignore]') &&
    !node.matches(':disabled') && getComputedStyle(node).visibility === 'visible'
}

function caption(node: HTMLElement) {
  const value = node instanceof HTMLInputElement || node instanceof HTMLTextAreaElement
    ? node.labels?.[0]?.textContent : node.textContent
  return value?.trim().replace(/\s+/g, ' ')
}

function find(target: Target) {
  for (const { css, label } of target) {
    let match: HTMLElement | undefined
    for (const node of document.querySelectorAll(css)) {
      if (!visible(node) || (label && caption(node) !== label)) continue
      if (match) {
        match = undefined
        break
      }
      match = node
    }
    if (match) return match
  }
}

function identify(node: HTMLElement, scroll = false) {
  const target: Target = []
  if (!visible(node)) return target
  const tag = node.localName
  const add = (match: Match) => {
    if (find([match]) === node) target.push(match)
  }
  for (const attr of ['data-testid', 'name', 'aria-label', 'placeholder', 'id', 'aria-controls']) {
    const key = node.getAttribute(attr)
    if (key) add({ css: tag + '[' + attr + '="' + CSS.escape(key) + '"]' })
  }
  const css = tag + (node.role ? '[role="' + CSS.escape(node.role) + '"]' : '')
  if (!scroll) {
    const label = caption(node)
    if (label && label.length <= 160) add({ css, label })
    if (!target.length && node instanceof HTMLInputElement && node.type === 'email') {
      add({ css: 'input[type="email"]' })
    } else if (!target.length && !label && node.matches('textarea, input, summary, [role="tab"]')) {
      add({ css })
    }
    return target
  }

  // Only scroll may fall back to a structural path. Never guess where to type or click.
  if (!target.length && (tag !== 'div' || node.role)) add({ css })
  if (!target.length) {
    const path: string[] = []
    for (let el: Element | null = node; el && el !== document.body; el = el.parentElement) {
      let index = 1
      for (let sibling = el.previousElementSibling; sibling; sibling = sibling.previousElementSibling) {
        if (sibling.localName === el.localName) index++
      }
      path.unshift(el.localName + ':nth-of-type(' + index + ')')
    }
    if (path.length) add({ css: 'body > ' + path.join(' > ') })
  }
  return target
}

function primaryPanel(node: Element) {
  return node.clientWidth >= innerWidth * 0.5 && node.clientHeight >= innerHeight * 0.5
}

function scrollTarget(event: Extract<MirrorEvent, { kind: 'scroll' }>) {
  const root = document.scrollingElement
  const panel = find(event.target)
  if (panel && (panel.scrollHeight > panel.clientHeight || panel.scrollWidth > panel.clientWidth)) return panel
  if (!event.primary) return
  if (root && (root.scrollHeight > root.clientHeight || root.scrollWidth > root.clientWidth)) return root
  // A mobile page may scroll the document while desktop scrolls a full-height main panel.
  const panels = Array.from(document.querySelectorAll('main, [role="main"], section, div'))
    .filter(el => primaryPanel(el) && el.scrollHeight > el.clientHeight &&
      /auto|scroll/.test(getComputedStyle(el).overflowY) && visible(el))
  if (panels.length === 1) return panels[0]
}

const controls = 'summary, [role="tab"], button[aria-haspopup], button[aria-expanded], button[aria-pressed], button[data-pv-sync]'
const labeledButton = 'button[type="button"][aria-label]'

function toggleLabel(node: HTMLElement) {
  const label = node.getAttribute('aria-label')?.trim().toLowerCase()
  if (label && /^(show|hide|tampilkan|sembunyikan) (password|kata sandi)$|^(pause|resume|jeda|lanjutkan) .*(animation|animasi)$/.test(label)) {
    return label
  }
}

function safeControl(node: HTMLElement) {
  if (node.closest('button[type=submit], button[type=reset], a, input, label, [contenteditable]')) return false
  if (node instanceof HTMLButtonElement && node.form && node.type !== 'button') return false
  return node.matches(controls) || (node.matches(labeledButton) && !!toggleLabel(node))
}

function canReplay(node: HTMLElement, toggle?: string) {
  // A peer may already have a different toggle state or a locally entered secret.
  if (!safeControl(node) || toggleLabel(node) !== toggle) return false
  if (!toggle || !/^(show|tampilkan) /.test(toggle)) return true
  const scope = node.closest('form') ?? document
  const passwords = scope.querySelectorAll<HTMLInputElement>('input[type=password]')
  return passwords.length === 1 && passwords[0]?.value === ''
}

function editable(node: HTMLElement): node is HTMLInputElement | HTMLTextAreaElement {
  if (!(node instanceof HTMLTextAreaElement || (node instanceof HTMLInputElement &&
    ['text', 'search', 'email'].includes(node.type))) || node.readOnly) return false
  const hint = [node.name, node.id, node.placeholder, node.ariaLabel, node.autocomplete,
    node.inputMode, ...Array.from(node.labels ?? [], label => label.textContent)].join(' ')
  return !/pass|sandi|otp|one.time|pin\b|token|secret|card|cc-|cvv|cvc|kartu|verifi|kode|numeric|password/i.test(hint)
    && (node.type === 'email' || node.autocomplete === 'username' ||
      !node.form?.querySelector('input[type=password], input[autocomplete~="current-password"], input[autocomplete~="new-password"]'))
}

export function listen(send: (event: MirrorEvent) => void, signal: AbortSignal) {
  const options = { capture: true, signal }
  const positions = new WeakMap<Element, [number, number]>()
  const queued = new Set<HTMLElement>()
  let tick = 0
  signal.addEventListener('abort', () => cancelAnimationFrame(tick))

  document.addEventListener('scroll', event => {
    const node = event.target === document ? document.scrollingElement : event.target
    if (!(node instanceof HTMLElement)) return
    queued.add(node)
    if (tick) return
    tick = requestAnimationFrame(() => {
      tick = 0
      for (const el of queued) {
        const last = positions.get(el)
        positions.delete(el)
        if (last && last[0] === el.scrollLeft && last[1] === el.scrollTop) continue
        const root = el === document.scrollingElement
        const target = root ? [] : identify(el, true)
        if (!root && !target.length) continue
        const x = el.scrollLeft / Math.max(1, el.scrollWidth - el.clientWidth)
        const y = el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight)
        send({ kind: 'scroll', target, x, y, primary: root || primaryPanel(el) })
      }
      queued.clear()
    })
  }, options)

  document.addEventListener('click', event => {
    if (!event.isTrusted || event.button || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey ||
      !(event.target instanceof Element)) return
    const node = event.target.closest<HTMLElement>(controls + ', ' + labeledButton)
    if (!node || !safeControl(node)) return
    const target = identify(node)
    if (!target.length) return
    const details = node.closest('details')
    const open = node.matches('summary') && details ? !details.open : undefined
    send({ kind: 'click', target, open, toggle: toggleLabel(node) })
  }, options)

  function capture(event: Event) {
    const node = event.target
    if (!event.isTrusted || (event instanceof InputEvent && event.isComposing) ||
      !(node instanceof HTMLElement) || !editable(node) || node.value.length > 32768) return
    const target = identify(node)
    if (target.length) send({ kind: 'input', target, value: node.value, commit: event.type === 'change' })
  }
  for (const type of ['input', 'change', 'compositionend']) document.addEventListener(type, capture, options)

  return (event: MirrorEvent) => {
    const node = event.kind === 'scroll' ? scrollTarget(event) : find(event.target)
    if (!(node instanceof HTMLElement)) return
    if (event.kind === 'scroll') {
      queued.delete(node)
      node.scrollTo({ left: event.x * (node.scrollWidth - node.clientWidth),
        top: event.y * (node.scrollHeight - node.clientHeight), behavior: 'instant' })
      positions.set(node, [node.scrollLeft, node.scrollTop])
    } else if (event.kind === 'click' && canReplay(node, event.toggle)) {
      if (event.open !== undefined && node.closest('details')?.open === event.open) return
      node.click()
    } else if (event.kind === 'input' && editable(node)) {
      if (node.value !== event.value) {
        const proto = node instanceof HTMLInputElement ? HTMLInputElement.prototype : HTMLTextAreaElement.prototype
        Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(node, event.value)
        node.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }))
      }
      if (event.commit) node.dispatchEvent(new Event('change', { bubbles: true }))
    }
  }
}
