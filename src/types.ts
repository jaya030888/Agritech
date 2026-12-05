export type Language = 'en' | 'hi';

export type CropType = 'Paddy' | 'Wheat' | 'Maize';

export type Grade = 'A' | 'B' | 'Below Floor';

export type SellerRole = 'FPO' | 'Aggregator' | 'Farmer';

export type PaymentTermType = 'Immediate UPI/Cash' | '7-Day Credit' | '15-Day Credit';

export type OfferSignal = 'good' | 'fair' | 'low';

export type SyncStatus = 'draft' | 'local' | 'syncing' | 'synced';

export type ConnectivityState =
  | 'ONLINE'
  | 'OFFLINE'
  | 'SYNC_PENDING'
  | 'SYNCING'
  | 'SYNCED';

export interface QualityChecklist {
  moisturePct: number; // Meter or farmer-entered (never claimed from photo alone)
  brokenPct: number;
  foreignMatterPct: number;
  discoloredPct: number;
  uniformity: 'High' | 'Medium' | 'Low';
}

export interface AIPreGrade {
  gradeRange: string; // e.g. "Grade B–A" or "Unsure"
  primaryGrade: 'A' | 'B';
  confidence: number; // 0 - 100
  confidenceLabel?: 'low' | 'medium' | 'high';
  photoQuality?: 'poor' | 'ok' | 'good';
  needsRetake?: boolean;
  fallbackMessage?: string;
  reasons: string[];
  source: 'serverless-gemini' | 'offline-checklist';
}

export interface FarmerListing {
  id: string;
  operationId?: string;
  sellerName: string;
  sellerRole: SellerRole;
  sellerPhone: string;
  district: string;
  village?: string;
  crop: CropType;
  variety: string;
  quantityQuintals: number;
  expectedPricePerQuintal?: number;
  harvestDate?: string;
  checklist: QualityChecklist;
  photoDataUrl?: string;
  photoId?: string;
  aiPreGrade: AIPreGrade;
  syncStatus?: SyncStatus;
  createdAt: string;
  cachedAt?: string;
  isSeeded: boolean;
}

export interface PendingPhoto {
  id: string;
  listingId: string;
  operationId: string;
  photoHash: string;
  dataUrl: string;
  mimeType: string;
  sizeKb: number;
  uploadStatus: 'pending' | 'uploading' | 'uploaded' | 'failed';
  progressPct: number;
  retryCount: number;
  lastError?: string;
  createdAt: string;
}

export interface SyncQueueItem {
  id?: number;
  operationId: string;
  entityType: 'listing' | 'photo' | 'contract' | 'buyerReq';
  entityId: string;
  status: 'pending' | 'syncing' | 'synced' | 'failed';
  retryCount: number;
  nextRetryAt: number;
  lastError?: string;
  createdAt: string;
}

export interface GradePriceSchedule {
  A: number;
  B: number;
}

export interface BuyerRequirement {
  id: string;
  operationId?: string;
  buyerName: string;
  buyerType: 'Rice Mill' | 'Private Mandi' | 'Bulk Trader';
  buyerPhone: string;
  district: string;
  distanceKm: number;
  crop: CropType;
  minQuantityQuintals: number;
  maxQuantityQuintals: number;
  gradePrices: GradePriceSchedule;
  floorPrice: number;
  floorRule: string;
  paymentTerms: PaymentTermType;
  creditCostPct: number;
  mandiFeePct: number;
  transportRatePerKmPerQuintal: number;
  syncStatus?: SyncStatus;
  createdAt: string;
  cachedAt?: string;
  isSeeded: boolean;
}

export type ContractStatus =
  | 'sample_requested'
  | 'visit_scheduled'
  | 'inspected'
  | 'accepted'
  | 'disputed';

export interface DealContract {
  id: string;
  operationId?: string;
  listingId: string;
  buyerReqId: string;
  sellerName: string;
  sellerPhone: string;
  buyerName: string;
  buyerPhone: string;
  district: string;
  distanceKm: number;
  crop: CropType;
  quantityQuintals: number;
  lockedGradePrices: GradePriceSchedule;
  lockedFloorPrice: number;
  lockedFloorRule: string;
  paymentTerms: PaymentTermType;
  creditCostPct: number;
  mandiFeePct: number;
  transportRatePerKmPerQuintal: number;
  requestType: 'sample' | 'visit';
  status: ContractStatus;
  aiEstimate?: AIPreGrade;
  inspectedGrade?: Grade;
  inspectionNotes?: string;
  computedHeadlinePrice?: number;
  computedNetPayoutPerQuintal?: number;
  disputeReason?: string;
  updatedAt: string;
  offlineQueued?: boolean;
  isSeeded?: boolean;
}

export interface ReferencePrice {
  crop: CropType;
  mspPerQuintal: number;
  mspSource: string;
  mspDate: string;
  biharMarketRange: [number, number];
  marketSource: string;
  marketDate: string;
  cachedAt?: string;
}

export interface NetPayoutBreakdown {
  headlinePrice: number;
  transportDeduction: number;
  mandiFeeDeduction: number;
  creditCostDeduction: number;
  netPayoutPerQuintal: number;
  totalNetPayout: number;
  signal: OfferSignal;
}

export interface RankedMatch {
  buyerReq: BuyerRequirement;
  headlineRank: number;
  netRank: number;
  payout: NetPayoutBreakdown;
  mspDiff: number;
  reasons: string[];
}
