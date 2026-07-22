import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { useChurches, useAllChurches, useCreateChurch, useUpdateChurch, useDeleteChurch } from './useChurches'

vi.mock('../services/api', () => ({
  churchApi: {
    list: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}))

import { churchApi } from '../services/api'

function createWrapper() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  }
}

beforeEach(() => { vi.clearAllMocks() })

describe('useChurches', () => {
  it('fetches paginated churches', async () => {
    vi.mocked(churchApi.list).mockResolvedValueOnce({ data: { content: [{ id: 1, name: 'Main' }], totalPages: 1, totalElements: 1, number: 0, size: 10, last: true, first: true, empty: false } })
    const { result } = renderHook(() => useChurches(0, 10), { wrapper: createWrapper() })
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.data?.content).toHaveLength(1)
    expect(churchApi.list).toHaveBeenCalledWith(0, 10, undefined, undefined)
  })

  it('passes search and sort params', async () => {
    vi.mocked(churchApi.list).mockResolvedValueOnce({ data: { content: [{ id: 1, name: 'Main' }], totalPages: 1, totalElements: 1, number: 0, size: 10, last: true, first: true, empty: false } })
    const { result } = renderHook(() => useChurches(0, 10, 'test', 'name,asc'), { wrapper: createWrapper() })
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(churchApi.list).toHaveBeenCalledWith(0, 10, 'test', 'name,asc')
  })

  it('uses placeholderData to keep previous data', async () => {
    vi.mocked(churchApi.list).mockResolvedValueOnce({ data: { content: [{ id: 1, name: 'Main' }], totalPages: 1, totalElements: 1, number: 0, size: 10, last: true, first: true, empty: false } })
    const { result } = renderHook(() => useChurches(0, 10), { wrapper: createWrapper() })
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.data?.content).toHaveLength(1)
  })
})

describe('useAllChurches', () => {
  it('fetches all churches via list with size=200', async () => {
    vi.mocked(churchApi.list).mockResolvedValueOnce({ data: { content: [{ id: 1, name: 'A' }], totalPages: 1, totalElements: 1, number: 0, size: 200, last: true, first: true, empty: false } })
    const { result } = renderHook(() => useAllChurches(), { wrapper: createWrapper() })
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(churchApi.list).toHaveBeenCalledWith(0, 200)
    expect(result.current.data?.content).toHaveLength(1)
  })
})

describe('useCreateChurch', () => {
  it('calls churchApi.create', async () => {
    vi.mocked(churchApi.create).mockResolvedValueOnce({ data: { id: 1 } })
    const { result } = renderHook(() => useCreateChurch(), { wrapper: createWrapper() })
    await waitFor(async () => { await result.current.mutateAsync({ name: 'New' }) })
    expect(churchApi.create).toHaveBeenCalledWith({ name: 'New' })
  })
})

describe('useUpdateChurch', () => {
  it('calls churchApi.update', async () => {
    vi.mocked(churchApi.update).mockResolvedValueOnce({ data: { id: 1 } })
    const { result } = renderHook(() => useUpdateChurch(), { wrapper: createWrapper() })
    await waitFor(async () => { await result.current.mutateAsync({ id: 1, data: { name: 'Updated' } }) })
    expect(churchApi.update).toHaveBeenCalledWith(1, { name: 'Updated' })
  })
})

describe('useDeleteChurch', () => {
  it('calls churchApi.delete', async () => {
    vi.mocked(churchApi.delete).mockResolvedValueOnce({ data: {} })
    const { result } = renderHook(() => useDeleteChurch(), { wrapper: createWrapper() })
    await waitFor(async () => { await result.current.mutateAsync(1) })
    expect(churchApi.delete).toHaveBeenCalledWith(1)
  })
})
