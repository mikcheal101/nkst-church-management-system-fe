import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { churchApi, type Church, type ChurchRequest, type PageResponse } from '../services/api'
import { unwrap } from './useApi'

export function useChurches(page: number, size = 10) {
  return useQuery<PageResponse<Church>>({
    queryKey: ['churches', page, size],
    queryFn: () => unwrap(churchApi.list(page, size)),
    placeholderData: (prev) => prev,
  })
}

export function useAllChurches(size = 200) {
  return useQuery<PageResponse<Church>>({
    queryKey: ['churches', 'all', size],
    queryFn: () => unwrap(churchApi.list(0, size)),
  })
}

export function useCreateChurch() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: ChurchRequest) => unwrap(churchApi.create(data)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['churches'] }),
  })
}

export function useUpdateChurch() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: ChurchRequest }) => unwrap(churchApi.update(id, data)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['churches'] }),
  })
}

export function useDeleteChurch() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => unwrap(churchApi.delete(id)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['churches'] }),
  })
}
