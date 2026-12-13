import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { api, unwrap } from './api';
import { useAuth } from './auth-context';

/** Saved-property ids plus an optimistic toggle shared by every heart in the app. */
export function useFavorites() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const ids = useQuery({
    queryKey: ['favorites', 'ids', user?.id],
    enabled: !!user,
    queryFn: () => api.GET('/api/v1/favorites/ids').then(unwrap),
  });
  const toggle = useMutation({
    mutationFn: async ({ id, saved }: { id: string; saved: boolean }) => {
      if (saved) await api.DELETE('/api/v1/favorites/{propertyId}', { params: { path: { propertyId: id } } });
      else await api.PUT('/api/v1/favorites/{propertyId}', { params: { path: { propertyId: id } } });
    },
    onMutate: async ({ id, saved }) => {
      const key = ['favorites', 'ids', user?.id];
      qc.setQueryData<string[]>(key, (old = []) => (saved ? old.filter((x) => x !== id) : [id, ...old]));
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['favorites'] }),
  });
  const set = new Set(ids.data ?? []);
  return {
    isSaved: (id?: string) => !!id && set.has(id),
    toggle: (id: string) => (user ? toggle.mutate({ id, saved: set.has(id) }) : router.push('/login')),
  };
}
