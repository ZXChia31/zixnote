<script setup>
import { MAX_CONTENT_CODE_POINTS, MAX_TITLE_CODE_POINTS } from '../../shared/noteRules.js'

const formatNumber = new Intl.NumberFormat('en')
</script>

<template>
  <main>
    <h1>Zixnote</h1>
    <p>This development scaffold is ready for note storage and editing to be added.</p>
    <p class="note-limits">
      Planned note limits are {{ formatNumber.format(MAX_TITLE_CODE_POINTS) }} Unicode code
      points for a title and {{ formatNumber.format(MAX_CONTENT_CODE_POINTS) }} for content.
    </p>
  </main>
</template>
