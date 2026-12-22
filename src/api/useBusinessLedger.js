import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import useAxiosSecure from '../hooks/useAxiosSecure';

export const useBusinessLedger = (shopId, month) => {
  const axiosSecure = useAxiosSecure();
  return useQuery({
    queryKey: ['business-ledger', shopId, month],
    queryFn: async () => {
      const { data } = await axiosSecure.get(`/api/business-ledger/${shopId}`, {
        params: { month },
      });
      return data;
    },
    enabled: !!shopId && !!month,
    placeholderData: previousData => previousData,
  });
};

export const useCreateLedgerEntry = () => {
  const axiosSecure = useAxiosSecure();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async entry => {
      const { data } = await axiosSecure.post('/api/business-ledger/entries', entry);
      return data;
    },
    onSuccess: (_, variables) => queryClient.invalidateQueries({ queryKey: ['business-ledger', variables.shopId] }),
    onError: error => console.error('Create Ledger Entry Error:', error.response?.data || error.message),
  });
};

export const useDeleteLedgerEntry = () => {
  const axiosSecure = useAxiosSecure();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id }) => {
      const { data } = await axiosSecure.delete(`/api/business-ledger/entries/${id}`);
      return data;
    },
    onSuccess: (_, variables) => queryClient.invalidateQueries({ queryKey: ['business-ledger', variables.shopId] }),
    onError: error => console.error('Delete Ledger Entry Error:', error.response?.data || error.message),
  });
};

export const useUpdateLedgerBalances = () => {
  const axiosSecure = useAxiosSecure();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ shopId, receivable, payable }) => {
      const { data } = await axiosSecure.patch(`/api/business-ledger/${shopId}/balances`, { receivable, payable });
      return data;
    },
    onSuccess: (_, variables) => queryClient.invalidateQueries({ queryKey: ['business-ledger', variables.shopId] }),
    onError: error => console.error('Update Ledger Balances Error:', error.response?.data || error.message),
  });
};
