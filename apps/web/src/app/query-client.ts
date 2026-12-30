import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { isTransient, isUnauthenticated } from '../api/client';

export function createQueryClient(onSessionLost: (client: QueryClient) => void): QueryClient {
  // Any request may be the one that finds out the session has ended.
  const onError = (error: unknown) => {
    if (isUnauthenticated(error)) onSessionLost(client);
  };
  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: (failures, error) => isTransient(error) && failures < 2,
      },
      // A repeated write could register the same thing twice, so the user decides. `always`:
      // offline it fails at once instead of waiting and being sent later.
      mutations: { retry: false, networkMode: 'always' },
    },
  });
  return client;
}
