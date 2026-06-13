import { describe, it, expect, beforeEach, vi } from 'vitest'

const mockFetch = vi.fn()
globalThis.fetch = mockFetch

function mockResponse(overrides: Partial<Response>): Response {
  return {
    ok: true,
    status: 200,
    text: () => Promise.resolve(''),
    json: () => Promise.resolve({}),
    headers: new Headers(),
    redirected: false,
    statusText: 'OK',
    type: 'basic' as ResponseType,
    url: '',
    clone: function () { return this as unknown as Response },
    body: null,
    bodyUsed: false,
    arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)),
    blob: () => Promise.resolve(new Blob()),
    formData: () => Promise.resolve(new FormData()),
    ...overrides,
  }
}

beforeEach(() => {
  mockFetch.mockReset()
  localStorage.clear()
})

async function getApi() {
  return await import('./api')
}

const pageData = { content: [{ id: 1, name: 'Main Church', address: '123 St' }], totalPages: 1, totalElements: 1, number: 0, size: 10, last: true, first: true, empty: false }

describe('request()', () => {
  it('sends GET with default headers', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: true, status: 200,
      text: () => Promise.resolve(JSON.stringify({ data: { id: '1' } })),
      json: () => Promise.resolve({ data: { id: '1' } }),
    }))
    const api = await getApi()
    const result = await api.authApi.getRoles('user-1')
    expect(result.data).toEqual({ id: '1' })
    expect(mockFetch).toHaveBeenCalledWith(
      'http://localhost:81/api/v1/users/user-1/roles',
      expect.objectContaining({
        headers: expect.objectContaining({ 'Content-Type': 'application/json' }),
      }),
    )
  })

  it('attaches Authorization header when token exists', async () => {
    localStorage.setItem('accessToken', 'test-token')
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: true, status: 200,
      text: () => Promise.resolve(JSON.stringify({ data: {} })),
      json: () => Promise.resolve({ data: {} }),
    }))
    const api = await getApi()
    await api.authApi.logout({ accessToken: 'test-token', refreshToken: 'test-refresh' })
    expect(mockFetch).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: 'Bearer test-token' }),
      }),
    )
  })

  it('returns error on non-ok response', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: false, status: 401,
      text: () => Promise.resolve(JSON.stringify({ message: 'Unauthorized' })),
      json: () => Promise.resolve({ message: 'Unauthorized' }),
    }))
    const api = await getApi()
    const result = await api.authApi.login({ username: 'test', password: 'wrong' })
    expect(result.data).toBeUndefined()
    expect(result.error).toBe('Unauthorized')
  })

  it('returns empty on 204', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 204, text: () => Promise.resolve('') }))
    const api = await getApi()
    const result = await api.churchApi.delete(1)
    expect(result.data).toBeUndefined()
    expect(result.error).toBeUndefined()
  })

  it('returns network error on fetch failure', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Failed to fetch'))
    const api = await getApi()
    const result = await api.peopleApi.list()
    expect(result.data).toBeUndefined()
    expect(result.error).toMatch(/Network error/)
  })



  it('returns server error message from error field', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: false, status: 400,
      text: () => Promise.resolve(JSON.stringify({ error: 'Bad request' })),
      json: () => Promise.resolve({ error: 'Bad request' }),
    }))
    const api = await getApi()
    const result = await api.rolesApi.create({ name: '', permissions: [] })
    expect(result.error).toBe('Bad request')
  })

  it('uses status code fallback message when no server message', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: false, status: 403,
      text: () => Promise.resolve(JSON.stringify({})),
      json: () => Promise.resolve({}),
    }))
    const api = await getApi()
    const result = await api.authApi.listUsers()
    expect(result.error).toBe('Access denied.')
  })

  it('returns generic status message for unknown status', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: false, status: 500,
      text: () => Promise.resolve(JSON.stringify({})),
      json: () => Promise.resolve({}),
    }))
    const api = await getApi()
    const result = await api.messagingApi.listConversations('u1')
    expect(result.error).toMatch(/Request failed/)
  })

  it('handles JSON parse failure in response', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: true, status: 200,
      text: () => Promise.resolve('not json'),
    }))
    const api = await getApi()
    const result = await api.auditApi.listEvents()
    expect(result.data).toBe('not json')
  })

  it('returns data from wrapped response', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: true, status: 200,
      text: () => Promise.resolve(JSON.stringify({ data: { id: 42 } })),
      json: () => Promise.resolve({ data: { id: 42 } }),
    }))
    const api = await getApi()
    const result = await api.churchApi.get(1)
    expect(result.data).toEqual({ id: 42 })
  })

  it('retries on 401 and refreshes token', async () => {
    localStorage.setItem('accessToken', 'expired-token')
    localStorage.setItem('refreshToken', 'valid-refresh')

    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: false, status: 401,
      text: () => Promise.resolve(JSON.stringify({ message: 'Unauthorized' })),
      json: () => Promise.resolve({ message: 'Unauthorized' }),
    }))
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: true, status: 200,
      text: () => Promise.resolve(JSON.stringify({ data: { accessToken: 'new-token', refreshToken: 'new-refresh' } })),
      json: () => Promise.resolve({ data: { accessToken: 'new-token', refreshToken: 'new-refresh' } }),
    }))
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: true, status: 200,
      text: () => Promise.resolve(JSON.stringify({ data: { id: 1 } })),
      json: () => Promise.resolve({ data: { id: 1 } }),
    }))

    const api = await getApi()
    const result = await api.dashboardApi.getCounters()

    // retry path wraps response.data again
    expect(result.data).toEqual({ data: { id: 1 } })
    expect(localStorage.getItem('accessToken')).toBe('new-token')
  })

  it('redirects to login when refresh fails on 401', async () => {
    localStorage.setItem('accessToken', 'expired-token')
    localStorage.removeItem('refreshToken')

    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: false, status: 401,
      text: () => Promise.resolve(JSON.stringify({ message: 'Unauthorized' })),
      json: () => Promise.resolve({ message: 'Unauthorized' }),
    }))

    const originalLocation = window.location
    // @ts-expect-error
    delete window.location
    window.location = { ...originalLocation, href: '' }

    const api = await getApi()
    const result = await api.rolesApi.list()

    expect(result.error).toMatch(/Session expired/)
    expect(window.location.href).toBe('/login')
  })

  it('skips 401 handling for auth refresh endpoint', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: false, status: 401,
      text: () => Promise.resolve(JSON.stringify({ message: 'Unauthorized' })),
      json: () => Promise.resolve({ message: 'Unauthorized' }),
    }))
    const api = await getApi()
    const result = await api.authApi.refreshToken({ refreshToken: 'rt' })
    expect(result.error).toBe('Unauthorized')
  })

  it('skips 401 handling for sign-in endpoint', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: false, status: 401,
      text: () => Promise.resolve(JSON.stringify({ message: 'Invalid credentials' })),
      json: () => Promise.resolve({ message: 'Invalid credentials' }),
    }))
    const api = await getApi()
    const result = await api.authApi.login({ username: 'u', password: 'p' })
    expect(result.error).toBe('Invalid credentials')
  })

  it('skips 401 handling for sign-out endpoint', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: false, status: 401,
      text: () => Promise.resolve(JSON.stringify({ message: 'Unauthorized' })),
      json: () => Promise.resolve({ message: 'Unauthorized' }),
    }))
    const api = await getApi()
    const result = await api.authApi.logout({ accessToken: 'at', refreshToken: 'rt' })
    expect(result.error).toBe('Unauthorized')
  })

  it('queues concurrent requests when refresh is already in progress and retries all', async () => {
    localStorage.setItem('accessToken', 'expired')
    localStorage.setItem('refreshToken', 'good-refresh')

    // First two calls: both 401 (triggers refresh, second one queues)
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: false, status: 401, text: () => Promise.resolve(JSON.stringify({ message: 'Unauthorized' })), json: () => Promise.resolve({ message: 'Unauthorized' }) }))
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: false, status: 401, text: () => Promise.resolve(JSON.stringify({ message: 'Unauthorized' })), json: () => Promise.resolve({ message: 'Unauthorized' }) }))
    // Refresh token call
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve(JSON.stringify({ data: { accessToken: 'new-token', refreshToken: 'new-refresh' } })), json: () => Promise.resolve({ data: { accessToken: 'new-token', refreshToken: 'new-refresh' } }) }))
    // Retries (order depends on microtask scheduling)
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve(JSON.stringify({ data: { id: 1 } })), json: () => Promise.resolve({ data: { id: 1 } }) }))
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve(JSON.stringify({ data: { id: 2 } })), json: () => Promise.resolve({ data: { id: 2 } }) }))

    const api = await getApi()
    const results = await Promise.allSettled([
      api.dashboardApi.getCounters(),
      api.dashboardApi.getCounters(),
    ])

    expect(results.length).toBe(2)
    // Both should have resolved (not rejected)
    results.forEach((r) => expect(r.status).toBe('fulfilled'))
    expect(localStorage.getItem('accessToken')).toBe('new-token')
  })

  it('handles 204 after token refresh', async () => {
    localStorage.setItem('accessToken', 'expired')
    localStorage.setItem('refreshToken', 'good-refresh')

    mockFetch.mockResolvedValueOnce(mockResponse({ ok: false, status: 401, text: () => Promise.resolve(JSON.stringify({ message: 'Unauthorized' })), json: () => Promise.resolve({ message: 'Unauthorized' }) }))
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve(JSON.stringify({ data: { accessToken: 'new-token', refreshToken: 'new-refresh' } })), json: () => Promise.resolve({ data: { accessToken: 'new-token', refreshToken: 'new-refresh' } }) }))
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 204, text: () => Promise.resolve('') }))

    const api = await getApi()
    const result = await api.churchApi.delete(1)
    expect(result.data).toBeUndefined()
    expect(result.error).toBeUndefined()
  })

  it('returns error when retry after refresh fails', async () => {
    localStorage.setItem('accessToken', 'expired')
    localStorage.setItem('refreshToken', 'good-refresh')

    mockFetch.mockResolvedValueOnce(mockResponse({ ok: false, status: 401, text: () => Promise.resolve(JSON.stringify({ message: 'Unauthorized' })), json: () => Promise.resolve({ message: 'Unauthorized' }) }))
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve(JSON.stringify({ data: { accessToken: 'new-token', refreshToken: 'new-refresh' } })), json: () => Promise.resolve({ data: { accessToken: 'new-token', refreshToken: 'new-refresh' } }) }))
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: false, status: 500, text: () => Promise.resolve(JSON.stringify({})), json: () => Promise.resolve({}) }))

    const api = await getApi()
    const result = await api.rolesApi.list()
    expect(result.error).toMatch(/Request failed after token refresh/)
  })
})

