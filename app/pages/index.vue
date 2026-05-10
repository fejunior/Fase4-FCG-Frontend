<script setup lang="ts">
import { useAuthStore } from '~/stores/auth'

const api = useApi()
const auth = useAuthStore()
const toast = useToast()

const search = ref('')
const page = ref(1)
const pageSize = 12
const isSearching = ref(false)

const { data: gamesData, pending, refresh } = await useAsyncData(
  'games',
  () => search.value
    ? api.searchGames(search.value, page.value, pageSize)
    : api.getGames(page.value, pageSize),
  { watch: [page] }
)

const ownedIds = ref<Set<string>>(new Set())

async function loadOwnedGames() {
  if (!auth.isAuthenticated) return
  try {
    const result = await api.getUserGames()
    ownedIds.value = new Set(result.items.map((ug) => ug.gameId))
  } catch {
    // ignore - user may not have games yet
  }
}

onMounted(loadOwnedGames)

watch(() => auth.isAuthenticated, loadOwnedGames)

let searchTimer: ReturnType<typeof setTimeout>
function onSearch() {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    page.value = 1
    refresh()
  }, 400)
}

async function buyGame(gameId: string) {
  if (!auth.isAuthenticated) {
    navigateTo('/auth/login')
    return
  }
  try {
    await api.buyGame(gameId)
    ownedIds.value.add(gameId)
    toast.add({ title: 'Purchase successful!', description: 'Game added to your library.', color: 'success' })
  } catch (err: unknown) {
    const msg = (err as { data?: { message?: string } })?.data?.message ?? 'Purchase failed. Try again.'
    toast.add({ title: 'Error', description: msg, color: 'error' })
  }
}

const totalPages = computed(() => gamesData.value?.totalPages ?? 1)

useSeoMeta({ title: 'FIAP Cloud Games — Catalog' })
</script>

<template>
  <div class="max-w-7xl mx-auto px-4 py-8 space-y-8">
    <!-- Hero -->
    <div class="text-center space-y-3">
      <h1 class="text-4xl font-bold text-white">
        Game <span class="text-violet-400">Catalog</span>
      </h1>
      <p class="text-zinc-400 max-w-lg mx-auto">
        Discover and purchase your next favorite game. Powered by Elasticsearch fuzzy search.
      </p>
    </div>

    <!-- Search -->
    <div class="max-w-lg mx-auto">
      <UInput
        v-model="search"
        placeholder="Search games… (fuzzy search)"
        icon="i-lucide-search"
        size="lg"
        color="neutral"
        variant="outline"
        class="w-full"
        @input="onSearch"
        @keydown.enter="onSearch"
      />
    </div>

    <!-- Results info -->
    <div v-if="gamesData" class="flex items-center justify-between text-sm text-zinc-500">
      <span>{{ gamesData.totalCount }} game{{ gamesData.totalCount !== 1 ? 's' : '' }} found</span>
      <span v-if="search" class="text-violet-400">Searching: "{{ search }}"</span>
    </div>

    <!-- Loading -->
    <div v-if="pending" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      <USkeleton v-for="i in pageSize" :key="i" class="h-80 rounded-xl" />
    </div>

    <!-- Empty -->
    <div v-else-if="!gamesData?.items?.length" class="text-center py-20 text-zinc-500">
      <UIcon name="i-lucide-search-x" class="size-16 mx-auto mb-4 opacity-30" />
      <p class="text-lg">No games found{{ search ? ` for "${search}"` : '' }}</p>
    </div>

    <!-- Grid -->
    <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      <GameCard
        v-for="game in gamesData.items"
        :key="game.id"
        :game="game"
        :owned="ownedIds.has(game.id)"
        :on-buy="() => buyGame(game.id)"
      />
    </div>

    <!-- Pagination -->
    <div v-if="totalPages > 1" class="flex justify-center pt-4">
      <UPagination
        v-model:page="page"
        :total="gamesData?.totalCount ?? 0"
        :items-per-page="pageSize"
        @update:page="() => { isSearching = false; refresh() }"
      />
    </div>
  </div>
</template>
