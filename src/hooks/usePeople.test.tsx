import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { usePeopleList, useCreatePerson, useUpdatePerson, useDeletePerson } from './usePeople'

vi.mock('../services/api', () => ({
  peopleApi: {
    list: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}))

import { peopleApi } from '../services/api'

function createWrapper() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  }
}

beforeEach(() => { vi.clearAllMocks() })

describe('usePeopleList', () => {
  it('fetches people', async () => {
    vi.mocked(peopleApi.list).mockResolvedValueOnce({ data: [{ id: 'p1', firstName: 'John' }] })
    const { result } = renderHook(() => usePeopleList(), { wrapper: createWrapper() })
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.data).toEqual([{ id: 'p1', firstName: 'John' }])
  })
})

describe('useCreatePerson', () => {
  it('calls peopleApi.create', async () => {
    vi.mocked(peopleApi.create).mockResolvedValueOnce({ data: { id: 'p1' } })
    const { result } = renderHook(() => useCreatePerson(), { wrapper: createWrapper() })
    await waitFor(async () => { await result.current.mutateAsync({ firstName: 'John' }) })
    expect(peopleApi.create).toHaveBeenCalledWith({ firstName: 'John' })
  })
})

describe('useUpdatePerson', () => {
  it('calls peopleApi.update', async () => {
    vi.mocked(peopleApi.update).mockResolvedValueOnce({ data: { id: 'p1' } })
    const { result } = renderHook(() => useUpdatePerson(), { wrapper: createWrapper() })
    await waitFor(async () => { await result.current.mutateAsync({ id: 'p1', data: { firstName: 'Jane' } }) })
    expect(peopleApi.update).toHaveBeenCalledWith('p1', { firstName: 'Jane' })
  })
})

describe('useDeletePerson', () => {
  it('calls peopleApi.delete', async () => {
    vi.mocked(peopleApi.delete).mockResolvedValueOnce({ data: {} })
    const { result } = renderHook(() => useDeletePerson(), { wrapper: createWrapper() })
    await waitFor(async () => { await result.current.mutateAsync('p1') })
    expect(peopleApi.delete).toHaveBeenCalledWith('p1')
  })
})
