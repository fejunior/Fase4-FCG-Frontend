<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'
import type { CreateGameDto, GameDto } from '~/composables/useApi'
import { useAuthStore } from '~/stores/auth'

definePageMeta({ middleware: 'admin', layout: false })

const api = useApi()
const auth = useAuthStore()
const router = useRouter()
const toast = useToast()

const page = ref(1)
const pageSize = 12
const search = ref('')
const genreFilter = ref('All genres')
const modalOpen = ref(false)
const editingGame = ref<GameDto | null>(null)
const saving = ref(false)
const deleting = ref<string | null>(null)
const deleteConfirm = ref<GameDto | null>(null)
const deleteModalOpen = ref(false)
const reindexing = ref(false)

const { data: summary, pending: summaryPending, refresh: refreshSummary } = await useAsyncData(
  'admin-summary',
  () => api.getAdminSummary()
)

const { data: gamesData, pending: gamesPending, refresh: refreshGames } = await useAsyncData(
  'admin-games',
  () => search.value.trim()
    ? api.searchGames(search.value.trim(), page.value, pageSize)
    : api.getGames(page.value, pageSize),
  { watch: [page] }
)

const emptyForm = (): CreateGameDto => ({
  name: '',
  description: '',
  price: 0,
  genre: '',
  imageUrl: '',
  developer: '',
  releaseDate: new Date().toISOString().split('T')[0]!,
  tags: [],
  metadata: {}
})

const form = reactive<CreateGameDto>(emptyForm())
const tagsInput = ref('')
let searchTimer: ReturnType<typeof setTimeout> | undefined

const navItems = computed<NavigationMenuItem[]>(() => [
  { label: 'Dashboard', icon: 'i-lucide-layout-dashboard', to: '/admin' },
  { label: 'Catalog', icon: 'i-lucide-gamepad-2', to: '/' },
  { label: 'Library', icon: 'i-lucide-library', to: '/library' },
  { label: 'API docs', icon: 'i-lucide-route', to: '/docs', target: '_blank' }
])

const genreItems = computed(() => [
  'All genres',
  ...(summary.value?.genres.map((item) => item.genre) ?? [])
])

const filteredGames = computed(() => {
  const items = gamesData.value?.items ?? []
  if (genreFilter.value === 'All genres') return items
  return items.filter((game) => game.genre === genreFilter.value)
})

const searchStatus = computed(() => summary.value?.searchStatus)
const searchStatusColor = computed(() => {
  if (!searchStatus.value?.enabled) return 'neutral'
  return searchStatus.value.available ? 'success' : 'error'
})

const metricCards = computed(() => [
  {
    label: 'Games',
    value: summary.value?.totalGames ?? 0,
    icon: 'i-lucide-gamepad-2',
    color: 'primary'
  },
  {
    label: 'Genres',
    value: summary.value?.totalGenres ?? 0,
    icon: 'i-lucide-tags',
    color: 'info'
  },
  {
    label: 'Avg. price',
    value: formatCurrency(summary.value?.averagePrice ?? 0),
    icon: 'i-lucide-badge-dollar-sign',
    color: 'success'
  },
  {
    label: 'Indexed',
    value: searchStatus.value?.indexedCount ?? 0,
    icon: 'i-lucide-search-check',
    color: searchStatus.value?.available ? 'success' : 'warning'
  }
])

watch(deleteConfirm, (value) => {
  deleteModalOpen.value = !!value
})

function scheduleSearch() {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    page.value = 1
    refreshGames()
  }, 300)
}

function openCreate() {
  editingGame.value = null
  Object.assign(form, emptyForm())
  tagsInput.value = ''
  modalOpen.value = true
}

function openEdit(game: GameDto) {
  editingGame.value = game
  Object.assign(form, {
    name: game.name,
    description: game.description,
    price: game.price,
    genre: game.genre,
    imageUrl: game.imageUrl,
    developer: game.developer,
    releaseDate: game.releaseDate.split('T')[0],
    tags: [...(game.tags ?? [])],
    metadata: { ...(game.metadata ?? {}) }
  })
  tagsInput.value = (game.tags ?? []).join(', ')
  modalOpen.value = true
}

async function refreshAdminData() {
  await Promise.all([refreshGames(), refreshSummary()])
}

