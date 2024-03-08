import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'

export function useSecrets() {
  return useQuery({ queryKey: ['secrets'], queryFn: api.secrets.list, refetchInterval: 30_000 })
}

export function useSecret(id: string) {
  return useQuery({ queryKey: ['secrets', id], queryFn: () => api.secrets.get(id) })
}

export function useSecretJobs(id: string) {
  return useQuery({ queryKey: ['jobs', id], queryFn: () => api.secrets.jobs(id), refetchInterval: 10_000 })
}

export function useAllJobs() {
  return useQuery({ queryKey: ['jobs'], queryFn: () => api.rotation.jobs(), refetchInterval: 10_000 })
}

export function useAudit(secretId?: string) {
  return useQuery({
    queryKey: ['audit', secretId],
    queryFn: () => api.audit.list(secretId),
    refetchInterval: 30_000,
  })
}

export function useRotate() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (secretId: string) => api.rotation.trigger(secretId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['secrets'] })
      qc.invalidateQueries({ queryKey: ['jobs'] })
    },
  })
}

export function useCreateSecret() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.secrets.create,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['secrets'] }),
  })
}

export function useDeleteSecret() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: api.secrets.delete,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['secrets'] }),
  })
}