describe('authApi', () => {
  it('register sends POST', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: true, status: 200,
      text: () => Promise.resolve(JSON.stringify({ data: { message: 'User registered' } })),
      json: () => Promise.resolve({ data: { message: 'User registered' } }),
    }))
    const api = await getApi()
    const result = await api.authApi.register({ username: 'newuser', password: 'secret' })
    expect(result.data).toEqual({ message: 'User registered' })
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:81/api/v1/auth/register', expect.objectContaining({ method: 'POST' }))
  })

  it('login sends POST to sign-in', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: true, status: 200,
      text: () => Promise.resolve(JSON.stringify({ data: { accessToken: 'at', refreshToken: 'rt', tokenType: 'Bearer', expiresIn: 3600 } })),
      json: () => Promise.resolve({ data: { accessToken: 'at', refreshToken: 'rt', tokenType: 'Bearer', expiresIn: 3600 } }),
    }))
    const api = await getApi()
    const result = await api.authApi.login({ username: 'u', password: 'p' })
    expect(result.data?.accessToken).toBe('at')
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:81/api/v1/auth/sign-in', expect.objectContaining({ method: 'POST' }))
  })

  it('refreshToken sends POST', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: true, status: 200,
      text: () => Promise.resolve(JSON.stringify({ data: { accessToken: 'new-at' } })),
      json: () => Promise.resolve({ data: { accessToken: 'new-at' } }),
    }))
    const api = await getApi()
    const result = await api.authApi.refreshToken({ refreshToken: 'rt' })
    expect(result.data?.accessToken).toBe('new-at')
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:81/api/v1/auth/refresh', expect.objectContaining({ method: 'POST' }))
  })

  it('requestPasswordReset sends POST', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: true, status: 200,
      text: () => Promise.resolve(JSON.stringify({ data: { message: 'OTP sent', expiresIn: 300 } })),
      json: () => Promise.resolve({ data: { message: 'OTP sent', expiresIn: 300 } }),
    }))
    const api = await getApi()
    const result = await api.authApi.requestPasswordReset({ phoneNumber: '+234' })
    expect(result.data?.message).toBe('OTP sent')
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:81/api/v1/auth/password-reset/request', expect.objectContaining({ method: 'POST' }))
  })

  it('confirmPasswordReset sends POST', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: true, status: 200,
      text: () => Promise.resolve(JSON.stringify({ data: { message: 'Password reset' } })),
      json: () => Promise.resolve({ data: { message: 'Password reset' } }),
    }))
    const api = await getApi()
    const result = await api.authApi.confirmPasswordReset({ phoneNumber: '+234', otp: '123', newPassword: 'new' })
    expect(result.data?.message).toBe('Password reset')
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:81/api/v1/auth/password-reset/confirm', expect.objectContaining({ method: 'POST' }))
  })

  it('assignRole sends POST', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve('{}'), json: () => Promise.resolve({}) }))
    const api = await getApi()
    await api.authApi.assignRole('u1', 'ADMIN')
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:81/api/v1/users/u1/roles', expect.objectContaining({ method: 'POST' }))
  })

  it('revokeRole sends DELETE', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve('{}'), json: () => Promise.resolve({}) }))
    const api = await getApi()
    await api.authApi.revokeRole('u1', 'ADMIN')
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:81/api/v1/users/u1/roles/ADMIN', expect.objectContaining({ method: 'DELETE' }))
  })

  it('getProfile fetches profile', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: true, status: 200,
      text: () => Promise.resolve(JSON.stringify({ data: { username: 'admin', firstName: 'Admin' } })),
      json: () => Promise.resolve({ data: { username: 'admin', firstName: 'Admin' } }),
    }))
    const api = await getApi()
    const result = await api.authApi.getProfile()
    expect(result.data?.username).toBe('admin')
  })

  it('updateProfile sends PUT', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve('{}'), json: () => Promise.resolve({}) }))
    const api = await getApi()
    await api.authApi.updateProfile({ firstName: 'John' })
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:81/api/v1/auth/profile', expect.objectContaining({ method: 'PUT' }))
  })

  it('changePassword sends PUT', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve('{}'), json: () => Promise.resolve({}) }))
    const api = await getApi()
    await api.authApi.changePassword({ currentPassword: 'old', newPassword: 'new' })
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:81/api/v1/auth/change-password', expect.objectContaining({ method: 'PUT' }))
  })

  it('listUsers fetches users', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: true, status: 200,
      text: () => Promise.resolve(JSON.stringify({ data: [{ id: 'u1', username: 'admin' }] })),
      json: () => Promise.resolve({ data: [{ id: 'u1', username: 'admin' }] }),
    }))
    const api = await getApi()
    const result = await api.authApi.listUsers()
    expect(result.data).toHaveLength(1)
  })

  it('getRoles fetches roles for a user', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: true, status: 200,
      text: () => Promise.resolve(JSON.stringify({ data: ['ADMIN'] })),
      json: () => Promise.resolve({ data: ['ADMIN'] }),
    }))
    const api = await getApi()
    const result = await api.authApi.getRoles('u1')
    expect(result.data).toEqual(['ADMIN'])
  })
})

