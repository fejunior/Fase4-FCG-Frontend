import { useAuthStore } from '~/stores/auth'

export interface GameDto {
  id: string
  name: string
  description: string
  price: number
  genre: string
  imageUrl: string
  developer: string
  releaseDate: string
  tags: string[]
  metadata: Record<string, string>
}

export interface PaginatedResult<T> {
  items: T[]
  totalCount: number
  pageNumber: number
  pageSize: number
  totalPages: number
  hasPreviousPage: boolean
  hasNextPage: boolean
  searchProvider?: string
  searchFallbackReason?: string
}

export interface UserGameDto {
  userId: string
  gameId: string
  purchaseDate: string
  game: GameDto
}

export interface CreateGameDto {
  name: string
  description: string
  price: number
  genre: string
  imageUrl?: string
  developer: string
  releaseDate: string
  tags?: string[]
  metadata?: Record<string, string>
}

export interface GameSearchStatusDto {
  enabled: boolean
  available: boolean
  provider: string
  indexName: string
  databaseCount: number
  indexedCount?: number
  missingCount?: number
  error?: string
}

export interface GameReindexResultDto {
  databaseCount: number
  indexedCount: number
  failedCount: number
  startedAt: string
  finishedAt: string
  errors: string[]
}

export interface GenreSummaryDto {
  genre: string
  count: number
}

export interface GameCatalogSummaryDto {
  totalGames: number
  totalGenres: number
  averagePrice: number
  genres: GenreSummaryDto[]
  searchStatus: GameSearchStatusDto
}

export interface LoginRequest {
  email: string
  password: string
}

export interface CreateUserRequest {
  name: string
  email: string
  password: string
}

export function useApi() {
  const config = useRuntimeConfig()
  const auth = useAuthStore()
  const usersApiBase = config.public.usersApiUrl || ''
  const catalogApiBase = config.public.catalogApiUrl || ''

  function apiUrl(base: string, path: string) {
    return `${base.replace(/\/$/, '')}${path}`
  }

  function authHeaders(): Record<string, string> {
    if (!auth.token) return {}
    return { Authorization: `Bearer ${auth.token}` }
  }

  // ── Users API ──────────────────────────────────────────
  async function login(body: LoginRequest) {
    return $fetch<{ accessToken: string }>(apiUrl(usersApiBase, '/api/auth/login'), {
      method: 'POST',
      body
    })
  }

  async function register(body: CreateUserRequest) {
    return $fetch(apiUrl(usersApiBase, '/api/users/create'), {
      method: 'POST',
      body
    })
  }

  async function getMe(overrideToken?: string) {
    const headers = overrideToken
      ? { Authorization: `Bearer ${overrideToken}` }
      : authHeaders()
    return $fetch<{ userId: string; name: string; email: string; role: string }>(
      apiUrl(usersApiBase, '/api/users/me'),
      { headers }
    )
  }

  // ── Catalog API ────────────────────────────────────────
  async function getGames(page = 1, pageSize = 12) {
    return $fetch<PaginatedResult<GameDto>>(
      apiUrl(catalogApiBase, `/api/games?page=${page}&pageSize=${pageSize}`)
    )
  }

  async function searchGames(q: string, page = 1, pageSize = 12) {
    return $fetch<PaginatedResult<GameDto>>(
      apiUrl(catalogApiBase, `/api/games/search?q=${encodeURIComponent(q)}&page=${page}&pageSize=${pageSize}`)
    )
  }

  async function createGame(body: CreateGameDto) {
    return $fetch(apiUrl(catalogApiBase, '/api/games'), {
      method: 'POST',
      body,
      headers: authHeaders()
    })
  }

  async function updateGame(gameId: string, body: Partial<CreateGameDto>) {
    return $fetch(apiUrl(catalogApiBase, `/api/games/${gameId}`), {
      method: 'PUT',
      body,
      headers: authHeaders()
    })
  }

  async function deleteGame(gameId: string) {
    return $fetch(apiUrl(catalogApiBase, `/api/games/${gameId}`), {
      method: 'DELETE',
      headers: authHeaders()
    })
  }

  async function getAdminSummary() {
    return $fetch<GameCatalogSummaryDto>(
      apiUrl(catalogApiBase, '/api/games/admin/summary'),
      { headers: authHeaders() }
    )
  }

  async function getSearchStatus() {
    return $fetch<GameSearchStatusDto>(
      apiUrl(catalogApiBase, '/api/games/search/status'),
      { headers: authHeaders() }
    )
  }

  async function reindexSearch() {
    return $fetch<GameReindexResultDto>(apiUrl(catalogApiBase, '/api/games/search/reindex'), {
      method: 'POST',
      headers: authHeaders()
    })
  }

  async function buyGame(gameId: string) {
    return $fetch(apiUrl(catalogApiBase, '/api/v1/orders'), {
      method: 'POST',
      body: { gameId },
      headers: authHeaders()
    })
  }

  async function getUserGames() {
    return $fetch<PaginatedResult<UserGameDto>>(
      apiUrl(catalogApiBase, '/api/user-games'),
      { headers: authHeaders() }
    )
  }

  return {
    login,
    register,
    getMe,
    getGames,
    searchGames,
    createGame,
    updateGame,
    deleteGame,
    getAdminSummary,
    getSearchStatus,
    reindexSearch,
    buyGame,
    getUserGames
  }
}
