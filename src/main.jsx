import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';

import './index.css';
import router from './router/router';
import { ContextProvider } from './Context/ContextProvider';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // data is fresh for 5 minutes
      gcTime: 1000 * 60 * 60 * 24,
      refetchOnWindowFocus: false,
      retry: 1,
      networkMode: 'online',
    },
  },
});

const persister = createAsyncStoragePersister({
  storage: window.localStorage,
  key: 'ponno-khata-cache-v3',
  throttleTime: 1000,
});

const PERSISTED_QUERY_KEYS = new Set(['grouped-products', 'categories']);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{
        persister,
        maxAge: 1000 * 60 * 60 * 24,
        buster: 'v3',
        dehydrateOptions: {
          shouldDehydrateQuery: query =>
            query.state.status === 'success' &&
            PERSISTED_QUERY_KEYS.has(query.queryKey[0]),
        },
      }}
    >
      <ContextProvider>
        <RouterProvider router={router} />
      </ContextProvider>
    </PersistQueryClientProvider>
  </StrictMode>,
);