describe('churchApi', () => {
  it('list sends GET to churches with pagination', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: true, status: 200,
      text: () => Promise.resolve(JSON.stringify({ data: pageData })),
      json: () => Promise.resolve({ data: pageData }),
    }))
    const api = await getApi()
    const result = await api.churchApi.list()
    expect(result.data?.content).toHaveLength(1)
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:82/api/v1/churches?page=0&size=10', expect.any(Object))
  })

  it('get fetches a single church', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: true, status: 200,
      text: () => Promise.resolve(JSON.stringify({ data: { id: 1, name: 'Main' } })),
      json: () => Promise.resolve({ data: { id: 1, name: 'Main' } }),
    }))
    const api = await getApi()
    const result = await api.churchApi.get(1)
    expect(result.data?.name).toBe('Main')
  })

  it('create sends POST', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: true, status: 200,
      text: () => Promise.resolve(JSON.stringify({ data: { id: 1 } })),
      json: () => Promise.resolve({ data: { id: 1 } }),
    }))
    const api = await getApi()
    await api.churchApi.create({ name: 'New', address: 'Addr' })
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:82/api/v1/churches', expect.objectContaining({ method: 'POST' }))
  })

  it('update sends PUT', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve('{}'), json: () => Promise.resolve({}) }))
    const api = await getApi()
    await api.churchApi.update(1, { name: 'Updated', address: 'New' })
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:82/api/v1/churches/1', expect.objectContaining({ method: 'PUT' }))
  })

  it('delete sends DELETE', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 204, text: () => Promise.resolve('') }))
    const api = await getApi()
    const result = await api.churchApi.delete(1)
    expect(result.data).toBeUndefined()
  })
})

