import { db } from '../db/mandifairDb';
import type { DealContract, SyncQueueItem } from '../types';

export function computeBackoffMs(retryCount: number): number {
  return Math.min(30000, 1000 * 2 ** retryCount);
}

/**
 * Conflict protection: never silently overwrite an accepted or disputed transaction.
 */
export function mergeContractSafely(
  local: DealContract,
  incoming: DealContract,
): DealContract {
  if (local.status === 'accepted' || local.status === 'disputed') {
    return local;
  }
  return incoming;
}

/**
 * Checks real reachability instead of relying only on navigator.onLine.
 */
export async function checkServerReachability(
  simulatedOffline = false,
): Promise<boolean> {
  if (simulatedOffline || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return false;
  }
  const probeUrl =
    import.meta.env.VITE_SYNC_ENDPOINT?.trim() || '/manifest.webmanifest';
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(probeUrl, {
      method: 'HEAD',
      cache: 'no-store',
      signal: controller.signal,
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Idempotently queues an operation in IndexedDB.
 */
export async function enqueueOperation(params: {
  operationId: string;
  entityType: SyncQueueItem['entityType'];
  entityId: string;
}): Promise<void> {
  const existing = await db.syncQueue
    .where('operationId')
    .equals(params.operationId)
    .first();
  if (existing) return;

  await db.syncQueue.add({
    operationId: params.operationId,
    entityType: params.entityType,
    entityId: params.entityId,
    status: 'pending',
    retryCount: 0,
    nextRetryAt: Date.now(),
    createdAt: new Date().toISOString(),
  });
}

async function postIdempotent(
  endpoint: string,
  operationId: string,
  body: unknown,
): Promise<void> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': operationId,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
  } finally {
    window.clearTimeout(timer);
  }
}

export interface SyncRunResult {
  syncedCount: number;
  failedCount: number;
  pendingCount: number;
  lastSyncedAt?: string;
}

/**
 * Processes pending queue items and pending photos from IndexedDB.
 * Uses unique operationIds + exponential backoff + safe conflict rules.
 */
export async function runSyncCycle(
  simulatedOffline = false,
): Promise<SyncRunResult> {
  const reachable = await checkServerReachability(simulatedOffline);
  if (!reachable) {
    const pendingCount = await db.syncQueue
      .where('status')
      .anyOf(['pending', 'failed'])
      .count();
    return { syncedCount: 0, failedCount: 0, pendingCount };
  }

  const endpoint = import.meta.env.VITE_SYNC_ENDPOINT?.trim();
  const now = Date.now();
  const queueItems = await db.syncQueue
    .where('status')
    .anyOf(['pending', 'failed'])
    .toArray();

  let syncedCount = 0;
  let failedCount = 0;

  for (const item of queueItems) {
    if (item.nextRetryAt > now) continue;

    try {
      if (item.id !== undefined) {
        await db.syncQueue.update(item.id, { status: 'syncing' });
      }

      if (item.entityType === 'listing') {
        const listing = await db.listings.get(item.entityId);
        if (listing) {
          if (endpoint) {
            await postIdempotent(`${endpoint}/listings`, item.operationId, listing);
          }
          await db.listings.update(listing.id, {
            syncStatus: 'synced',
            cachedAt: new Date().toISOString(),
          });
        }
      } else if (item.entityType === 'buyerReq') {
        const req = await db.buyerRequirements.get(item.entityId);
        if (req) {
          if (endpoint) {
            await postIdempotent(`${endpoint}/buyer-requirements`, item.operationId, req);
          }
          await db.buyerRequirements.update(req.id, {
            syncStatus: 'synced',
            cachedAt: new Date().toISOString(),
          });
        }
      } else if (item.entityType === 'contract') {
        const contract = await db.contracts.get(item.entityId);
        if (contract) {
          if (endpoint) {
            await postIdempotent(`${endpoint}/contracts`, item.operationId, contract);
          }
          await db.contracts.update(contract.id, { offlineQueued: false });
        }
      } else if (item.entityType === 'photo') {
        const photo = await db.pendingPhotos.get(item.entityId);
        if (photo && photo.uploadStatus !== 'uploaded') {
          await db.pendingPhotos.update(photo.id, {
            uploadStatus: 'uploading',
            progressPct: 45,
          });
          if (endpoint) {
            await postIdempotent(`${endpoint}/photos`, item.operationId, {
              id: photo.id,
              listingId: photo.listingId,
              photoHash: photo.photoHash,
              mimeType: photo.mimeType,
              dataUrl: photo.dataUrl,
            });
          }
          await db.pendingPhotos.update(photo.id, {
            uploadStatus: 'uploaded',
            progressPct: 100,
          });
        }
      }

      if (item.id !== undefined) {
        await db.syncQueue.update(item.id, { status: 'synced', lastError: undefined });
      }
      syncedCount += 1;
    } catch (err) {
      const nextRetryCount = item.retryCount + 1;
      const msg = err instanceof Error ? err.message : 'Sync failed';
      if (item.id !== undefined) {
        await db.syncQueue.update(item.id, {
          status: 'failed',
          retryCount: nextRetryCount,
          nextRetryAt: Date.now() + computeBackoffMs(nextRetryCount),
          lastError: msg,
        });
      }
      if (item.entityType === 'photo') {
        await db.pendingPhotos.update(item.entityId, {
          uploadStatus: 'failed',
          retryCount: nextRetryCount,
          lastError: msg,
        });
      }
      failedCount += 1;
    }
  }

  const remainingPending = await db.syncQueue
    .where('status')
    .anyOf(['pending', 'failed'])
    .count();

  return {
    syncedCount,
    failedCount,
    pendingCount: remainingPending,
    lastSyncedAt: syncedCount > 0 ? new Date().toISOString() : undefined,
  };
}
