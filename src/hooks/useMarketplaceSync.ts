import { useCallback, useEffect, useState } from 'react';
import {
  SEEDED_BUYER_REQUIREMENTS,
  SEEDED_CONTRACTS,
  SEEDED_LISTINGS,
} from '../data/seedData';
import {
  marketplaceRepository,
  type CompressedPhotoPayload,
} from '../repositories/marketplaceRepository';
import { checkServerReachability, runSyncCycle } from '../services/syncEngine';
import type {
  BuyerRequirement,
  ConnectivityState,
  DealContract,
  FarmerListing,
  Grade,
  PendingPhoto,
} from '../types';

export function useMarketplaceSync() {
  const [isReachable, setIsReachable] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [simulatedOffline, setSimulatedOffline] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [justSynced, setJustSynced] = useState<boolean>(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | undefined>(undefined);
  const [pendingCount, setPendingCount] = useState<number>(0);

  const [listings, setListings] = useState<FarmerListing[]>(SEEDED_LISTINGS);
  const [buyerRequirements, setBuyerRequirements] = useState<BuyerRequirement[]>(
    SEEDED_BUYER_REQUIREMENTS,
  );
  const [contracts, setContracts] = useState<DealContract[]>(SEEDED_CONTRACTS);
  const [pendingPhotos, setPendingPhotos] = useState<PendingPhoto[]>([]);

  const isOnline = isReachable && !simulatedOffline;

  const refresh = useCallback(async () => {
    const snap = await marketplaceRepository.loadSnapshot();
    setListings(snap.listings);
    setBuyerRequirements(snap.buyerRequirements);
    setContracts(snap.contracts);
    setPendingPhotos(snap.pendingPhotos);
    setPendingCount(snap.pendingSyncCount);
  }, []);

  const triggerSync = useCallback(async () => {
    setIsSyncing(true);
    try {
      const result = await runSyncCycle(simulatedOffline);
      if (result.lastSyncedAt) {
        setLastSyncedAt(result.lastSyncedAt);
        setJustSynced(true);
        window.setTimeout(() => setJustSynced(false), 4000);
      }
      await refresh();
    } finally {
      setIsSyncing(false);
    }
  }, [refresh, simulatedOffline]);

  useEffect(() => {
    let active = true;
    (async () => {
      await marketplaceRepository.seedIfEmpty();
      if (!active) return;
      await refresh();
      const reachable = await checkServerReachability(simulatedOffline);
      if (!active) return;
      setIsReachable(reachable);
      if (reachable) {
        await triggerSync();
      }
    })();
    return () => {
      active = false;
    };
  }, [refresh, simulatedOffline, triggerSync]);

  useEffect(() => {
    const handleOnline = async () => {
      const ok = await checkServerReachability(simulatedOffline);
      setIsReachable(ok);
      if (ok) await triggerSync();
    };
    const handleOffline = () => setIsReachable(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [simulatedOffline, triggerSync]);

  const connectivityState: ConnectivityState = !isOnline
    ? 'OFFLINE'
    : isSyncing
      ? 'SYNCING'
      : pendingCount > 0
        ? 'SYNC_PENDING'
        : justSynced
          ? 'SYNCED'
          : 'ONLINE';

  const saveListing = async (
    listing: FarmerListing,
    isDraft: boolean,
    photoPayload?: CompressedPhotoPayload,
  ) => {
    await marketplaceRepository.saveListingAtomically(listing, isDraft, photoPayload);
    await refresh();
    if (!isDraft && isOnline) await triggerSync();
  };

  const retryPhoto = async (photoId: string) => {
    await marketplaceRepository.resetFailedPhotoForRetry(photoId);
    await refresh();
    if (isOnline) await triggerSync();
  };

  const addRequirement = async (req: BuyerRequirement) => {
    await marketplaceRepository.saveBuyerRequirement(req, isOnline);
    await refresh();
    if (isOnline) await triggerSync();
  };

  const createContract = async (
    listing: FarmerListing,
    buyerReq: BuyerRequirement,
    requestType: 'sample' | 'visit',
  ) => {
    await marketplaceRepository.createContract(listing, buyerReq, requestType, isOnline);
    await refresh();
    if (isOnline) await triggerSync();
  };

  const recordInspection = async (contractId: string, grade: Grade, notes: string) => {
    await marketplaceRepository.recordContractInspection(contractId, grade, notes, isOnline);
    await refresh();
  };

  const acceptContract = async (contractId: string) => {
    await marketplaceRepository.acceptContract(contractId, isOnline);
    await refresh();
  };

  const disputeContract = async (contractId: string, reason: string) => {
    await marketplaceRepository.disputeContract(contractId, reason, isOnline);
    await refresh();
  };

  return {
    isOnline,
    simulatedOffline,
    setSimulatedOffline,
    connectivityState,
    pendingCount,
    lastSyncedAt,
    listings,
    buyerRequirements,
    contracts,
    pendingPhotos,
    triggerSync,
    saveListing,
    retryPhoto,
    addRequirement,
    createContract,
    recordInspection,
    acceptContract,
    disputeContract,
  };
}
