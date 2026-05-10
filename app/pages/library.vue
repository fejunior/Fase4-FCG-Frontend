<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const api = useApi()
const toast = useToast()

const { data, pending, error } = await useAsyncData('library', () => api.getUserGames())

const search = ref('')

const filtered = computed(() => {
  if (!data.value?.items) return []
  const q = search.value.toLowerCase()
  if (!q) return data.value.items
  return data.value.items.filter(
    (ug) =>
      ug.game.name.toLowerCase().includes(q) ||
      ug.game.genre.toLowerCase().includes(q) ||
      ug.game.developer.toLowerCase().includes(q)
  )
})

useSeoMeta({ title: 'My Library — FCG' })
</script>

<template>
  <div class="max-w-7xl mx-auto px-4 py-8 space-y-8">
    <div class="flex items-center justify-between flex-wrap gap-4">
      <div>
        <h1 class="text-3xl font-bold text-white">My <span class="text-violet-400">Library</span></h1>
        <p class="text-zinc-400 mt-1">{{ data?.totalCount ?? 0 }} game{{ data?.totalCount !== 1 ? 's' : '' }} purchased</p>
      </div>
      <UInput
        v-model="search"
        placeholder="Filter your library…"
        icon="i-lucide-search"
        class="w-60"
        color="neutral"
      />
    </div>

    <div v-if="pending" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      <USkeleton v-for="i in 8" :key="i" class="h-80 rounded-xl" />
    </div>

    <UAlert
      v-else-if="error"
      title="Failed to load library"
      :description="error.message"
      color="error"
      icon="i-lucide-alert-triangle"
    />

    <div v-else-if="!filtered.length" class="text-center py-20 text-zinc-500">
      <UIcon name="i-lucide-library" class="size-16 mx-auto mb-4 opacity-30" />
      <p class="text-lg">
        {{ search ? `No games matching "${search}"` : "Your library is empty" }}
      </p>
      <UButton v-if="!search" to="/" label="Browse Catalog" color="primary" class="mt-4" />
    </div>

    <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      <div v-for="ug in filtered" :key="ug.gameId" class="flex flex-col gap-1">
        <GameCard :game="ug.game" :owned="true" />
        <p class="text-xs text-zinc-600 text-center">
          Purchased {{ new Date(ug.purchaseDate).toLocaleDateString('pt-BR') }}
        </p>
      </div>
    </div>
  </div>
</template>