describe('peopleApi', () => {
  it('list without churchId', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: true, status: 200,
      text: () => Promise.resolve(JSON.stringify({ data: [] })),
      json: () => Promise.resolve({ data: [] }),
    }))
    const api = await getApi()
    await api.peopleApi.list()
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:82/api/v1/people', expect.any(Object))
  })

  it('list with churchId param', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: true, status: 200,
      text: () => Promise.resolve(JSON.stringify({ data: [] })),
      json: () => Promise.resolve({ data: [] }),
    }))
    const api = await getApi()
    await api.peopleApi.list({ churchId: 'church-1' })
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:82/api/v1/people?churchId=church-1', expect.any(Object))
  })

  it('get fetches a person', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: true, status: 200,
      text: () => Promise.resolve(JSON.stringify({ data: { id: 'p1', firstName: 'John' } })),
      json: () => Promise.resolve({ data: { id: 'p1', firstName: 'John' } }),
    }))
    const api = await getApi()
    const result = await api.peopleApi.get('p1')
    expect(result.data?.firstName).toBe('John')
  })

  it('create sends POST', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: true, status: 200,
      text: () => Promise.resolve(JSON.stringify({ data: { id: 'p1' } })),
      json: () => Promise.resolve({ data: { id: 'p1' } }),
    }))
    const api = await getApi()
    await api.peopleApi.create({ firstName: 'John' })
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:82/api/v1/people', expect.objectContaining({ method: 'POST' }))
  })

  it('update sends PUT', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve('{}'), json: () => Promise.resolve({}) }))
    const api = await getApi()
    await api.peopleApi.update('p1', { firstName: 'Jane' })
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:82/api/v1/people/p1', expect.objectContaining({ method: 'PUT' }))
  })

  it('delete sends DELETE', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 204, text: () => Promise.resolve('') }))
    const api = await getApi()
    const result = await api.peopleApi.delete('p1')
    expect(result.data).toBeUndefined()
  })
})

