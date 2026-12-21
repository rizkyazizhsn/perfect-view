<script setup lang="ts">
import { ref } from 'vue'
import Viewport from './Viewport.vue'

const devices = [
  { name: 'Ponsel', width: 390, height: 844 },
  { name: 'Tablet', width: 768, height: 1024 },
  { name: 'Laptop', width: 1366, height: 768 },
  { name: 'Desktop', width: 1920, height: 1080 },
]
const address = ref(new URLSearchParams(location.hash.slice(1)).get('url') ?? '')
const target = ref('')
const error = ref('')
const revision = ref(0)
const zoom = ref(1)

function preview() {
  error.value = ''
  const value = address.value.trim()
  if (value) {
    let url: URL | undefined
    if (URL.canParse(value)) url = new URL(value)
    if (!url || !['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
      error.value = 'Gunakan URL lengkap dengan http:// atau https:// tanpa kredensial.'
      return
    }
    target.value = url.href
  } else {
    target.value = ''
  }
  revision.value++
}

preview()
</script>

<template>
  <header>
    <strong>Perfect View</strong>
    <form @submit.prevent="preview">
      <input v-model="address" aria-label="URL situs" placeholder="http://localhost:3000" spellcheck="false">
      <button type="submit">Pratinjau</button>
    </form>
    <button @click="address = ''; preview()">Demo</button>
    <select v-model="zoom" aria-label="Skala tampilan">
      <option :value="1">Muat lebar</option>
      <option :value="1.5">1,5×</option>
      <option :value="2">2×</option>
      <option :value="3">3×</option>
    </select>
  </header>
  <aside v-if="error" role="alert">{{ error }}</aside>
  <aside v-else-if="target">
    Jika situs memblokir iframe, <a :href="target" target="_blank" rel="noopener noreferrer">buka di tab baru</a>.
  </aside>
  <main>
    <div class="canvas" :style="{ width: zoom * 100 + '%' }">
      <Viewport v-for="device in devices" :key="device.name" v-bind="device"
        :src="target || '/demo.html'" :revision="revision" />
    </div>
  </main>
</template>

<style>
:root { font: 14px system-ui, sans-serif; color: #20304b; background: #edf1f6 }
* { box-sizing: border-box }
body { margin: 0 }
header, form { display: flex; align-items: center; gap: 10px }
header { flex-wrap: wrap; padding: 14px 2vw; background: white; border-bottom: 1px solid #ced6e1 }
strong { font-size: 18px; letter-spacing: -.6px; margin-right: 2vw }
form { flex: 1; min-width: 0 }
input, button, select { color: inherit; font: inherit; padding: 8px 12px; border: 1px solid #ced6e1; border-radius: 7px; background: white }
input { min-width: 0; flex: 1; background: #f5f7fa }
button, select { cursor: pointer }
button:hover, select:hover { border-color: #334fcc }
form button { background: #334fcc; color: white; border-color: transparent }
form button:hover { background: #23399c }
aside { padding: 12px 2vw 0; color: #576783 }
[role=alert] { color: #992238 }
main { overflow: auto }
.canvas { display: grid; grid-template-columns: 1fr 1.25fr 1.65fr 2fr; gap: 20px; min-width: 1060px; padding: 24px 2vw 48px }
@media (max-width: 700px) {
  form { order: 1; flex-basis: 100% }
  strong { margin-right: auto }
}
</style>
