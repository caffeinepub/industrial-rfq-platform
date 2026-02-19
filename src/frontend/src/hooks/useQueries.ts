import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useActor } from './useActor';
import { useInternetIdentity } from './useInternetIdentity';
import type { Rfq, RfqStatus, Quote, UserProfile, DeliveryTimeline, RfqId, VendorId } from '../backend';
import { Principal } from '@dfinity/principal';

// User Profile Queries
export function useGetCallerUserProfile() {
  const { actor, isFetching: actorFetching } = useActor();

  const query = useQuery<UserProfile | null>({
    queryKey: ['currentUserProfile'],
    queryFn: async () => {
      if (!actor) throw new Error('Actor not available');
      return actor.getCallerUserProfile();
    },
    enabled: !!actor && !actorFetching,
    retry: false,
  });

  return {
    ...query,
    isLoading: actorFetching || query.isLoading,
    isFetched: !!actor && query.isFetched,
  };
}

export function useSaveCallerUserProfile() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (profile: UserProfile) => {
      if (!actor) throw new Error('Actor not available');
      return actor.saveCallerUserProfile(profile);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['currentUserProfile'] });
    },
  });
}

export function useGetUserProfile(userId: Principal | null) {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery<UserProfile | null>({
    queryKey: ['userProfile', userId?.toString()],
    queryFn: async () => {
      if (!actor || !userId) return null;
      return actor.getUserProfile(userId);
    },
    enabled: !!actor && !actorFetching && !!userId,
  });
}

// RFQ Queries
export function useListRfqsByStatus(status: RfqStatus) {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery<Rfq[]>({
    queryKey: ['rfqs', status],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listRfqsByStatus(status);
    },
    enabled: !!actor && !actorFetching,
  });
}

export function useGetRfq(id: bigint | null) {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery<Rfq | null>({
    queryKey: ['rfq', id?.toString()],
    queryFn: async () => {
      if (!actor || id === null) return null;
      try {
        return await actor.getRfq(id);
      } catch (error) {
        console.error('Error fetching RFQ:', error);
        return null;
      }
    },
    enabled: !!actor && !actorFetching && id !== null,
    retry: false,
  });
}

export function useCreateRfq() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: {
      title: string;
      description: string;
      category: string;
      specifications: string;
      quantity: bigint;
      preferredDeliveryDate: bigint;
      quoteDeadline: bigint;
    }) => {
      if (!actor) throw new Error('Actor not available');
      return actor.createRfq(
        params.title,
        params.description,
        params.category,
        params.specifications,
        params.quantity,
        params.preferredDeliveryDate,
        params.quoteDeadline
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['rfqs'] });
    },
  });
}

export function useUpdateRfqStatus() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: { rfqId: RfqId; newStatus: RfqStatus }) => {
      if (!actor) throw new Error('Actor not available');
      return actor.updateRfqStatus(params.rfqId, params.newStatus);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['rfqs'] });
      queryClient.invalidateQueries({ queryKey: ['rfq', variables.rfqId.toString()] });
    },
  });
}

// Quotation Queries
export function useGetQuotationsForRfq(rfqId: bigint | null) {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery<Quote[]>({
    queryKey: ['quotations', 'rfq', rfqId?.toString()],
    queryFn: async () => {
      if (!actor || rfqId === null) return [];
      try {
        return await actor.getQuotationsForRfq(rfqId);
      } catch (error) {
        console.error('Error fetching quotations:', error);
        return [];
      }
    },
    enabled: !!actor && !actorFetching && rfqId !== null,
    retry: false,
  });
}

export function useGetQuotationsByVendor(vendorId: VendorId | null) {
  const { actor, isFetching: actorFetching } = useActor();

  return useQuery<Quote[]>({
    queryKey: ['quotations', 'vendor', vendorId?.toString()],
    queryFn: async () => {
      if (!actor || !vendorId) return [];
      try {
        return await actor.getQuotationsByVendor(vendorId);
      } catch (error) {
        console.error('Error fetching vendor quotations:', error);
        return [];
      }
    },
    enabled: !!actor && !actorFetching && !!vendorId,
    retry: false,
  });
}

export function useSubmitQuotation() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: {
      associatedRfqId: RfqId;
      unitPrice: bigint;
      totalPrice: bigint;
      deliveryTimeline: DeliveryTimeline;
      termsAndConditions: string;
      validityPeriod: bigint;
    }) => {
      if (!actor) throw new Error('Actor not available');
      return actor.submitQuotation(
        params.associatedRfqId,
        params.unitPrice,
        params.totalPrice,
        params.deliveryTimeline,
        params.termsAndConditions,
        params.validityPeriod
      );
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['quotations', 'rfq', variables.associatedRfqId.toString()] });
      queryClient.invalidateQueries({ queryKey: ['quotations', 'vendor'] });
    },
  });
}
