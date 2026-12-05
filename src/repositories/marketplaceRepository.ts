import {
  REFERENCE_PRICES,
  SEEDED_BUYER_REQUIREMENTS,
  SEEDED_CONTRACTS,
  SEEDED_LISTINGS,
} from '../data/seedData';
import { db } from '../db/mandifairDb';
import { calculateNetPayout, computeContractHeadlinePrice } from '../services/matching';
import { enqueueOperation, mergeContractSafely } from '../services/syncEngine';
import type {
  BuyerRequirement,
  DealContract,
  FarmerListing,
  Grade,
  PendingPhoto,
} from '../types';

export interface MarketplaceSnapshot {
  listings: FarmerListing[];
  buyerRequirements: BuyerRequirement[];
  contracts: DealContract[];
  pendingPhotos: PendingPhoto[];
  pendingSyncCount: number;
}

export interface CompressedPhotoPayload {
  dataUrl: string;
  mimeType: string;
  sizeKb: number;
  photoHash: string;
}

/**
 * Repository layer encapsulating all IndexedDB (Dexie) reads, writes,
 * and atomic transactions. Keeps database logic out of UI components.
 */
export const marketplaceRepository = {
  async seedIfEmpty(): Promise<void> {
    const count = await db.listings.count();
    if (count > 0) return;

    const now = new Date().toISOString();
    await db.transaction(
      'rw',
      [db.listings, db.buyerRequirements, db.contracts, db.referencePrices],
      async () => {
        await db.listings.bulkPut(
          SEEDED_LISTINGS.map((l) => ({ ...l, syncStatus: 'synced', cachedAt: now })),
        );
        await db.buyerRequirements.bulkPut(
          SEEDED_BUYER_REQUIREMENTS.map((b) => ({ ...b, syncStatus: 'synced', cachedAt: now })),
        );
        await db.contracts.bulkPut(SEEDED_CONTRACTS);
        await db.referencePrices.bulkPut(
          Object.values(REFERENCE_PRICES).map((r) => ({ ...r, cachedAt: now })),
        );
      },
    );
  },

  async loadSnapshot(): Promise<MarketplaceSnapshot> {
    const [listings, buyerRequirements, contracts, pendingPhotos, pendingSyncCount] =
      await Promise.all([
        db.listings.orderBy('createdAt').reverse().toArray(),
        db.buyerRequirements.orderBy('createdAt').reverse().toArray(),
        db.contracts.orderBy('updatedAt').reverse().toArray(),
        db.pendingPhotos.orderBy('createdAt').reverse().toArray(),
        db.syncQueue.where('status').anyOf(['pending', 'failed']).count(),
      ]);

    return {
      listings,
      buyerRequirements,
      contracts,
      pendingPhotos,
      pendingSyncCount,
    };
  },

  async saveListingAtomically(
    listing: FarmerListing,
    isDraft: boolean,
    photoPayload?: CompressedPhotoPayload,
  ): Promise<void> {
    await db.transaction(
      'rw',
      [db.listings, db.pendingPhotos, db.syncQueue],
      async () => {
        await db.listings.put(listing);

        if (!isDraft && listing.operationId) {
          await enqueueOperation({
            operationId: listing.operationId,
            entityType: 'listing',
            entityId: listing.id,
          });

          if (photoPayload) {
            const existingPhoto = await db.pendingPhotos
              .where('photoHash')
              .equals(photoPayload.photoHash)
              .first();

            if (!existingPhoto) {
              const photoId = `ph-${Date.now()}`;
              const photoOpId = crypto.randomUUID();
              await db.pendingPhotos.put({
                id: photoId,
                listingId: listing.id,
                operationId: photoOpId,
                photoHash: photoPayload.photoHash,
                dataUrl: photoPayload.dataUrl,
                mimeType: photoPayload.mimeType,
                sizeKb: photoPayload.sizeKb,
                uploadStatus: 'pending',
                progressPct: 0,
                retryCount: 0,
                createdAt: new Date().toISOString(),
              });
              await enqueueOperation({
                operationId: photoOpId,
                entityType: 'photo',
                entityId: photoId,
              });
            }
          }
        }
      },
    );
  },

  async resetFailedPhotoForRetry(photoId: string): Promise<void> {
    await db.transaction('rw', [db.pendingPhotos, db.syncQueue], async () => {
      const photo = await db.pendingPhotos.get(photoId);
      if (!photo) return;
      await db.pendingPhotos.update(photoId, {
        uploadStatus: 'pending',
        lastError: undefined,
      });
      const qItem = await db.syncQueue
        .where('operationId')
        .equals(photo.operationId)
        .first();
      if (qItem?.id !== undefined) {
        await db.syncQueue.update(qItem.id, {
          status: 'pending',
          nextRetryAt: Date.now(),
        });
      }
    });
  },

  async saveBuyerRequirement(req: BuyerRequirement, isOnline: boolean): Promise<void> {
    const opId = crypto.randomUUID();
    const record: BuyerRequirement = {
      ...req,
      operationId: opId,
      syncStatus: isOnline ? 'synced' : 'local',
      cachedAt: new Date().toISOString(),
    };
    await db.transaction('rw', [db.buyerRequirements, db.syncQueue], async () => {
      await db.buyerRequirements.put(record);
      await enqueueOperation({
        operationId: opId,
        entityType: 'buyerReq',
        entityId: record.id,
      });
    });
  },

  async createContract(
    listing: FarmerListing,
    buyerReq: BuyerRequirement,
    requestType: 'sample' | 'visit',
    isOnline: boolean,
  ): Promise<DealContract> {
    const opId = crypto.randomUUID();
    const newContract: DealContract = {
      id: `ctr-${Date.now()}`,
      operationId: opId,
      listingId: listing.id,
      buyerReqId: buyerReq.id,
      sellerName: listing.sellerName,
      sellerPhone: listing.sellerPhone,
      buyerName: buyerReq.buyerName,
      buyerPhone: buyerReq.buyerPhone,
      district: buyerReq.district,
      distanceKm: buyerReq.distanceKm,
      crop: listing.crop,
      quantityQuintals: listing.quantityQuintals,
      lockedGradePrices: { ...buyerReq.gradePrices },
      lockedFloorPrice: buyerReq.floorPrice,
      lockedFloorRule: buyerReq.floorRule,
      paymentTerms: buyerReq.paymentTerms,
      creditCostPct: buyerReq.creditCostPct,
      mandiFeePct: buyerReq.mandiFeePct,
      transportRatePerKmPerQuintal: buyerReq.transportRatePerKmPerQuintal,
      requestType,
      status: requestType === 'sample' ? 'sample_requested' : 'visit_scheduled',
      aiEstimate: { ...listing.aiPreGrade },
      updatedAt: new Date().toISOString(),
      offlineQueued: !isOnline,
      isSeeded: false,
    };

    await db.transaction('rw', [db.contracts, db.syncQueue], async () => {
      await db.contracts.put(newContract);
      await enqueueOperation({
        operationId: opId,
        entityType: 'contract',
        entityId: newContract.id,
      });
    });

    return newContract;
  },

  async recordContractInspection(
    contractId: string,
    grade: Grade,
    notes: string,
    isOnline: boolean,
  ): Promise<void> {
    const existing = await db.contracts.get(contractId);
    if (!existing) return;

    const headlinePrice = computeContractHeadlinePrice(grade, existing.lockedGradePrices);
    const ref = REFERENCE_PRICES[existing.crop];
    const payout = headlinePrice
      ? calculateNetPayout({
          headlinePrice,
          distanceKm: existing.distanceKm,
          transportRatePerKmPerQuintal: existing.transportRatePerKmPerQuintal,
          mandiFeePct: existing.mandiFeePct,
          creditCostPct: existing.creditCostPct,
          quantityQuintals: existing.quantityQuintals,
          mspPerQuintal: ref.mspPerQuintal,
        })
      : undefined;

    const updated = mergeContractSafely(existing, {
      ...existing,
      status: 'inspected',
      inspectedGrade: grade,
      inspectionNotes: notes,
      computedHeadlinePrice: headlinePrice,
      computedNetPayoutPerQuintal: payout?.netPayoutPerQuintal,
      updatedAt: new Date().toISOString(),
      offlineQueued: !isOnline,
    });
    await db.contracts.put(updated);
  },

  async acceptContract(contractId: string, isOnline: boolean): Promise<void> {
    await db.contracts.update(contractId, {
      status: 'accepted',
      updatedAt: new Date().toISOString(),
      offlineQueued: !isOnline,
    });
  },

  async disputeContract(
    contractId: string,
    reason: string,
    isOnline: boolean,
  ): Promise<void> {
    await db.contracts.update(contractId, {
      status: 'disputed',
      disputeReason: reason,
      updatedAt: new Date().toISOString(),
      offlineQueued: !isOnline,
    });
  },
};
