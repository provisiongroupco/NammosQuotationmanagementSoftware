import { Quotation, QuotationItem, QuotationStatus, QuotationType, Role, Version, SiteVisitMeasurement, FloorPlanAnnotation, FreehandStroke, CanvasMode, ImageTransform } from '@/types';
import { v4 as uuidv4 } from 'uuid';
import { generateReferenceNumber } from './reference-number';
import { addNotification } from './notification-store';

const STORAGE_KEY = 'nammos_quotations';

export function getQuotations(): Quotation[] {
  if (typeof window === 'undefined') return [];
  const stored = localStorage.getItem(STORAGE_KEY);
  return stored ? JSON.parse(stored) : [];
}

function saveQuotations(quotations: Quotation[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(quotations));
}

export function getQuotationById(id: string): Quotation | undefined {
  return getQuotations().find((q) => q.id === id);
}

function createVersion(
  quotation: Quotation,
  status: QuotationStatus,
  changedBy: Role,
  changeDescription: string
): Version {
  return {
    id: uuidv4(),
    versionNumber: quotation.currentVersion + 1,
    createdAt: new Date().toISOString(),
    status,
    changedBy,
    changeDescription,
    snapshot: {
      items: JSON.parse(JSON.stringify(quotation.items)),
      totalAmount: quotation.totalAmount,
      status,
    },
  };
}

function calculateTotal(items: QuotationItem[]): number {
  return items.reduce((sum, item) => {
    if (item.unitPrice !== null) {
      return sum + item.quantity * item.unitPrice;
    }
    return sum;
  }, 0);
}

export function createQuotation(
  type: QuotationType,
  clientName: string,
  clientEmail: string,
  items: QuotationItem[],
  notes?: string,
  parentQuotationId?: string,
  floorPlanUrl?: string,
  siteVisitMeasurements?: SiteVisitMeasurement[],
  siteVisitEngineerNote?: string,
  siteVisitClaimedAt?: string,
  siteVisitCompletedAt?: string,
  floorPlanAnnotations?: FloorPlanAnnotation[]
): Quotation {
  const id = uuidv4();
  const referenceNumber = generateReferenceNumber(type);
  const creator: Role = 'salesperson';
  const status: QuotationStatus = type === 'initial' ? 'pending_pricing' : 'material_selection';
  const totalAmount = calculateTotal(items);
  const now = new Date().toISOString();

  const quotation: Quotation = {
    id,
    referenceNumber,
    type,
    status,
    clientName,
    clientEmail,
    items,
    totalAmount,
    versions: [],
    currentVersion: 0,
    parentQuotationId,
    createdAt: now,
    updatedAt: now,
    notes,
    createdBy: creator,
    floorPlanUrl,
    siteVisitMeasurements,
    siteVisitEngineerNote,
    siteVisitClaimedAt,
    siteVisitCompletedAt,
    floorPlanAnnotations,
  };

  // Create initial version
  const version = createVersion(quotation, status, creator, `Created ${type} quotation`);
  quotation.versions.push(version);
  quotation.currentVersion = 1;

  const quotations = getQuotations();
  quotations.unshift(quotation);
  saveQuotations(quotations);

  // Notify appropriate role
  if (type === 'initial') {
    addNotification(
      'New Initial Quotation',
      `${referenceNumber} for ${clientName} requires pricing`,
      'manager',
      id,
      referenceNumber
    );
  } else {
    addNotification(
      'New Official Quotation',
      `${referenceNumber} for ${clientName} is ready for BOM review`,
      'manager',
      id,
      referenceNumber
    );
  }

  return quotation;
}

export function updateQuotationPricing(
  id: string,
  items: QuotationItem[]
): Quotation | undefined {
  const quotations = getQuotations();
  const idx = quotations.findIndex((q) => q.id === id);
  if (idx === -1) return undefined;

  const quotation = quotations[idx];
  quotation.items = items;
  quotation.totalAmount = calculateTotal(items);
  quotation.status = 'priced';
  quotation.updatedAt = new Date().toISOString();

  const version = createVersion(quotation, 'priced', 'manager', 'Assigned pricing to items');
  quotation.versions.push(version);
  quotation.currentVersion = version.versionNumber;

  saveQuotations(quotations);

  addNotification(
    'Pricing Complete',
    `${quotation.referenceNumber} has been priced — AED ${quotation.totalAmount.toLocaleString()}`,
    'salesperson',
    id,
    quotation.referenceNumber
  );

  return quotation;
}

