<script setup lang="ts">
import { useAuthStore } from '~/stores/auth'

definePageMeta({ layout: 'default' })

const api = useApi()
const auth = useAuthStore()
const router = useRouter()
const toast = useToast()

if (auth.isAuthenticated) {
  await navigateTo('/')
}

const form = reactive({ email: '', password: '' })
const loading = ref(false)
const error = ref('')

async function submit() {
  if (!form.email || !form.password) return
  loading.value = true
  error.value = ''
  try {
    const { accessToken } = await api.login({ email: form.email, password: form.password })
    const user = await api.getMe(accessToken)
    auth.setToken(accessToken, user)
    toast.add({ title: 'Welcome back!', description: `Hello, ${user.name}`, color: 'success' })
    router.push('/')
  } catch (err: unknown) {
    error.value = (err as { data?: { detail?: string } })?.data?.detail ?? 'Invalid email or password.'
  } finally {
    loading.value = false
  }
}

useSeoMeta({ title: 'Login — FCG' })
</script>

<template>
  <div class="min-h-[calc(100vh-10rem)] flex items-center justify-center px-4">
    <UCard class="w-full max-w-md bg-zinc-900 border-zinc-800">
      <template #header>
        <div class="text-center space-y-1">
          <UIcon name="i-lucide-gamepad-2" class="text-violet-400 size-10 mx-auto" />
          <h1 class="text-2xl font-bold text-white">Sign in to FCG</h1>
          <p class="text-zinc-400 text-sm">Enter your credentials to continue</p>
        </div>
      </template>

      <form class="space-y-4" @submit.prevent="submit">
        <UFormField label="Email" required>
          <UInput
            v-model="form.email"
            type="email"
            placeholder="you@example.com"
            icon="i-lucide-mail"
            class="w-full"
            autocomplete="email"
          />
        </UFormField>

        <UFormField label="Password" required>
          <UInput
            v-model="form.password"
            type="password"
            placeholder="••••••••"
            icon="i-lucide-lock"
            class="w-full"
            autocomplete="current-password"
          />
        </UFormField>

        <UAlert
          v-if="error"
          :description="error"
          color="error"
          variant="soft"
          icon="i-lucide-alert-circle"
        />

        <UButton
          type="submit"
          label="Sign In"
          icon="i-lucide-log-in"
          color="primary"
          block
          :loading="loading"
        />
      </form>

      <template #footer>
        <p class="text-center text-sm text-zinc-500">
          Don't have an account?
          <UButton to="/auth/register" label="Sign up" variant="link" color="primary" class="p-0" />
        </p>
      </template>
    </UCard>
  </div>
</template>
