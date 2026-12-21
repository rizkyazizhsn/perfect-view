import { browser } from 'wxt/browser'
import { onUnmounted, reactive, ref, watch, type Ref } from 'vue'
import type { MirrorEvent } from './events'

type Port = ReturnType<typeof browser.runtime.connect>

export function useMirror(target: Ref<string>, revision: Ref<number>) {
  const active = ref(!target.value)
  const kinds = reactive({ scroll: true, click: true, input: true })
  const muted = reactive(new Set<string>())
  const connected = reactive(new Set<string>())
  const warning = ref('')
  const ports = new Map<string, Port>()
  const pending = new Map<string, Port>()
  const currentOrigin = () => target.value ? new URL(target.value).origin : location.origin
  const allowed = (name: string) => active.value && !muted.has(name)

  function update() {
    for (const [name, port] of ports) {
      port.postMessage({ enabled: allowed(name) ? { ...kinds } : {} })
    }
  }
  watch([active, kinds, muted], update, { flush: 'sync' })

  function identify(event: MessageEvent) {
    if (event.origin !== currentOrigin()) return
    const port = pending.get(event.data?.pv)
    if (!port) return
    const frame = Array.from(document.querySelectorAll('iframe')).find(f => f.contentWindow === event.source)
    if (!frame) return
    pending.delete(port.name)
    const name = frame.title
    ports.get(name)?.disconnect()
    ports.set(name, port)
    connected.add(name)
    port.onMessage.addListener((event: MirrorEvent) => {
      if (!allowed(name) || ports.get(name) !== port || !kinds[event.kind]) return
      for (const [peer, destination] of ports) {
        if (peer !== name && allowed(peer)) destination.postMessage(event)
      }
    })
    update()
  }

  function connect(port: Port) {
    if (!port.name.startsWith('pv:') || port.sender?.id !== browser.runtime.id ||
      port.sender.origin !== currentOrigin()) return
    pending.set(port.name, port)
    port.onDisconnect.addListener(() => {
      pending.delete(port.name)
      for (const [name, peer] of ports) {
        if (peer === port) {
          ports.delete(name)
          connected.delete(name)
        }
      }
    })
    port.postMessage('identify')
  }

  function clear() {
    for (const port of ports.values()) port.disconnect()
    ports.clear()
    pending.clear()
    connected.clear()
  }
  browser.runtime.onConnect.addListener(connect)
  window.addEventListener('message', identify)
  watch(revision, () => {
    clear()
    warning.value = ''
    active.value = !target.value
  }, { flush: 'sync' })
  onUnmounted(() => {
    browser.runtime.onConnect.removeListener(connect)
    window.removeEventListener('message', identify)
    clear()
  })

  async function inject() {
    if (!active.value || !target.value) return
    const version = revision.value
    try {
      const tab = await browser.tabs.getCurrent()
      if (tab?.id === undefined || version !== revision.value) return
      const frames = await browser.webNavigation.getAllFrames({ tabId: tab.id })
      const frameIds = frames?.filter(frame => frame.parentFrameId === 0 &&
        new URL(frame.url).origin === currentOrigin()).map(frame => frame.frameId)
      if (!frameIds?.length || version !== revision.value || !active.value) return
      await browser.scripting.executeScript({
        target: { tabId: tab.id, frameIds },
        files: ['/mirror.js'],
      })
    } catch (error) {
      console.warn('Perfect View', error)
      if (version === revision.value) warning.value = 'Periksa izin situs dan apakah halaman mengizinkan iframe.'
    }
  }

  async function toggle() {
    warning.value = ''
    if (active.value || !target.value) {
      active.value = !active.value
      return
    }
    const url = new URL(target.value)
    const version = revision.value
    try {
      const granted = await browser.permissions.request({ origins: [url.protocol + '//' + url.hostname + '/*'] })
      if (version !== revision.value) return
      if (granted) {
        active.value = true
        await inject()
        return
      }
    } catch { /* Host tidak didukung Chrome. */ }
    warning.value = 'Sinkronisasi memerlukan izin akses situs ini.'
  }
  return { active, kinds, muted, connected, warning, toggle, inject }
}
