import { defineConfig } from 'wxt'

export default defineConfig({
  modules: ['@wxt-dev/module-vue'],
  manifestVersion: 3,
  manifest: {
    name: 'Perfect View',
    action: { default_title: 'Buka Perfect View' },
    permissions: ['activeTab', 'scripting', 'webNavigation'],
    optional_host_permissions: ['http://*/*', 'https://*/*'],
  },
})
