import { defineStore } from 'pinia'

interface UserInfo {
  userId: string
  name: string
  email: string
  role: string
}

interface AuthState {
  token: string | null
  user: UserInfo | null
}

export const useAuthStore = defineStore('auth', {
  state: (): AuthState => ({
    token: null,
    user: null
  }),

  getters: {
    isAuthenticated: (state) => !!state.token,
    isAdmin: (state) => state.user?.role?.toLowerCase() === 'admin'
  },

  actions: {
    setToken(token: string, user: UserInfo) {
      this.token = token
      this.user = user
    },

    logout() {
      this.token = null
      this.user = null
    }
  },

  persist: {
    storage: piniaPluginPersistedstate.cookies({
      maxAge: 60 * 60 * 24 * 7,
      sameSite: 'lax'
    })
  }
})