describe('rolesApi', () => {
  it('list fetches roles', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: true, status: 200,
      text: () => Promise.resolve(JSON.stringify({ data: [{ id: 'r1', name: 'Admin' }] })),
      json: () => Promise.resolve({ data: [{ id: 'r1', name: 'Admin' }] }),
    }))
    const api = await getApi()
    const result = await api.rolesApi.list()
    expect(result.data).toHaveLength(1)
  })

  it('create sends POST', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve('{}'), json: () => Promise.resolve({}) }))
    const api = await getApi()
    await api.rolesApi.create({ name: 'New Role', permissions: [] })
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:81/api/v1/roles', expect.objectContaining({ method: 'POST' }))
  })

  it('update sends PUT', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve('{}'), json: () => Promise.resolve({}) }))
    const api = await getApi()
    await api.rolesApi.update('r1', { name: 'Updated', permissions: [] })
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:81/api/v1/roles/r1', expect.objectContaining({ method: 'PUT' }))
  })

  it('delete sends DELETE', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 204, text: () => Promise.resolve('') }))
    const api = await getApi()
    const result = await api.rolesApi.delete('r1')
    expect(result.data).toBeUndefined()
  })
})

describe('configApi', () => {
  it('get fetches config', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: true, status: 200,
      text: () => Promise.resolve(JSON.stringify({ data: { churchName: 'Test', defaultCurrency: 'NGN' } })),
      json: () => Promise.resolve({ data: { churchName: 'Test', defaultCurrency: 'NGN' } }),
    }))
    const api = await getApi()
    const result = await api.configApi.get()
    expect(result.data?.churchName).toBe('Test')
  })

  it('update sends PUT', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve('{}'), json: () => Promise.resolve({}) }))
    const api = await getApi()
    await api.configApi.update({ churchName: 'Updated', churchAddress: '', defaultCurrency: 'USD' })
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:81/api/v1/system/config', expect.objectContaining({ method: 'PUT' }))
  })
})

describe('dashboardApi', () => {
  it('getCounters fetches counters', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: true, status: 200,
      text: () => Promise.resolve(JSON.stringify({ data: { members: 10 } })),
      json: () => Promise.resolve({ data: { members: 10 } }),
    }))
    const api = await getApi()
    const result = await api.dashboardApi.getCounters()
    expect(result.data?.members).toBe(10)
  })
})

