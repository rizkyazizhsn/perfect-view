<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'

const props = defineProps<{
  name: string
  width: number
  height: number
  src: string
  revision: number
  active: boolean
  connected: boolean
  muted: boolean
}>()
defineEmits(['loaded', 'mute'])
const rotated = ref(false)
const width = computed(() => rotated.value ? props.height : props.width)
const height = computed(() => rotated.value ? props.width : props.height)
const screen = ref<HTMLDivElement>()
const available = ref(0)
const scale = computed(() => available.value / width.value)
const observer = new ResizeObserver(([entry]) => {
  if (entry) available.value = entry.contentRect.width
})
onMounted(() => {
  if (screen.value) observer.observe(screen.value)
})
onUnmounted(() => observer.disconnect())
</script>

<template>
  <section>
    <div class="caption">
      <div>{{ name }}<small>{{ width }} × {{ height }}</small></div>
      <button :aria-label="'Putar ' + name" title="Putar layar" @click="rotated = !rotated">↻</button>
    </div>
    <label v-if="active">
      <input type="checkbox" :checked="!muted" @change="$emit('mute')">
      {{ muted ? 'Terpisah' : connected ? 'Sinkron' : 'Belum terhubung' }}
    </label>
    <div ref="screen" class="screen" :style="{ height: height * scale + 'px' }">
      <iframe @load="$emit('loaded')" :key="revision" :title="name" :src="src" :width="width" :height="height"
        sandbox="allow-scripts allow-same-origin allow-forms" referrerpolicy="no-referrer"
        :style="{ transform: 'scale(' + scale + ')' }" />
    </div>
  </section>
</template>

<style scoped>
label { display: flex; align-items: center; gap: 4px; font-size: 12px; margin-bottom: 10px; cursor: pointer; accent-color: #334fcc }
label input { flex: none }
section { min-width: 0 }
.caption { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; font-weight: 600 }
small { display: block; font-weight: 400; color: #576783; font-variant-numeric: tabular-nums }
button { background: transparent; border-color: transparent; font-size: 20px; padding: 4px 8px }
.screen { overflow: hidden; background: white; outline: 1px solid #ced6e1; box-shadow: 0 4px 12px #20304b0d }
iframe { display: block; border: 0; transform-origin: top left }
</style>
