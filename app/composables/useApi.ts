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

  function authHeaders(): Record<string, string> {
    if (!auth.token) return {}
    return { Authorization: `Bearer ${auth.token}` }
  }

  // ── Users API ──────────────────────────────────────────
  async function login(body: LoginRequest) {
    return $fetch<{ accessToken: string }>(`${config.public.usersApiUrl}/api/auth/login`, {
      method: 'POST',
      body
    })
  }

  async function register(body: CreateUserRequest) {
    return $fetch(`${config.public.usersApiUrl}/api/users/create`, {
      method: 'POST',
      body
    })
  }

  async function getMe(overrideToken?: string) {
    const headers = overrideToken
      ? { Authorization: `Bearer ${overrideToken}` }
      : authHeaders()
    return $fetch<{ userId: string; name: string; email: string; role: string }>(
      `${config.public.usersApiUrl}/api/users/me`,
      { headers }
    )
  }

  // ── Catalog API ────────────────────────────────────────
  async function getGames(page = 1, pageSize = 12) {
    return $fetch<PaginatedResult<GameDto>>(
      `${config.public.catalogApiUrl}/api/games?page=${page}&pageSize=${pageSize}`
    )
  }

  async function searchGames(q: string, page = 1, pageSize = 12) {
    return $fetch<PaginatedResult<GameDto>>(
      `${config.public.catalogApiUrl}/api/games/search?q=${encodeURIComponent(q)}&page=${page}&pageSize=${pageSize}`
    )
  }

  async function createGame(body: CreateGameDto) {
    return $fetch(`${config.public.catalogApiUrl}/api/games`, {
      method: 'POST',
      body,
      headers: authHeaders()
    })
  }

  async function updateGame(gameId: string, body: Partial<CreateGameDto>) {
    return $fetch(`${config.public.catalogApiUrl}/api/games/${gameId}`, {
      method: 'PUT',
      body,
      headers: authHeaders()
    })
  }

  async function deleteGame(gameId: string) {
    return $fetch(`${config.public.catalogApiUrl}/api/games/${gameId}`, {
      method: 'DELETE',
      headers: authHeaders()
    })
  }

  async function buyGame(gameId: string) {
    return $fetch(`${config.public.catalogApiUrl}/api/v1/orders`, {
      method: 'POST',
      body: { gameId },
      headers: authHeaders()
    })
  }

  async function getUserGames() {
    return $fetch<PaginatedResult<UserGameDto>>(
      `${config.public.catalogApiUrl}/api/user-games`,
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
    buyGame,
    getUserGames
  }
}