describe('contributionApi', () => {
  it('listRequests', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve('[]'), json: () => Promise.resolve([]) }))
    const api = await getApi()
    await api.contributionApi.listRequests()
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:82/api/v1/contribution-requests', expect.any(Object))
  })

  it('listContributions with churchId', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve('[]'), json: () => Promise.resolve([]) }))
    const api = await getApi()
    await api.contributionApi.listContributions({ churchId: 'c1' })
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:82/api/v1/contributions?churchId=c1', expect.any(Object))
  })

  it('recordContribution sends POST', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve('{}'), json: () => Promise.resolve({}) }))
    const api = await getApi()
    await api.contributionApi.recordContribution({ amount: 100 })
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:82/api/v1/contributions', expect.objectContaining({ method: 'POST' }))
  })

  it('createRequest sends POST', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve('{}'), json: () => Promise.resolve({}) }))
    const api = await getApi()
    await api.contributionApi.createRequest({ title: 'Building Fund' })
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:82/api/v1/contribution-requests', expect.objectContaining({ method: 'POST' }))
  })

  it('listRequests with churchId param', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve('[]'), json: () => Promise.resolve([]) }))
    const api = await getApi()
    await api.contributionApi.listRequests({ churchId: 'c1' })
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:82/api/v1/contribution-requests?churchId=c1', expect.any(Object))
  })

  it('listContributions without churchId', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve('[]'), json: () => Promise.resolve([]) }))
    const api = await getApi()
    await api.contributionApi.listContributions()
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:82/api/v1/contributions', expect.any(Object))
  })

  it('getRequest fetches by id', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: true, status: 200,
      text: () => Promise.resolve(JSON.stringify({ data: { id: 'cr1' } })),
      json: () => Promise.resolve({ data: { id: 'cr1' } }),
    }))
    const api = await getApi()
    const result = await api.contributionApi.getRequest('cr1')
    expect(result.data?.id).toBe('cr1')
  })
})

describe('announcementApi', () => {
  it('list fetches announcements', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve('[]'), json: () => Promise.resolve([]) }))
    const api = await getApi()
    await api.announcementApi.list()
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:82/api/v1/announcements', expect.any(Object))
  })

  it('get fetches by id', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: true, status: 200,
      text: () => Promise.resolve(JSON.stringify({ data: { id: 'a1' } })),
      json: () => Promise.resolve({ data: { id: 'a1' } }),
    }))
    const api = await getApi()
    const result = await api.announcementApi.get('a1')
    expect(result.data?.id).toBe('a1')
  })

  it('create sends POST', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve('{}'), json: () => Promise.resolve({}) }))
    const api = await getApi()
    await api.announcementApi.create({ title: 'News' })
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:82/api/v1/announcements', expect.objectContaining({ method: 'POST' }))
  })

  it('update sends PUT', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve('{}'), json: () => Promise.resolve({}) }))
    const api = await getApi()
    await api.announcementApi.update('a1', { title: 'Updated' })
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:82/api/v1/announcements/a1', expect.objectContaining({ method: 'PUT' }))
  })

  it('acknowledge sends POST', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve('{}'), json: () => Promise.resolve({}) }))
    const api = await getApi()
    await api.announcementApi.acknowledge('a1')
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:82/api/v1/announcements/a1/acknowledgments', expect.objectContaining({ method: 'POST' }))
  })

  it('listEvents fetches events', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve('[]'), json: () => Promise.resolve([]) }))
    const api = await getApi()
    await api.announcementApi.listEvents()
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:82/api/v1/events', expect.any(Object))
  })

  it('createEvent sends POST', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve('{}'), json: () => Promise.resolve({}) }))
    const api = await getApi()
    await api.announcementApi.createEvent({ title: 'Event' })
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:82/api/v1/events', expect.objectContaining({ method: 'POST' }))
  })
})

describe('mediaApi', () => {
  it('listSermons', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve('[]'), json: () => Promise.resolve([]) }))
    const api = await getApi()
    await api.mediaApi.listSermons()
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:82/api/v1/sermons', expect.any(Object))
  })

  it('getSermon', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: true, status: 200,
      text: () => Promise.resolve(JSON.stringify({ data: { id: 's1' } })),
      json: () => Promise.resolve({ data: { id: 's1' } }),
    }))
    const api = await getApi()
    const result = await api.mediaApi.getSermon('s1')
    expect(result.data?.id).toBe('s1')
  })

  it('createSermon sends POST', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve('{}'), json: () => Promise.resolve({}) }))
    const api = await getApi()
    await api.mediaApi.createSermon({ title: 'Sermon' })
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:82/api/v1/sermons', expect.objectContaining({ method: 'POST' }))
  })

  it('publishSermon sends POST', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve('{}'), json: () => Promise.resolve({}) }))
    const api = await getApi()
    await api.mediaApi.publishSermon('s1')
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:82/api/v1/sermons/s1/publish', expect.objectContaining({ method: 'POST' }))
  })

  it('listMediaAssets', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve('[]'), json: () => Promise.resolve([]) }))
    const api = await getApi()
    await api.mediaApi.listMediaAssets()
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:82/api/v1/media-assets', expect.any(Object))
  })
})

