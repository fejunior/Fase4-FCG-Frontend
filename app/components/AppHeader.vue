<script setup lang="ts">
import { useAuthStore } from '~/stores/auth'

const auth = useAuthStore()
const router = useRouter()

function logout() {
  auth.logout()
  router.push('/auth/login')
}

const navLinks = computed(() => {
  const links = [{ label: 'Catalog', to: '/', icon: 'i-lucide-layout-grid' }]
  if (auth.isAuthenticated) {
    links.push({ label: 'My Library', to: '/library', icon: 'i-lucide-library' })
  }
  if (auth.isAdmin) {
    links.push({ label: 'Admin', to: '/admin', icon: 'i-lucide-shield' })
  }
  return links
})
</script>

<template>
  <header class="border-b border-zinc-800 bg-zinc-950/80 backdrop-blur sticky top-0 z-50">
    <div class="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
      <NuxtLink to="/" class="flex items-center gap-2 font-bold text-xl text-white">
        <UIcon name="i-lucide-gamepad-2" class="text-violet-400 size-6" />
        <span class="hidden sm:block">FCG<span class="text-violet-400">.</span></span>
      </NuxtLink>

      <nav class="hidden md:flex items-center gap-1">
        <UButton
          v-for="link in navLinks"
          :key="link.to"
          :to="link.to"
          :icon="link.icon"
          :label="link.label"
          color="neutral"
          variant="ghost"
          size="sm"
        />
      </nav>

      <div class="flex items-center gap-2">
        <UColorModeButton size="sm" color="neutral" variant="ghost" />

        <template v-if="auth.isAuthenticated">
          <UDropdownMenu
            :items="[[{ label: auth.user?.name ?? 'User', type: 'label' }], [{ label: 'Logout', icon: 'i-lucide-log-out', onSelect: logout }]]"
          >
            <UAvatar
              :alt="auth.user?.name"
              size="sm"
              class="cursor-pointer ring-2 ring-violet-500/50"
            />
          </UDropdownMenu>
        </template>

        <template v-else>
          <UButton to="/auth/login" label="Login" size="sm" color="neutral" variant="outline" />
          <UButton to="/auth/register" label="Sign Up" size="sm" color="primary" />
        </template>
      </div>
    </div>
  </header>
</template>
