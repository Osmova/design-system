<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useDesignSystem, type OdsToken } from '@osmova/quasar-design-system'

const props = defineProps<{
  token: OdsToken | string
  /** Render style: a color chip, a box (radius/shadow), or a plain value. */
  kind?: 'color' | 'box' | 'value'
}>()

const cssVar = computed(() => `var(${props.token})`)

// Some public tokens belong to one variant (shadcn role states) and a few are mix percentages, not colours:
// draw a chip only for a resolved colour and print anything else, so no swatch renders empty.
const ds = useDesignSystem()
const root = ref<HTMLElement | null>(null)
const resolved = ref('')
async function readToken() {
  await nextTick()
  if (root.value) resolved.value = getComputedStyle(root.value).getPropertyValue(props.token).trim()
}
onMounted(readToken)
watch([ds.variant, ds.resolvedMode, ds.shadcnBaseColor, ds.inkColor], readToken)
const isColor = computed(() => resolved.value !== '' && CSS.supports('color', resolved.value))
const kind = computed(() => props.kind ?? 'color')
const boxStyle = computed(() => {
  if (props.token.includes('radius')) {
    return {
      borderRadius: cssVar.value,
      background: 'linear-gradient(135deg, rgba(var(--ods-color-primary-rgb), 0.16), rgba(var(--ods-color-accent-rgb), 0.14)), var(--ods-surface-0)',
    }
  }

  if (props.token.includes('shadow') || props.token.includes('elevation')) {
    return {
      boxShadow: cssVar.value,
      background: 'linear-gradient(135deg, rgba(var(--ods-color-info-rgb), 0.16), rgba(var(--ods-color-primary-rgb), 0.08)), var(--ods-surface-0)',
    }
  }

  return {}
})
</script>

<template>
  <div ref="root" class="ods-card q-pa-sm column" style="gap: 0.5rem">
    <div
      v-if="kind === 'color' && isColor"
      class="swatch swatch--color"
      :style="{ background: cssVar }"
    />
    <div v-else-if="kind === 'color'" class="swatch swatch--value" data-test="qds-token-swatch-value">
      {{ resolved || 'Not set in this variant' }}
    </div>
    <div
      v-else-if="kind === 'box'"
      class="swatch swatch--box"
      :style="boxStyle"
    />
    <code class="token-name">{{ token }}</code>
  </div>
</template>

<style scoped>
.swatch {
  width: 100%;
  height: 3rem;
  border: 1px solid var(--ods-border);
}
.swatch--color {
  border-radius: var(--ods-radius-sm);
}
.swatch--box {
  background: var(--ods-surface-0);
}
.swatch--value {
  display: flex;
  align-items: center;
  justify-content: center;
  border-style: dashed;
  border-radius: var(--ods-radius-sm);
  font-size: 0.75rem;
  color: var(--ods-text-muted);
}
.token-name {
  font-size: 0.68rem;
  color: var(--ods-text-muted);
  overflow-wrap: anywhere;
  line-height: 1.25;
}
</style>