describe('messagingApi', () => {
  it('listConversations', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve('[]'), json: () => Promise.resolve([]) }))
    const api = await getApi()
    await api.messagingApi.listConversations('u1')
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:82/api/v1/users/u1/conversations', expect.any(Object))
  })

  it('getMessages', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve('[]'), json: () => Promise.resolve([]) }))
    const api = await getApi()
    await api.messagingApi.getMessages('conv1')
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:82/api/v1/conversations/conv1/messages', expect.any(Object))
  })

  it('sendMessage sends POST', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve('{}'), json: () => Promise.resolve({}) }))
    const api = await getApi()
    await api.messagingApi.sendMessage('conv1', { content: 'Hello' })
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:82/api/v1/conversations/conv1/messages', expect.objectContaining({ method: 'POST' }))
  })

  it('createConversation sends POST', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve('{}'), json: () => Promise.resolve({}) }))
    const api = await getApi()
    await api.messagingApi.createConversation({ participantIds: ['u1'] })
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:82/api/v1/conversations', expect.objectContaining({ method: 'POST' }))
  })
})

describe('notificationApi', () => {
  it('listTemplates', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve('[]'), json: () => Promise.resolve([]) }))
    const api = await getApi()
    await api.notificationApi.listTemplates()
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:82/api/v1/notifications/templates', expect.any(Object))
  })
})

describe('auditApi', () => {
  it('listEvents', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve('[]'), json: () => Promise.resolve([]) }))
    const api = await getApi()
    await api.auditApi.listEvents()
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:82/api/v1/audit-events', expect.any(Object))
  })
})

describe('paymentApi', () => {
  it('initialize sends POST', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: true, status: 200,
      text: () => Promise.resolve(JSON.stringify({ data: { reference: 'ref-1' } })),
      json: () => Promise.resolve({ data: { reference: 'ref-1' } }),
    }))
    const api = await getApi()
    const result = await api.paymentApi.initialize({ amount: 100 })
    expect(result.data).toEqual({ reference: 'ref-1' })
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:82/api/v1/payments/initialize', expect.objectContaining({ method: 'POST' }))
  })

  it('getStatus', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: true, status: 200,
      text: () => Promise.resolve(JSON.stringify({ data: { status: 'completed' } })),
      json: () => Promise.resolve({ data: { status: 'completed' } }),
    }))
    const api = await getApi()
    const result = await api.paymentApi.getStatus('ref-1')
    expect(result.data?.status).toBe('completed')
  })
})

describe('workflowApi', () => {
  it('getPendingTasks', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: true, status: 200,
      text: () => Promise.resolve(JSON.stringify({ data: [] })),
      json: () => Promise.resolve({ data: [] }),
    }))
    const api = await getApi()
    const result = await api.workflowApi.getPendingTasks()
    expect(result.data).toEqual([])
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:82/api/v1/workflows/tasks/my-pending', expect.any(Object))
  })

  it('startWorkflow sends POST', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve('{}'), json: () => Promise.resolve({}) }))
    const api = await getApi()
    await api.workflowApi.startWorkflow({ type: 'APPROVAL' })
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:82/api/v1/workflows/start', expect.objectContaining({ method: 'POST' }))
  })

  it('takeAction sends POST', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve('{}'), json: () => Promise.resolve({}) }))
    const api = await getApi()
    await api.workflowApi.takeAction('step-1', { action: 'APPROVE' })
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:82/api/v1/workflows/steps/step-1/action', expect.objectContaining({ method: 'POST' }))
  })
})

describe('mediaApi edge cases', () => {
  it('uploadMediaAsset sends POST', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve('{}'), json: () => Promise.resolve({}) }))
    const api = await getApi()
    await api.mediaApi.uploadMediaAsset({ title: 'Photo' })
    expect(mockFetch).toHaveBeenCalledWith('http://localhost:82/api/v1/media-assets', expect.objectContaining({ method: 'POST' }))
  })
})

