<script setup lang="ts">
import { ref } from 'vue'
import { ppBell, ppCheck, ppFolder, ppGear, ppHeart, ppPlus, ppStar, ppTag, ppUser } from 'quasar-extras-svg-icons/phosphor-icons-v2'

const chipSelected = ref(true)
const chipVisible = ref(true)
const fieldValue = ref(64)
</script>

<template>
  <q-card class="catalog-card q-pa-lg">
    <div class="text-h6 qds-display q-mb-md">Buttons, icons &amp; content primitives</div>
    <div class="catalog-grid catalog-grid--three">
      <div class="catalog-demo" data-catalog-sample="QBtn">
        <div class="catalog-label">QBtn</div>
        <div class="row items-center q-gutter-sm">
          <q-btn unelevated color="primary" label="Primary" no-caps />
          <q-btn outline color="primary" label="Outline" no-caps />
          <q-btn flat color="primary" label="Flat" no-caps />
          <q-btn round unelevated color="primary" :icon="ppPlus" aria-label="Add" />
          <q-btn unelevated color="primary" label="Loading" loading no-caps />
          <q-btn unelevated label="Disabled" disable no-caps />
        </div>
      </div>

      <div class="catalog-demo" data-catalog-sample="QIcon">
        <div class="catalog-label">QIcon</div>
        <div class="row items-center q-gutter-md">
          <q-icon :name="ppStar" size="1rem" />
          <q-icon :name="ppHeart" size="1.5rem" color="negative" />
          <q-icon :name="ppCheck" size="1.75rem" color="positive" />
          <q-icon :name="ppGear" size="2rem" color="primary" />
        </div>
      </div>

      <div class="catalog-demo" data-catalog-sample="QBadge">
        <div class="catalog-label">QBadge</div>
        <div class="row items-center q-gutter-md">
          <q-badge color="primary" label="New" />
          <q-badge color="positive" label="Live" />
          <q-badge outline color="warning" label="Draft" />
          <q-btn flat round :icon="ppBell" aria-label="Notifications, 3 unread">
            <q-badge floating color="negative" rounded>3</q-badge>
          </q-btn>
        </div>
      </div>

      <div class="catalog-demo" data-catalog-sample="QChip">
        <div class="catalog-label">QChip</div>
        <div class="row items-center">
          <q-chip :icon="ppTag" label="Tag" />
          <q-chip v-model:selected="chipSelected" clickable color="primary" text-color="white" label="Selected" />
          <q-chip v-if="chipVisible" v-model="chipVisible" removable label="Removable" />
          <q-chip outline color="primary" label="Outline" />
        </div>
      </div>

      <div class="catalog-demo" data-catalog-sample="QCard">
        <div class="catalog-label">QCard</div>
        <q-card flat bordered>
          <q-card-section>
            <div class="text-subtitle1 qds-text-strong">Release notes</div>
            <div class="qds-text-muted">Tokens, surfaces and component overrides.</div>
          </q-card-section>
          <q-separator />
          <q-card-actions align="right">
            <q-btn flat no-caps label="Later" />
            <q-btn flat no-caps color="primary" label="Read" />
          </q-card-actions>
        </q-card>
      </div>

      <div class="catalog-demo" data-catalog-sample="QList">
        <div class="catalog-label">QList</div>
        <q-list bordered separator role="none" class="catalog-panel">
          <q-item clickable>
            <q-item-section avatar><q-icon :name="ppUser" /></q-item-section>
            <q-item-section>
              <q-item-label>Profile</q-item-label>
              <q-item-label caption>Name and avatar</q-item-label>
            </q-item-section>
          </q-item>
          <q-item clickable active>
            <q-item-section avatar><q-icon :name="ppFolder" /></q-item-section>
            <q-item-section>
              <q-item-label>Library</q-item-label>
              <q-item-label caption>Active item</q-item-label>
            </q-item-section>
          </q-item>
        </q-list>
      </div>

      <div class="catalog-demo" data-catalog-sample="QField">
        <div class="catalog-label">QField</div>
        <q-field outlined label="Custom control" stack-label hint="QField wraps any control">
          <template #control>
            <q-slider v-model="fieldValue" class="q-mt-sm" :min="0" :max="100" aria-label="Field slider" />
          </template>
        </q-field>
      </div>
    </div>
  </q-card>
</template>
