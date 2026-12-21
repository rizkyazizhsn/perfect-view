import { browser } from 'wxt/browser'

export default defineBackground(() => {
  browser.action.onClicked.addListener(async (tab) => {
    const workspace = new URL(browser.runtime.getURL('/workspace.html'))
    if (tab.url && /^https?:\/\//i.test(tab.url)) {
      workspace.hash = new URLSearchParams({ url: tab.url }).toString()
    }
    await browser.tabs.create({ url: workspace.href })
  })
})