export function updateQuotationStatus(
  id: string,
  newStatus: QuotationStatus,
  changedBy: Role,
  changeDescription: string
): Quotation | undefined {
  const quotations = getQuotations();
  const idx = quotations.findIndex((q) => q.id === id);
  if (idx === -1) return undefined;

  const quotation = quotations[idx];
  quotation.status = newStatus;
  quotation.updatedAt = new Date().toISOString();

  const version = createVersion(quotation, newStatus, changedBy, changeDescription);
  quotation.versions.push(version);
  quotation.currentVersion = version.versionNumber;

  saveQuotations(quotations);

  // Send notifications based on status change
  const targetRole: Role = changedBy === 'salesperson' ? 'manager' : 'salesperson';

  const statusMessages: Partial<Record<QuotationStatus, { title: string; message: string }>> = {
    sent_to_client: {
      title: 'Quotation Sent',
      message: `${quotation.referenceNumber} has been sent to ${quotation.clientName}`,
    },
    client_approved: {
      title: 'Client Approved',
      message: `${quotation.referenceNumber} approved by ${quotation.clientName}`,
    },
    client_rejected: {
      title: 'Client Rejected',
      message: `${quotation.referenceNumber} rejected by ${quotation.clientName}`,
    },
    awaiting_bom: {
      title: 'BOM/RFQ Generated',
      message: `${quotation.referenceNumber} BOM/RFQ has been generated`,
    },
  };

  const msg = statusMessages[newStatus];
  if (msg) {
    addNotification(msg.title, msg.message, targetRole, id, quotation.referenceNumber);
  }

  return quotation;
}

export function claimSiteVisit(id: string): Quotation | undefined {
  const quotations = getQuotations();
  const idx = quotations.findIndex((q) => q.id === id);
  if (idx === -1) return undefined;

  const quotation = quotations[idx];
  quotation.status = 'site_visit_in_progress';
  quotation.siteVisitClaimedAt = new Date().toISOString();
  quotation.updatedAt = new Date().toISOString();

  const version = createVersion(quotation, 'site_visit_in_progress', 'site_engineer', 'Site engineer claimed site visit');
  quotation.versions.push(version);
  quotation.currentVersion = version.versionNumber;

  saveQuotations(quotations);

  addNotification(
    'Site Visit Claimed',
    `${quotation.referenceNumber} site visit has been claimed by a site engineer`,
    'salesperson',
    id,
    quotation.referenceNumber
  );

  return quotation;
}

export function saveFloorPlanAnnotations(
  id: string,
  annotations: FloorPlanAnnotation[]
): Quotation | undefined {
  const quotations = getQuotations();
  const idx = quotations.findIndex((q) => q.id === id);
  if (idx === -1) return undefined;

  const quotation = quotations[idx];
  quotation.floorPlanAnnotations = annotations;
  quotation.updatedAt = new Date().toISOString();

  saveQuotations(quotations);
  return quotation;
}

export function saveCanvasData(
  id: string,
  annotations: FloorPlanAnnotation[],
  freehandStrokes: FreehandStroke[],
  canvasMode?: CanvasMode,
  imageTransform?: ImageTransform
): Quotation | undefined {
  const quotations = getQuotations();
  const idx = quotations.findIndex((q) => q.id === id);
  if (idx === -1) return undefined;

  const quotation = quotations[idx];
  quotation.floorPlanAnnotations = annotations;
  quotation.freehandStrokes = freehandStrokes;
  quotation.canvasMode = canvasMode;
  quotation.imageTransform = imageTransform;
  quotation.updatedAt = new Date().toISOString();

  saveQuotations(quotations);
  return quotation;
}

