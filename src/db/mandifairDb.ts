import Dexie, { type Table } from 'dexie';
import type {
  BuyerRequirement,
  DealContract,
  FarmerListing,
  PendingPhoto,
  ReferencePrice,
  SyncQueueItem,
} from '../types';

/**
 * IndexedDB store via Dexie.js.
 * Keeps local drafts, pending photos, cached market data, and sync queue
 * separated from any authentication secrets (none stored here).
 */
export class MandiFairDatabase extends Dexie {
  listings!: Table<FarmerListing, string>;
  buyerRequirements!: Table<BuyerRequirement, string>;
  contracts!: Table<DealContract, string>;
  referencePrices!: Table<ReferencePrice, string>;
  pendingPhotos!: Table<PendingPhoto, string>;
  syncQueue!: Table<SyncQueueItem, number>;

  constructor() {
    super('MandiFairBiharDB');
    this.version(1).stores({
      listings: 'id, crop, district, syncStatus, createdAt',
      buyerRequirements: 'id, crop, district, syncStatus, createdAt',
      contracts: 'id, listingId, buyerReqId, status, updatedAt',
      referencePrices: 'crop',
      pendingPhotos: 'id, listingId, photoHash, uploadStatus, createdAt',
      syncQueue: '++id, &operationId, entityType, entityId, status, nextRetryAt',
    });
  }
}

export const db = new MandiFairDatabase();