async function saveGame() {
  saving.value = true
  try {
    form.tags = tagsInput.value
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean)

    if (editingGame.value) {
      await api.updateGame(editingGame.value.id, form)
      toast.add({ title: 'Game updated', color: 'success', icon: 'i-lucide-check' })
    } else {
      await api.createGame(form)
      toast.add({ title: 'Game created', color: 'success', icon: 'i-lucide-check' })
    }

    modalOpen.value = false
    await refreshAdminData()
  } catch (err: unknown) {
    const msg = (err as { data?: { message?: string } })?.data?.message ?? 'Save failed.'
    toast.add({ title: 'Error', description: msg, color: 'error', icon: 'i-lucide-circle-alert' })
  } finally {
    saving.value = false
  }
}

async function confirmDelete() {
  if (!deleteConfirm.value) return
  deleting.value = deleteConfirm.value.id
  try {
    await api.deleteGame(deleteConfirm.value.id)
    toast.add({ title: 'Game deleted', color: 'success', icon: 'i-lucide-check' })
    deleteConfirm.value = null
    await refreshAdminData()
  } catch (err: unknown) {
    const msg = (err as { data?: { message?: string } })?.data?.message ?? 'Delete failed.'
    toast.add({ title: 'Error', description: msg, color: 'error', icon: 'i-lucide-circle-alert' })
  } finally {
    deleting.value = null
  }
}

async function reindexSearch() {
  reindexing.value = true
  try {
    const result = await api.reindexSearch()
    toast.add({
      title: 'Search reindexed',
      description: `${result.indexedCount}/${result.databaseCount} games indexed`,
      color: result.failedCount ? 'warning' : 'success',
      icon: result.failedCount ? 'i-lucide-triangle-alert' : 'i-lucide-check'
    })
    await refreshAdminData()
  } catch (err: unknown) {
    const msg = (err as { data?: { message?: string } })?.data?.message ?? 'Reindex failed.'
    toast.add({ title: 'Error', description: msg, color: 'error', icon: 'i-lucide-circle-alert' })
  } finally {
    reindexing.value = false
  }
}

function logout() {
  auth.logout()
  router.push('/auth/login')
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)
}

function formatYear(value: string) {
  return new Date(value).getFullYear()
}

function placeholder(game: GameDto) {
  return `https://placehold.co/320x180/18181b/e4e4e7?text=${encodeURIComponent(game.name)}`
}

useSeoMeta({ title: 'Admin - FCG' })
</script>

