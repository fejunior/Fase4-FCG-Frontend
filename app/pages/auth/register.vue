<script setup lang="ts">
import { useAuthStore } from '~/stores/auth'

definePageMeta({ layout: 'default' })

const api = useApi()
const auth = useAuthStore()
const toast = useToast()

if (auth.isAuthenticated) {
  await navigateTo('/')
}

const form = reactive({ name: '', email: '', password: '', confirm: '' })
const loading = ref(false)
const error = ref('')

async function submit() {
  if (!form.name || !form.email || !form.password) return
  if (form.password !== form.confirm) {
    error.value = 'Passwords do not match.'
    return
  }
  loading.value = true
  error.value = ''
  try {
    await api.register({ name: form.name, email: form.email, password: form.password })
    // Auto-login after registration
    const { accessToken } = await api.login({ email: form.email, password: form.password })
    const user = await api.getMe(accessToken)
    auth.setToken(accessToken, user)
    toast.add({ title: 'Account created!', description: `Welcome, ${form.name}!`, color: 'success' })
    navigateTo('/')
  } catch (err: unknown) {
    const e = err as { data?: { detail?: string; title?: string } }
    error.value = e?.data?.detail ?? e?.data?.title ?? 'Registration failed. Try again.'
  } finally {
    loading.value = false
  }
}

useSeoMeta({ title: 'Register — FCG' })
</script>

<template>
  <div class="min-h-[calc(100vh-10rem)] flex items-center justify-center px-4">
    <UCard class="w-full max-w-md bg-zinc-900 border-zinc-800">
      <template #header>
        <div class="text-center space-y-1">
          <UIcon name="i-lucide-gamepad-2" class="text-violet-400 size-10 mx-auto" />
          <h1 class="text-2xl font-bold text-white">Create an account</h1>
          <p class="text-zinc-400 text-sm">Join FIAP Cloud Games today</p>
        </div>
      </template>

      <form class="space-y-4" @submit.prevent="submit">
        <UFormField label="Full Name" required>
          <UInput
            v-model="form.name"
            placeholder="John Doe"
            icon="i-lucide-user"
            class="w-full"
            autocomplete="name"
          />
        </UFormField>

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
            placeholder="At least 8 characters"
            icon="i-lucide-lock"
            class="w-full"
            autocomplete="new-password"
          />
        </UFormField>

        <UFormField label="Confirm Password" required>
          <UInput
            v-model="form.confirm"
            type="password"
            placeholder="Repeat your password"
            icon="i-lucide-lock-keyhole"
            class="w-full"
            autocomplete="new-password"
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
          label="Create Account"
          icon="i-lucide-user-plus"
          color="primary"
          block
          :loading="loading"
        />
      </form>

      <template #footer>
        <p class="text-center text-sm text-zinc-500">
          Already have an account?
          <UButton to="/auth/login" label="Sign in" variant="link" color="primary" class="p-0" />
        </p>
      </template>
    </UCard>
  </div>
</template>
