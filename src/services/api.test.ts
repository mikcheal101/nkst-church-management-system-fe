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
  } as Response
}

beforeEach(() => {
  mockFetch.mockReset()
  localStorage.clear()
})

async function getApi() {
  return await import('./api')
}

describe('request()', () => {
  it('sends GET with default headers', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: true,
      status: 200,
      text: () => Promise.resolve(JSON.stringify({ id: '1' })),
      json: () => Promise.resolve({ id: '1' }),
    }))
    const api = await getApi()
    const authApi = api.authApi
    const result = await authApi.getRoles('user-1')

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
      ok: true,
      status: 200,
      text: () => Promise.resolve(JSON.stringify({})),
      json: () => Promise.resolve({}),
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
      ok: false,
      status: 401,
      text: () => Promise.resolve(JSON.stringify({ message: 'Unauthorized' })),
      json: () => Promise.resolve({ message: 'Unauthorized' }),
    }))
    const api = await getApi()
    const result = await api.authApi.login({ username: 'test', password: 'wrong' })

    expect(result.data).toBeUndefined()
    expect(result.error).toBe('Unauthorized')
  })

  it('returns empty on 204', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: true,
      status: 204,
      text: () => Promise.resolve(''),
    }))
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
})

describe('authApi', () => {
  it('register sends POST', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: true,
      status: 200,
      text: () => Promise.resolve(JSON.stringify({ data: { message: 'User registered' } })),
      json: () => Promise.resolve({ data: { message: 'User registered' } }),
    }))
    const api = await getApi()
    const result = await api.authApi.register({
      username: 'newuser',
      password: 'secret',
    })

    expect(result.data).toEqual({ message: 'User registered' })
    expect(mockFetch).toHaveBeenCalledWith(
      'http://localhost:81/api/v1/auth/register',
      expect.objectContaining({ method: 'POST' }),
    )
  })
})

describe('churchApi', () => {
  it('list sends GET to churches with pagination', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: true,
      status: 200,
      text: () => Promise.resolve(JSON.stringify({ data: { content: [{ id: 1, name: 'Main Church', address: '123 St' }], totalPages: 1, totalElements: 1, number: 0, size: 10, last: true, first: true, empty: false } })),
      json: () => Promise.resolve({ data: { content: [{ id: 1, name: 'Main Church', address: '123 St' }], totalPages: 1, totalElements: 1, number: 0, size: 10, last: true, first: true, empty: false } }),
    }))
    const api = await getApi()
    const result = await api.churchApi.list()

    expect(result.data?.content).toHaveLength(1)
    expect(mockFetch).toHaveBeenCalledWith(
      'http://localhost:82/api/v1/churches?page=0&size=10',
      expect.any(Object),
    )
  })
})

describe('peopleApi', () => {
  it('list with churchId param', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: true,
      status: 200,
      text: () => Promise.resolve(JSON.stringify({ data: [] })),
      json: () => Promise.resolve({ data: [] }),
    }))
    const api = await getApi()
    await api.peopleApi.list({ churchId: 'church-1' })

    expect(mockFetch).toHaveBeenCalledWith(
      'http://localhost:82/api/v1/people?churchId=church-1',
      expect.any(Object),
    )
  })
})

describe('paymentApi', () => {
  it('initialize sends POST', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: true,
      status: 200,
      text: () => Promise.resolve(JSON.stringify({ data: { reference: 'ref-1' } })),
      json: () => Promise.resolve({ data: { reference: 'ref-1' } }),
    }))
    const api = await getApi()
    const result = await api.paymentApi.initialize({ amount: 100 })

    expect(result.data).toEqual({ reference: 'ref-1' })
    expect(mockFetch).toHaveBeenCalledWith(
      'http://localhost:82/api/v1/payments/initialize',
      expect.objectContaining({ method: 'POST' }),
    )
  })
})

describe('workflowApi', () => {
  it('getPendingTasks', async () => {
    mockFetch.mockResolvedValueOnce(mockResponse({
      ok: true,
      status: 200,
      text: () => Promise.resolve(JSON.stringify({ data: [] })),
      json: () => Promise.resolve({ data: [] }),
    }))
    const api = await getApi()
    const result = await api.workflowApi.getPendingTasks()

    expect(result.data).toEqual([])
    expect(mockFetch).toHaveBeenCalledWith(
      'http://localhost:82/api/v1/workflows/tasks/my-pending',
      expect.any(Object),
    )
  })
})
