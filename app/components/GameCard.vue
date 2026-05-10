<script setup lang="ts">
import type { GameDto } from '~/composables/useApi'

const props = defineProps<{
  game: GameDto
  owned?: boolean
  onBuy?: () => void
}>()

const price = computed(() =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(props.game.price)
)

const releaseYear = computed(() =>
  new Date(props.game.releaseDate).getFullYear()
)

const placeholder = computed(() =>
  `https://placehold.co/400x225/1e1b4b/a78bfa?text=${encodeURIComponent(props.game.name)}`
)
</script>

<template>
  <UCard class="group flex flex-col overflow-hidden bg-zinc-900 border-zinc-800 hover:border-violet-500/50 transition-colors h-full">
    <template #header>
      <div class="relative overflow-hidden -mx-4 -mt-4 h-44">
        <img
          :src="game.imageUrl || placeholder"
          :alt="game.name"
          class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          @error="($event.target as HTMLImageElement).src = placeholder"
        />
        <div class="absolute inset-0 bg-gradient-to-t from-zinc-900/80 to-transparent" />
        <UBadge
          v-if="owned"
          label="Owned"
          color="success"
          variant="subtle"
          class="absolute top-2 right-2"
          icon="i-lucide-check-circle"
        />
      </div>
    </template>

    <div class="flex flex-col gap-2 flex-1 pt-1">
      <div class="flex items-start justify-between gap-2">
        <h3 class="font-semibold text-white leading-tight line-clamp-2">{{ game.name }}</h3>
        <span class="text-violet-400 font-bold whitespace-nowrap text-sm">{{ price }}</span>
      </div>

      <p class="text-zinc-400 text-sm line-clamp-2 flex-1">{{ game.description }}</p>

      <div class="flex items-center gap-2 text-xs text-zinc-500 flex-wrap">
        <UBadge :label="game.genre" color="neutral" variant="subtle" size="xs" />
        <span>{{ game.developer }}</span>
        <span>{{ releaseYear }}</span>
      </div>

      <div v-if="game.tags?.length" class="flex flex-wrap gap-1">
        <UBadge
          v-for="tag in game.tags.slice(0, 3)"
          :key="tag"
          :label="tag"
          color="primary"
          variant="soft"
          size="xs"
        />
      </div>
    </div>

    <template #footer>
      <UButton
        v-if="!owned && onBuy"
        label="Buy Now"
        icon="i-lucide-shopping-cart"
        color="primary"
        block
        @click="onBuy"
      />
      <UButton
        v-else-if="owned"
        label="In Library"
        icon="i-lucide-check"
        color="success"
        variant="soft"
        block
        disabled
      />
    </template>
  </UCard>
</template>