export function saveSiteImageIds(
  id: string,
  imageIds: string[]
): Quotation | undefined {
  const quotations = getQuotations();
  const idx = quotations.findIndex((q) => q.id === id);
  if (idx === -1) return undefined;

  const quotation = quotations[idx];
  quotation.siteImageIds = imageIds;
  quotation.updatedAt = new Date().toISOString();

  saveQuotations(quotations);
  return quotation;
}

export function completeSiteVisit(
  id: string,
  measurements: SiteVisitMeasurement[],
  engineerNote?: string,
  annotations?: FloorPlanAnnotation[]
): Quotation | undefined {
  const quotations = getQuotations();
  const idx = quotations.findIndex((q) => q.id === id);
  if (idx === -1) return undefined;

  const quotation = quotations[idx];
  quotation.status = 'site_visit_complete';
  quotation.siteVisitMeasurements = measurements;
  quotation.siteVisitEngineerNote = engineerNote;
  if (annotations) {
    quotation.floorPlanAnnotations = annotations;
  }
  quotation.siteVisitCompletedAt = new Date().toISOString();
  quotation.updatedAt = new Date().toISOString();

  const version = createVersion(quotation, 'site_visit_complete', 'site_engineer', 'Site engineer completed site visit with measurements');
  quotation.versions.push(version);
  quotation.currentVersion = version.versionNumber;

  saveQuotations(quotations);

  addNotification(
    'Site Visit Completed',
    `${quotation.referenceNumber} site visit is complete with ${measurements.length} area measurement(s)`,
    'salesperson',
    id,
    quotation.referenceNumber
  );

  addNotification(
    'Site Visit Completed',
    `${quotation.referenceNumber} site visit is complete — ready to proceed`,
    'manager',
    id,
    quotation.referenceNumber
  );

  return quotation;
}

export function createRevision(
  parentId: string,
  items: QuotationItem[],
  notes?: string,
  floorPlanUrl?: string
): Quotation | undefined {
  const parent = getQuotationById(parentId);
  if (!parent || parent.status !== 'client_rejected') return undefined;

  const id = uuidv4();
  const revisionNumber = (parent.revisionNumber || 0) + 1;
  const baseRef = parent.referenceNumber.replace(/-R\d+$/, '');
  const referenceNumber = `${baseRef}-R${revisionNumber}`;

  const totalAmount = calculateTotal(items);
  const now = new Date().toISOString();

  const quotation: Quotation = {
    id,
    referenceNumber,
    type: 'initial',
    status: 'priced',
    clientName: parent.clientName,
    clientEmail: parent.clientEmail,
    items,
    totalAmount,
    versions: [],
    currentVersion: 0,
    parentQuotationId: parentId,
    createdAt: now,
    updatedAt: now,
    notes,
    createdBy: 'salesperson',
    floorPlanUrl: floorPlanUrl || parent.floorPlanUrl,
    revisionNumber,
  };

  const version = createVersion(quotation, 'priced', 'salesperson', `Created revision R${revisionNumber} from ${parent.referenceNumber}`);
  quotation.versions.push(version);
  quotation.currentVersion = 1;

  const quotations = getQuotations();

  // Add a log entry to the parent quotation
  const parentIdx = quotations.findIndex((q) => q.id === parentId);
  if (parentIdx !== -1) {
    const parentQ = quotations[parentIdx];
    const parentVersion = createVersion(parentQ, 'client_rejected', 'salesperson', `Revision ${referenceNumber} created`);
    parentQ.versions.push(parentVersion);
    parentQ.currentVersion = parentVersion.versionNumber;
    parentQ.updatedAt = now;
  }

  quotations.unshift(quotation);
  saveQuotations(quotations);

  addNotification(
    'Quotation Revision Created',
    `${referenceNumber} (revision of ${parent.referenceNumber}) for ${parent.clientName} is ready for review`,
    'manager',
    id,
    referenceNumber
  );

  return quotation;
}

export function deleteQuotation(id: string) {
  const quotations = getQuotations().filter((q) => q.id !== id);
  saveQuotations(quotations);
}

export function formatCurrency(amount: number): string {
  return `AED ${amount.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}
