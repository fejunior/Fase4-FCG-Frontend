// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  ssr: false,
  devtools: { enabled: true },
  modules: ['@nuxt/ui', '@pinia/nuxt', 'pinia-plugin-persistedstate/nuxt'],
  css: ['~~/assets/css/main.css'],
  fonts: {
    providers: {
      google: false,
      googleicons: false,
      bunny: false,
      fontsource: false,
      fontshare: false
    }
  },
  runtimeConfig: {
    public: {
      usersApiUrl: '',
      catalogApiUrl: ''
    }
  }
})