<template>
  <UDashboardGroup storage="localStorage" storage-key="fcg-admin">
    <UDashboardSidebar collapsible resizable>
      <template #header="{ collapsed }">
        <div class="flex items-center gap-2 px-2">
          <UIcon name="i-lucide-shield" class="size-5 text-primary" />
          <span v-if="!collapsed" class="font-semibold text-default">FCG Admin</span>
        </div>
      </template>

      <template #default="{ collapsed }">
        <UNavigationMenu
          :items="navItems"
          orientation="vertical"
          :ui="{ link: collapsed ? 'justify-center' : undefined }"
        />
      </template>

      <template #footer="{ collapsed }">
        <UButton
          :icon="collapsed ? 'i-lucide-log-out' : 'i-lucide-log-out'"
          :label="collapsed ? undefined : 'Logout'"
          color="neutral"
          variant="ghost"
          block
          @click="logout"
        />
      </template>
    </UDashboardSidebar>

    <UDashboardPanel id="admin-catalog">
      <template #header>
        <UDashboardNavbar title="Catalog operations">
          <template #right>
            <UBadge
              :color="searchStatusColor"
              variant="subtle"
              :label="searchStatus?.available ? 'OpenSearch online' : searchStatus?.enabled ? 'OpenSearch offline' : 'Fallback search'"
            />
            <UButton
              label="Reindex"
              icon="i-lucide-refresh-cw"
              color="neutral"
              variant="outline"
              :loading="reindexing"
              @click="reindexSearch"
            />
            <UButton label="Add game" icon="i-lucide-plus" color="primary" @click="openCreate" />
          </template>
        </UDashboardNavbar>

        <UDashboardToolbar>
          <template #left>
            <UInput
              v-model="search"
              icon="i-lucide-search"
              placeholder="Search games"
              class="w-72"
              @input="scheduleSearch"
              @keydown.enter="refreshGames"
            />
            <USelect v-model="genreFilter" :items="genreItems" class="w-44" />
          </template>
          <template #right>
            <span class="text-sm text-muted">
              {{ gamesData?.searchProvider ?? 'Catalog' }}
            </span>
          </template>
        </UDashboardToolbar>
      </template>

      <template #body>
        <div class="space-y-6">
          <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <UCard
              v-for="card in metricCards"
              :key="card.label"
              :ui="{ root: 'rounded-lg', body: 'p-4' }"
            >
              <div class="flex items-start justify-between gap-3">
                <div>
                  <p class="text-sm text-muted">{{ card.label }}</p>
                  <p class="mt-2 text-2xl font-semibold text-default">{{ card.value }}</p>
                </div>
                <UButton :icon="card.icon" :color="card.color" variant="subtle" square />
              </div>
            </UCard>
          </div>

          <div class="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_320px] gap-4">
            <UCard :ui="{ root: 'rounded-lg', body: 'p-0' }">
              <template #header>
                <div class="flex items-center justify-between gap-3">
                  <div>
                    <h2 class="text-base font-semibold text-default">Games</h2>
                    <p class="text-sm text-muted">
                      {{ gamesData?.totalCount ?? 0 }} records
                    </p>
                  </div>
                  <UButton
                    icon="i-lucide-rotate-cw"
                    color="neutral"
                    variant="ghost"
                    :loading="gamesPending"
                    @click="refreshAdminData"
                  />
                </div>
              </template>

              <div v-if="gamesPending" class="p-4 space-y-3">
                <USkeleton v-for="i in 8" :key="i" class="h-12 rounded" />
              </div>

              <div v-else-if="!filteredGames.length" class="py-16 text-center text-muted">
                <UIcon name="i-lucide-search-x" class="size-12 mx-auto mb-3 opacity-40" />
                <p>No games found</p>
              </div>

              <div v-else class="overflow-x-auto">
                <table class="w-full text-sm">
                  <thead>
                    <tr class="border-b border-muted text-left text-muted">
                      <th class="py-3 px-4 font-medium">Game</th>
                      <th class="py-3 px-4 font-medium hidden md:table-cell">Genre</th>
                      <th class="py-3 px-4 font-medium hidden lg:table-cell">Developer</th>
                      <th class="py-3 px-4 font-medium hidden xl:table-cell">Year</th>
                      <th class="py-3 px-4 font-medium text-right">Price</th>
                      <th class="py-3 px-4 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr
                      v-for="game in filteredGames"
                      :key="game.id"
                      class="border-b border-muted/60 hover:bg-elevated/60 transition-colors"
                    >
                      <td class="py-3 px-4">
                        <div class="flex items-center gap-3 min-w-56">
                          <img
                            :src="game.imageUrl || placeholder(game)"
                            :alt="game.name"
                            class="size-11 rounded-md object-cover"
                            @error="($event.target as HTMLImageElement).src = placeholder(game)"
                          />
                          <div class="min-w-0">
                            <p class="font-medium text-default truncate">{{ game.name }}</p>
                            <p class="text-xs text-muted truncate">{{ game.id }}</p>
                          </div>
                        </div>
                      </td>
                      <td class="py-3 px-4 hidden md:table-cell">
                        <UBadge :label="game.genre" color="neutral" variant="subtle" size="xs" />
                      </td>
                      <td class="py-3 px-4 hidden lg:table-cell text-muted">{{ game.developer }}</td>
                      <td class="py-3 px-4 hidden xl:table-cell text-muted">{{ formatYear(game.releaseDate) }}</td>
                      <td class="py-3 px-4 text-right font-mono text-default">
                        {{ formatCurrency(game.price) }}
                      </td>
                      <td class="py-3 px-4">
                        <div class="flex items-center justify-end gap-1">
                          <UTooltip text="Edit">
                            <UButton
                              icon="i-lucide-pencil"
                              size="xs"
                              color="neutral"
                              variant="ghost"
                              @click="openEdit(game)"
                            />
                          </UTooltip>
                          <UTooltip text="Delete">
                            <UButton
                              icon="i-lucide-trash-2"
                              size="xs"
                              color="error"
                              variant="ghost"
                              :loading="deleting === game.id"
                              @click="deleteConfirm = game"
                            />
                          </UTooltip>
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <template v-if="(gamesData?.totalPages ?? 0) > 1" #footer>
                <div class="flex justify-center">
                  <UPagination
                    v-model:page="page"
                    :total="gamesData?.totalCount ?? 0"
                    :items-per-page="pageSize"
                  />
                </div>
              </template>
            </UCard>

            <div class="space-y-4">
              <UCard :ui="{ root: 'rounded-lg' }">
                <template #header>
                  <div class="flex items-center justify-between">
                    <h2 class="text-base font-semibold text-default">Search index</h2>
                    <UButton
                      icon="i-lucide-refresh-cw"
                      size="xs"
                      color="neutral"
                      variant="ghost"
                      :loading="summaryPending"
                      @click="refreshSummary"
                    />
                  </div>
                </template>

                <div class="space-y-3 text-sm">
                  <div class="flex justify-between gap-3">
                    <span class="text-muted">Provider</span>
                    <span class="font-medium text-default">{{ searchStatus?.provider ?? 'Unknown' }}</span>
                  </div>
                  <div class="flex justify-between gap-3">
                    <span class="text-muted">Index</span>
                    <span class="font-medium text-default truncate">{{ searchStatus?.indexName || 'n/a' }}</span>
                  </div>
                  <div class="flex justify-between gap-3">
                    <span class="text-muted">Database</span>
                    <span class="font-medium text-default">{{ searchStatus?.databaseCount ?? 0 }}</span>
                  </div>
                  <div class="flex justify-between gap-3">
                    <span class="text-muted">Indexed</span>
                    <span class="font-medium text-default">{{ searchStatus?.indexedCount ?? 0 }}</span>
                  </div>
                  <div class="flex justify-between gap-3">
                    <span class="text-muted">Missing</span>
                    <span class="font-medium text-default">{{ searchStatus?.missingCount ?? 0 }}</span>
                  </div>
                  <UAlert
                    v-if="searchStatus?.error"
                    color="warning"
                    variant="subtle"
                    icon="i-lucide-triangle-alert"
                    :description="searchStatus.error"
                  />
                </div>
              </UCard>

              <UCard :ui="{ root: 'rounded-lg' }">
                <template #header>
                  <h2 class="text-base font-semibold text-default">Genres</h2>
                </template>
                <div class="space-y-3">
                  <div
                    v-for="genre in summary?.genres ?? []"
                    :key="genre.genre"
                    class="flex items-center justify-between gap-3"
                  >
                    <span class="text-sm text-muted truncate">{{ genre.genre }}</span>
                    <UBadge :label="String(genre.count)" color="neutral" variant="subtle" />
                  </div>
                </div>
              </UCard>
            </div>
          </div>
        </div>
      </template>
    </UDashboardPanel>

    <UModal v-model:open="modalOpen" :title="editingGame ? 'Edit game' : 'Add game'" class="max-w-xl">
      <template #body>
        <form class="space-y-4" @submit.prevent="saveGame">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <UFormField label="Name" class="sm:col-span-2" required>
              <UInput v-model="form.name" class="w-full" />
            </UFormField>
            <UFormField label="Developer" required>
              <UInput v-model="form.developer" class="w-full" />
            </UFormField>
            <UFormField label="Genre" required>
              <UInput v-model="form.genre" class="w-full" />
            </UFormField>
            <UFormField label="Price" required>
              <UInput v-model.number="form.price" type="number" min="0" step="0.01" class="w-full" />
            </UFormField>
            <UFormField label="Release date" required>
              <UInput v-model="form.releaseDate" type="date" class="w-full" />
            </UFormField>
            <UFormField label="Image URL" class="sm:col-span-2">
              <UInput v-model="form.imageUrl" class="w-full" />
            </UFormField>
            <UFormField label="Tags" class="sm:col-span-2">
              <UInput v-model="tagsInput" class="w-full" />
            </UFormField>
            <UFormField label="Description" class="sm:col-span-2" required>
              <UTextarea v-model="form.description" :rows="4" class="w-full" />
            </UFormField>
          </div>

          <div class="flex justify-end gap-3 pt-2">
            <UButton label="Cancel" color="neutral" variant="ghost" @click="modalOpen = false" />
            <UButton
              type="submit"
              :label="editingGame ? 'Save' : 'Create'"
              color="primary"
              :loading="saving"
            />
          </div>
        </form>
      </template>
    </UModal>

    <UModal
      v-model:open="deleteModalOpen"
      title="Delete game"
      @update:open="(value) => { if (!value) deleteConfirm = null }"
    >
      <template #body>
        <p class="text-muted">
          Delete <span class="font-semibold text-default">{{ deleteConfirm?.name }}</span>?
        </p>
        <div class="flex justify-end gap-3 mt-6">
          <UButton label="Cancel" color="neutral" variant="ghost" @click="deleteModalOpen = false; deleteConfirm = null" />
          <UButton
            label="Delete"
            icon="i-lucide-trash-2"
            color="error"
            :loading="!!deleting"
            @click="confirmDelete"
          />
        </div>
      </template>
    </UModal>
  </UDashboardGroup>
</template>
