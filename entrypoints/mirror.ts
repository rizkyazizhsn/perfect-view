import { browser } from 'wxt/browser'
import { listen, type MirrorEvent } from '../engines/sync/events'

export default defineUnlistedScript(() => {
  const origin = new URL(browser.runtime.getURL('/')).origin
  if (window.parent === window || window.parent !== window.top || location.ancestorOrigins[0] !== origin) return
  const scope = globalThis as typeof globalThis & { pvConnected?: boolean }
  if (scope.pvConnected) return
  // randomUUID is unavailable on ordinary HTTP sites, including LAN dev servers.
  const name = 'pv:' + crypto.getRandomValues(new Uint32Array(4)).join('-')
  const port = browser.runtime.connect({ name })
  scope.pvConnected = true
  const controller = new AbortController()
  let enabled: Partial<Record<MirrorEvent['kind'], boolean>> = {}
  const apply = listen(event => {
    if (enabled[event.kind]) port.postMessage(event)
  }, controller.signal)
  port.onMessage.addListener(message => {
    if (message === 'identify') window.parent.postMessage({ pv: name }, origin)
    else if (message.enabled) enabled = message.enabled
    else if (enabled[(message as MirrorEvent).kind]) apply(message)
  })
  port.onDisconnect.addListener(() => {
    controller.abort()
    scope.pvConnected = false
  })
})
