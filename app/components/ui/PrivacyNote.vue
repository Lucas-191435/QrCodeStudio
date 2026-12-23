<template>
  <!-- Para onde vão os dados preenchidos: aparece nos tipos com senha ou dados pessoais. -->
  <p class="flex items-start gap-2 text-xs text-ink-3">
    <AppIcon
      name="shield"
      class="mt-px size-4"
    />
    <span><slot /></span>
  </p>
</template>
