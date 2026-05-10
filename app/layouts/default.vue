<template>
  <div class="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col">
    <AppHeader />
    <main class="flex-1">
      <slot />
    </main>
    <footer class="border-t border-zinc-800 py-6 text-center text-zinc-500 text-sm">
      © {{ new Date().getFullYear() }} FIAP Cloud Games — Tech Challenge Fase 4
    </footer>
  </div>
</template>