describe('401 retry edge cases', () => {
  it('handles queued request with 204 response', async () => {
    localStorage.setItem('accessToken', 'expired')
    localStorage.setItem('refreshToken', 'good-refresh')

    mockFetch.mockResolvedValueOnce(mockResponse({ ok: false, status: 401, text: () => Promise.resolve(JSON.stringify({ message: 'Unauthorized' })), json: () => Promise.resolve({ message: 'Unauthorized' }) }))
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: false, status: 401, text: () => Promise.resolve(JSON.stringify({ message: 'Unauthorized' })), json: () => Promise.resolve({ message: 'Unauthorized' }) }))
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve(JSON.stringify({ data: { accessToken: 'new-token', refreshToken: 'new-refresh' } })), json: () => Promise.resolve({ data: { accessToken: 'new-token', refreshToken: 'new-refresh' } }) }))
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve(JSON.stringify({ data: {} })), json: () => Promise.resolve({ data: {} }) }))
    // Queued retry returns 204
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 204, text: () => Promise.resolve('') }))

    const api = await getApi()
    const results = await Promise.allSettled([
      api.dashboardApi.getCounters(),
      api.dashboardApi.getCounters(),
    ])

    expect(results[0].status).toBe('fulfilled')
    expect(results[1].status).toBe('fulfilled')
  })

  it('handles queued request retry failure', async () => {
    localStorage.setItem('accessToken', 'expired')
    localStorage.setItem('refreshToken', 'good-refresh')

    // First request returns 401 (triggers refresh)
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: false, status: 401, text: () => Promise.resolve(JSON.stringify({ message: 'Unauthorized' })), json: () => Promise.resolve({ message: 'Unauthorized' }) }))
    // Second request returns 401 (enters queue since refresh in progress)
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: false, status: 401, text: () => Promise.resolve(JSON.stringify({ message: 'Unauthorized' })), json: () => Promise.resolve({ message: 'Unauthorized' }) }))
    // Refresh succeeds
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve(JSON.stringify({ data: { accessToken: 'new-token', refreshToken: 'new-refresh' } })), json: () => Promise.resolve({ data: { accessToken: 'new-token', refreshToken: 'new-refresh' } }) }))
    // First retry succeeds
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve(JSON.stringify({ data: {} })), json: () => Promise.resolve({ data: {} }) }))
    // Queued retry FAILS
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: false, status: 500, text: () => Promise.resolve(JSON.stringify({})), json: () => Promise.resolve({}) }))

    const api = await getApi()
    const [r1, r2] = await Promise.allSettled([
      api.dashboardApi.getCounters(),
      api.dashboardApi.getCounters(),
    ])

    expect(r1.status).toBe('fulfilled')
    expect(r2.status).toBe('fulfilled')
    // The queued request should have an error
    const val2 = (r2 as PromiseFulfilledResult<any>).value
    expect(val2.error).toMatch(/Request failed after token refresh/)
  })

  it('handles refresh returning non-ok response', async () => {
    localStorage.setItem('accessToken', 'expired')
    localStorage.setItem('refreshToken', 'good-refresh')

    mockFetch.mockResolvedValueOnce(mockResponse({ ok: false, status: 401, text: () => Promise.resolve(JSON.stringify({ message: 'Unauthorized' })), json: () => Promise.resolve({ message: 'Unauthorized' }) }))
    // Refresh returns non-ok
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: false, status: 500, text: () => Promise.resolve(''), json: () => Promise.resolve({}) }))

    const originalLocation = window.location
    // @ts-expect-error
    delete window.location
    window.location = { ...originalLocation, href: '' }

    const api = await getApi()
    const result = await api.dashboardApi.getCounters()
    expect(result.error).toMatch(/Session expired/)
  })

  it('handles refresh returning ok but missing accessToken', async () => {
    localStorage.setItem('accessToken', 'expired')
    localStorage.setItem('refreshToken', 'good-refresh')

    mockFetch.mockResolvedValueOnce(mockResponse({ ok: false, status: 401, text: () => Promise.resolve(JSON.stringify({ message: 'Unauthorized' })), json: () => Promise.resolve({ message: 'Unauthorized' }) }))
    // Refresh succeeds but body has no accessToken
    mockFetch.mockResolvedValueOnce(mockResponse({ ok: true, status: 200, text: () => Promise.resolve(JSON.stringify({ data: { message: 'ok' } })), json: () => Promise.resolve({ data: { message: 'ok' } }) }))

    const originalLocation = window.location
    // @ts-expect-error
    delete window.location
    window.location = { ...originalLocation, href: '' }

    const api = await getApi()
    const result = await api.dashboardApi.getCounters()
    expect(result.error).toMatch(/Session expired/)
  })

  it('handles network error during token refresh', async () => {
    localStorage.setItem('accessToken', 'expired')
    localStorage.setItem('refreshToken', 'good-refresh')

    mockFetch.mockResolvedValueOnce(mockResponse({ ok: false, status: 401, text: () => Promise.resolve(JSON.stringify({ message: 'Unauthorized' })), json: () => Promise.resolve({ message: 'Unauthorized' }) }))
    // Refresh fetch fails
    mockFetch.mockRejectedValueOnce(new Error('Network error during refresh'))

    const originalLocation = window.location
    // @ts-expect-error
    delete window.location
    window.location = { ...originalLocation, href: '' }

    const api = await getApi()
    const result = await api.dashboardApi.getCounters()

    expect(result.error).toMatch(/Session expired/)
    expect(window.location.href).toBe('/login')
  })
})
