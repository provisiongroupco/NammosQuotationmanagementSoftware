export type Role = 'salesperson' | 'manager' | 'site_engineer';

export type QuotationType = 'initial' | 'official';

export type QuotationStatus =
  | 'draft'
  | 'pending_pricing'
  | 'priced'
  | 'sent_to_client'
  | 'client_approved'
  | 'client_rejected'
  | 'pending_site_visit'
  | 'site_visit_in_progress'
  | 'site_visit_complete'
  | 'material_selection'
  | 'awaiting_bom';

export interface FloorPlanPoint {
  x: number;
  y: number;
}

export type MeasurementUnit = 'm' | 'cm';

export interface FloorPlanAnnotation {
  id: string;
  start: FloorPlanPoint;
  end: FloorPlanPoint;
  measurement: number;
  unit: MeasurementUnit;
  color?: string;
  thickness?: number;
}

// ─── Freehand / Canvas Types ────────────────────────────────

export type CanvasMode = 'image_annotation' | 'blank_canvas' | 'image_and_canvas';

export interface FreehandPoint {
  x: number;
  y: number;
  pressure?: number; // 0.0–1.0 from stylus
}

export interface FreehandStroke {
  id: string;
  points: FreehandPoint[];
  color?: string;
  thickness?: number;
}

export interface ImageTransform {
  x: number;      // position (percentage of canvas)
  y: number;
  width: number;  // size (percentage of canvas)
  height: number;
}

// ─── Site Visit Measurement ─────────────────────────────────

export interface SiteVisitMeasurement {
  id: string;
  areaName: string;
  length: number;
  width: number;
  area: number;
  notes?: string;
}

export interface QuotationItem {
  id: string;
  productId: string;
  productName: string;
  category: string;
  quantity: number;
  unitPrice: number | null;
  materialId?: string;
  materialName?: string;
  notes?: string;
}

export interface Version {
  id: string;
  versionNumber: number;
  createdAt: string;
  status: QuotationStatus;
  changedBy: Role;
  changeDescription: string;
  snapshot: {
    items: QuotationItem[];
    totalAmount: number;
    status: QuotationStatus;
  };
}

export interface Quotation {
  id: string;
  referenceNumber: string;
  type: QuotationType;
  status: QuotationStatus;
  clientName: string;
  clientEmail: string;
  items: QuotationItem[];
  totalAmount: number;
  versions: Version[];
  currentVersion: number;
  parentQuotationId?: string;
  createdAt: string;
  updatedAt: string;
  notes?: string;
  createdBy?: Role;
  created_by?: Role;
  floorPlanUrl?: string;
  siteVisitMeasurements?: SiteVisitMeasurement[];
  siteVisitEngineerNote?: string;
  siteVisitClaimedAt?: string;
  siteVisitCompletedAt?: string;
  floorPlanAnnotations?: FloorPlanAnnotation[];
  freehandStrokes?: FreehandStroke[];
  canvasMode?: CanvasMode;
  imageTransform?: ImageTransform;
  siteImageIds?: string[];
  revisionNumber?: number;  // 1 = R1, 2 = R2, etc.
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  targetRole: Role;
  quotationId: string;
  quotationRef: string;
  read: boolean;
  createdAt: string;
}

// --- Products ---

export type ProductCategory =
  | 'Seating'
  | 'Tables'
  | 'Storage'
  | 'Desks'
  | 'Media'
  | 'Outdoor'
  | 'Lighting'
  | 'Decor'
  | 'Bedroom'
  | 'Office'
  | 'Chairs';

export interface Product {
  id: string;
  name: string;
  category: string;
  description: string;
  basePrice: number;
  dimensions?: string;
  cbm?: number;
  imageUrl?: string;
  createdAt: string;
  updatedAt: string;
}

// --- Materials ---

export type MaterialType = 'Fabric' | 'Leather' | 'Wood' | 'Metal' | 'Glass' | 'Stone';

export type MaterialAvailability = 'in_stock' | 'limited' | 'out_of_stock';

export interface Material {
  id: string;
  name: string;
  code: string;
  type: MaterialType;
  color: string;
  pricePerUnit: number;
  unit: string;
  supplier?: string;
  availability: MaterialAvailability;
  swatchImageUrl?: string;
  createdAt: string;
  updatedAt: string;
}
