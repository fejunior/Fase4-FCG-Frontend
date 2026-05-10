<script setup lang="ts">
import type { CreateGameDto, GameDto } from '~/composables/useApi'

definePageMeta({ middleware: 'admin' })

const api = useApi()
const toast = useToast()

const page = ref(1)
const pageSize = 20

const { data, pending, refresh } = await useAsyncData(
  'admin-games',
  () => api.getGames(page.value, pageSize),
  { watch: [page] }
)

// ── Modal state ────────────────────────────────────────────
const modalOpen = ref(false)
const editingGame = ref<GameDto | null>(null)
const saving = ref(false)
const deleting = ref<string | null>(null)
const deleteConfirm = ref<GameDto | null>(null)
const deleteModalOpen = ref(false)

watch(deleteConfirm, (val) => { deleteModalOpen.value = !!val })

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

async function saveGame() {
  saving.value = true
  try {
    form.tags = tagsInput.value
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)

    if (editingGame.value) {
      await api.updateGame(editingGame.value.id, form)
      toast.add({ title: 'Game updated', color: 'success' })
    } else {
      await api.createGame(form)
      toast.add({ title: 'Game created', color: 'success' })
    }
    modalOpen.value = false
    refresh()
  } catch (err: unknown) {
    const msg = (err as { data?: { message?: string } })?.data?.message ?? 'Save failed.'
    toast.add({ title: 'Error', description: msg, color: 'error' })
  } finally {
    saving.value = false
  }
}

async function confirmDelete() {
  if (!deleteConfirm.value) return
  deleting.value = deleteConfirm.value.id
  try {
    await api.deleteGame(deleteConfirm.value.id)
    toast.add({ title: 'Game deleted', color: 'success' })
    deleteConfirm.value = null
    refresh()
  } catch (err: unknown) {
    const msg = (err as { data?: { message?: string } })?.data?.message ?? 'Delete failed.'
    toast.add({ title: 'Error', description: msg, color: 'error' })
  } finally {
    deleting.value = null
  }
}

useSeoMeta({ title: 'Admin — FCG' })
</script>

<template>
  <div class="max-w-7xl mx-auto px-4 py-8 space-y-6">
    <!-- Header -->
    <div class="flex items-center justify-between flex-wrap gap-4">
      <div>
        <h1 class="text-3xl font-bold text-white">
          <UIcon name="i-lucide-shield" class="text-violet-400 mr-2 inline-block" />
          Admin Panel
        </h1>
        <p class="text-zinc-400 mt-1">Manage the game catalog</p>
      </div>
      <UButton
        label="Add Game"
        icon="i-lucide-plus"
        color="primary"
        @click="openCreate"
      />
    </div>

    <!-- Table -->
    <UCard class="bg-zinc-900 border-zinc-800">
      <div v-if="pending" class="space-y-3 p-4">
        <USkeleton v-for="i in 8" :key="i" class="h-10 rounded" />
      </div>

      <div v-else-if="!data?.items?.length" class="text-center py-12 text-zinc-500">
        <UIcon name="i-lucide-inbox" class="size-12 mx-auto mb-3 opacity-30" />
        <p>No games yet. Add one!</p>
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead>
            <tr class="border-b border-zinc-800 text-zinc-400 text-left">
              <th class="py-3 px-4 font-medium">Name</th>
              <th class="py-3 px-4 font-medium hidden md:table-cell">Genre</th>
              <th class="py-3 px-4 font-medium hidden lg:table-cell">Developer</th>
              <th class="py-3 px-4 font-medium text-right">Price</th>
              <th class="py-3 px-4 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="game in data.items"
              :key="game.id"
              class="border-b border-zinc-800/50 hover:bg-zinc-800/40 transition-colors"
            >
              <td class="py-3 px-4">
                <div class="flex items-center gap-3">
                  <img
                    v-if="game.imageUrl"
                    :src="game.imageUrl"
                    :alt="game.name"
                    class="size-9 rounded object-cover hidden sm:block"
                  />
                  <span class="font-medium text-white line-clamp-1">{{ game.name }}</span>
                </div>
              </td>
              <td class="py-3 px-4 text-zinc-400 hidden md:table-cell">
                <UBadge :label="game.genre" color="neutral" variant="subtle" size="xs" />
              </td>
              <td class="py-3 px-4 text-zinc-400 hidden lg:table-cell">{{ game.developer }}</td>
              <td class="py-3 px-4 text-right font-mono text-violet-400">
                {{ new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(game.price) }}
              </td>
              <td class="py-3 px-4 text-right">
                <div class="flex items-center justify-end gap-2">
                  <UButton
                    icon="i-lucide-pencil"
                    size="xs"
                    color="neutral"
                    variant="ghost"
                    @click="openEdit(game)"
                  />
                  <UButton
                    icon="i-lucide-trash-2"
                    size="xs"
                    color="error"
                    variant="ghost"
                    :loading="deleting === game.id"
                    @click="deleteConfirm = game"
                  />
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <template v-if="(data?.totalPages ?? 0) > 1" #footer>
        <div class="flex justify-center">
          <UPagination
            v-model:page="page"
            :total="data?.totalCount ?? 0"
            :items-per-page="pageSize"
          />
        </div>
      </template>
    </UCard>

    <!-- Create / Edit Modal -->
    <UModal v-model:open="modalOpen" :title="editingGame ? 'Edit Game' : 'Add New Game'" class="max-w-lg">
      <template #body>
        <form class="space-y-4" @submit.prevent="saveGame">
          <div class="grid grid-cols-2 gap-4">
            <UFormField label="Name" class="col-span-2" required>
              <UInput v-model="form.name" placeholder="Game title" class="w-full" />
            </UFormField>

            <UFormField label="Developer" required>
              <UInput v-model="form.developer" placeholder="Studio name" class="w-full" />
            </UFormField>

            <UFormField label="Genre" required>
              <UInput v-model="form.genre" placeholder="Action, RPG…" class="w-full" />
            </UFormField>

            <UFormField label="Price (BRL)" required>
              <UInput v-model.number="form.price" type="number" min="0" step="0.01" class="w-full" />
            </UFormField>

            <UFormField label="Release Date" required>
              <UInput v-model="form.releaseDate" type="date" class="w-full" />
            </UFormField>

            <UFormField label="Image URL" class="col-span-2">
              <UInput v-model="form.imageUrl" placeholder="https://…" class="w-full" />
            </UFormField>

            <UFormField label="Tags (comma-separated)" class="col-span-2">
              <UInput v-model="tagsInput" placeholder="action, rpg, multiplayer" class="w-full" />
            </UFormField>

            <UFormField label="Description" class="col-span-2" required>
              <UTextarea v-model="form.description" placeholder="Game description…" :rows="3" class="w-full" />
            </UFormField>
          </div>

          <div class="flex justify-end gap-3 pt-2">
            <UButton label="Cancel" color="neutral" variant="ghost" @click="modalOpen = false" />
            <UButton
              type="submit"
              :label="editingGame ? 'Save Changes' : 'Create Game'"
              color="primary"
              :loading="saving"
            />
          </div>
        </form>
      </template>
    </UModal>

    <!-- Delete Confirm Modal -->
    <UModal
      v-model:open="deleteModalOpen"
      title="Delete Game"
      @update:open="(v) => { if (!v) deleteConfirm = null }"
    >
      <template #body>
        <p class="text-zinc-300">
          Are you sure you want to delete
          <span class="text-white font-semibold">{{ deleteConfirm?.name }}</span>?
          This action cannot be undone.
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
  </div>
</template>
