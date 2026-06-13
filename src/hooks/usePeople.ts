import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { peopleApi, type Person } from '../services/api'
import { unwrap } from './useApi'

export function usePeopleList(params?: { churchId?: string }) {
  return useQuery<Person[]>({
    queryKey: ['people', params],
    queryFn: () => unwrap(peopleApi.list(params)),
  })
}

export function useCreatePerson() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: Partial<Person>) => unwrap(peopleApi.create(data)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['people'] }),
  })
}

export function useUpdatePerson() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Person> }) => unwrap(peopleApi.update(id, data)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['people'] }),
  })
}

export function useDeletePerson() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => unwrap(peopleApi.delete(id)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['people'] }),
  })
}
