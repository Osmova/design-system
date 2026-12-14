<script setup lang="ts">
defineProps<{ code: string, label?: string }>()
</script>

<template>
  <figure class="code-block">
    <figcaption v-if="label" class="code-block__label">{{ label }}</figcaption>
    <pre class="code-block__pre"><code>{{ code }}</code></pre>
  </figure>
</template>

<style scoped>
.code-block {
  margin: 0;
  min-width: 0;
}

.code-block__label {
  margin-block-end: var(--ods-space-xs);
  color: var(--ods-text-muted);
  font-size: 0.75rem;
}

.code-block__pre {
  margin: 0;
  padding: var(--ods-space-sm) var(--ods-space-md);
  overflow-x: auto;
  border: 1px solid var(--ods-chrome-border-soft);
  border-radius: var(--ods-radius-md);
  background: var(--ods-surface-1);
  color: var(--ods-text);
  font-family: var(--ods-font-family-mono, ui-monospace, monospace);
  font-size: 0.8125rem;
  line-height: 1.6;
}
</style>
