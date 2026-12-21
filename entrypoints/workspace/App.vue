<script setup lang="ts">
const sourceUrl = new URLSearchParams(location.hash.slice(1)).get('url')
</script>

<template>
  <main>
    <h1>Perfect View</h1>
    <p v-if="sourceUrl">Tab sumber</p>
    <code v-if="sourceUrl">{{ sourceUrl }}</code>
    <p v-else>Buka situs HTTP atau HTTPS, lalu klik ikon Perfect View untuk mengirim URL ke sini.</p>
  </main>
</template>

<style>
:root {
  color-scheme: light dark;
  font: 1rem/1.5 system-ui, sans-serif;
}

main {
  max-width: 44rem;
  margin: 12vh auto;
  padding: 1.5rem;
}

code {
  display: block;
  overflow-wrap: anywhere;
  padding: 1rem;
  border: 1px solid color-mix(in srgb, currentColor 20%, transparent);
  border-radius: 0.5rem;
}
</style>
