import { useQuery } from '@tanstack/react-query'
import api from '@/lib/api'

export function useVolunteers() {
  const { data, isLoading, refetch, error } = useQuery({
    queryKey: ['volunteers'],
    queryFn: async () => {
      const { data } = await api.get('/scanner/volunteers')
      return data.volunteers
    },
  })
  return { data, isLoading, refetch, error }
}
