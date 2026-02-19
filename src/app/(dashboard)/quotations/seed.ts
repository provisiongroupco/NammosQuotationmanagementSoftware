import { Quotation, QuotationItem, Version } from '@/types';
import { v4 as uuidv4 } from 'uuid';

export function seedDemoData() {
  const now = new Date();
  const day = (daysAgo: number) => new Date(now.getTime() - daysAgo * 86400000).toISOString();

  const quotations: Quotation[] = [
    {
      id: uuidv4(),
      referenceNumber: 'IQ-2026-001',
      type: 'initial',
      status: 'pending_pricing',
      clientName: 'Al Futtaim Group',
      clientEmail: 'procurement@alfuttaim.ae',
      items: [
        { id: uuidv4(), productId: 'p1', productName: 'Executive Desk', category: 'Desks', quantity: 5, unitPrice: null },
        { id: uuidv4(), productId: 'p3', productName: 'Manager Chair', category: 'Chairs', quantity: 5, unitPrice: null },
        { id: uuidv4(), productId: 'p5', productName: 'Filing Cabinet', category: 'Storage', quantity: 10, unitPrice: null },
      ],
      totalAmount: 0,
      versions: [{
        id: uuidv4(), versionNumber: 1, createdAt: day(2), status: 'pending_pricing',
        changedBy: 'salesperson', changeDescription: 'Created initial quotation',
        snapshot: { items: [], totalAmount: 0, status: 'pending_pricing' },
      }],
      currentVersion: 1,
      createdAt: day(2),
      updatedAt: day(2),
    },
    {
      id: uuidv4(),
      referenceNumber: 'IQ-2026-002',
      type: 'initial',
      status: 'priced',
      clientName: 'Emaar Properties',
      clientEmail: 'interiors@emaar.ae',
      items: [
        { id: uuidv4(), productId: 'p9', productName: 'Sofa 3-Seater', category: 'Seating', quantity: 4, unitPrice: 12500 },
        { id: uuidv4(), productId: 'p10', productName: 'Sofa 2-Seater', category: 'Seating', quantity: 4, unitPrice: 9800 },
        { id: uuidv4(), productId: 'p8', productName: 'Coffee Table', category: 'Tables', quantity: 4, unitPrice: 4200 },
      ],
      totalAmount: 106000,
      versions: [
        {
          id: uuidv4(), versionNumber: 1, createdAt: day(5), status: 'pending_pricing',
          changedBy: 'salesperson', changeDescription: 'Created initial quotation',
          snapshot: { items: [], totalAmount: 0, status: 'pending_pricing' },
        },
        {
          id: uuidv4(), versionNumber: 2, createdAt: day(4), status: 'priced',
          changedBy: 'manager', changeDescription: 'Assigned pricing to items',
          snapshot: { items: [], totalAmount: 106000, status: 'priced' },
        },
      ],
      currentVersion: 2,
      createdAt: day(5),
      updatedAt: day(4),
    },
    {
      id: uuidv4(),
      referenceNumber: 'IQ-2026-003',
      type: 'initial',
      status: 'client_approved',
      clientName: 'Dubai Mall Interiors',
      clientEmail: 'design@dubaimall.ae',
      items: [
        { id: uuidv4(), productId: 'p15', productName: 'Dining Table', category: 'Tables', quantity: 2, unitPrice: 18000 },
        { id: uuidv4(), productId: 'p16', productName: 'Dining Chair', category: 'Chairs', quantity: 16, unitPrice: 3200 },
        { id: uuidv4(), productId: 'p11', productName: 'Side Table', category: 'Tables', quantity: 4, unitPrice: 2800 },
      ],
      totalAmount: 98400,
      versions: [
        {
          id: uuidv4(), versionNumber: 1, createdAt: day(10), status: 'pending_pricing',
          changedBy: 'salesperson', changeDescription: 'Created initial quotation',
          snapshot: { items: [], totalAmount: 0, status: 'pending_pricing' },
        },
        {
          id: uuidv4(), versionNumber: 2, createdAt: day(9), status: 'priced',
          changedBy: 'manager', changeDescription: 'Assigned pricing to items',
          snapshot: { items: [], totalAmount: 98400, status: 'priced' },
        },
        {
          id: uuidv4(), versionNumber: 3, createdAt: day(8), status: 'sent_to_client',
          changedBy: 'salesperson', changeDescription: 'Sent quotation to client',
          snapshot: { items: [], totalAmount: 98400, status: 'sent_to_client' },
        },
        {
          id: uuidv4(), versionNumber: 4, createdAt: day(6), status: 'client_approved',
          changedBy: 'salesperson', changeDescription: 'Client approved quotation',
          snapshot: { items: [], totalAmount: 98400, status: 'client_approved' },
        },
      ],
      currentVersion: 4,
      createdAt: day(10),
      updatedAt: day(6),
    },
    {
      id: uuidv4(),
      referenceNumber: 'OQ-2026-001',
      type: 'official',
      status: 'material_selection',
      clientName: 'Jumeirah Hotels',
      clientEmail: 'procurement@jumeirah.com',
      items: [
        { id: uuidv4(), productId: 'p7', productName: 'Reception Desk', category: 'Desks', quantity: 1, unitPrice: 28000, materialId: 'm6', materialName: 'Walnut Veneer' },
        { id: uuidv4(), productId: 'p4', productName: 'Guest Chair', category: 'Chairs', quantity: 8, unitPrice: 4500, materialId: 'm3', materialName: 'Velvet - Royal Blue' },
      ],
      totalAmount: 64000,
      siteVisitEngineerNote: 'Marble flooring in lobby. Reception area has built-in cabinetry on east wall.',
      siteVisitClaimedAt: day(5),
      siteVisitCompletedAt: day(4),
      versions: [{
        id: uuidv4(), versionNumber: 1, createdAt: day(3), status: 'material_selection',
        changedBy: 'salesperson', changeDescription: 'Created official quotation',
        snapshot: { items: [], totalAmount: 64000, status: 'material_selection' },
      }],
      currentVersion: 1,
      createdAt: day(3),
      updatedAt: day(3),
    },
    {
      id: uuidv4(),
      referenceNumber: 'IQ-2026-004',
      type: 'initial',
      status: 'site_visit_in_progress',
      clientName: 'DIFC Towers',
      clientEmail: 'fitout@difc.ae',
      floorPlanUrl: 'https://www.smartdraw.com/floor-plan/img/floor-plan-creator-example.webp',
      items: [
        { id: uuidv4(), productId: 'p1', productName: 'Executive Desk', category: 'Desks', quantity: 10, unitPrice: 15000 },
        { id: uuidv4(), productId: 'p3', productName: 'Manager Chair', category: 'Chairs', quantity: 10, unitPrice: 6500 },
        { id: uuidv4(), productId: 'p5', productName: 'Filing Cabinet', category: 'Storage', quantity: 20, unitPrice: 3200 },
      ],
      totalAmount: 279000,
      siteVisitClaimedAt: day(0),
      versions: [
        {
          id: uuidv4(), versionNumber: 1, createdAt: day(7), status: 'pending_pricing',
          changedBy: 'salesperson', changeDescription: 'Created initial quotation',
          snapshot: { items: [], totalAmount: 0, status: 'pending_pricing' },
        },
        {
          id: uuidv4(), versionNumber: 2, createdAt: day(6), status: 'priced',
          changedBy: 'manager', changeDescription: 'Assigned pricing to items',
          snapshot: { items: [], totalAmount: 279000, status: 'priced' },
        },
        {
          id: uuidv4(), versionNumber: 3, createdAt: day(4), status: 'sent_to_client',
          changedBy: 'salesperson', changeDescription: 'Sent quotation to client',
          snapshot: { items: [], totalAmount: 279000, status: 'sent_to_client' },
        },
        {
          id: uuidv4(), versionNumber: 4, createdAt: day(2), status: 'client_approved',
          changedBy: 'salesperson', changeDescription: 'Client approved quotation',
          snapshot: { items: [], totalAmount: 279000, status: 'client_approved' },
        },
        {
          id: uuidv4(), versionNumber: 5, createdAt: day(1), status: 'pending_site_visit',
          changedBy: 'salesperson', changeDescription: 'Scheduled site visit before official quotation',
          snapshot: { items: [], totalAmount: 279000, status: 'pending_site_visit' },
        },
        {
          id: uuidv4(), versionNumber: 6, createdAt: day(0), status: 'site_visit_in_progress',
          changedBy: 'site_engineer', changeDescription: 'Site engineer claimed site visit',
          snapshot: { items: [], totalAmount: 279000, status: 'site_visit_in_progress' },
        },
      ],
      currentVersion: 6,
      createdAt: day(7),
      updatedAt: day(0),
    },
    {
      id: uuidv4(),
      referenceNumber: 'IQ-2026-005',
      type: 'initial',
      status: 'client_rejected',
      clientName: 'Marina Bay Residences',
      clientEmail: 'design@marinabay.ae',
      items: [
        { id: uuidv4(), productId: 'p1', productName: 'Executive Desk', category: 'Desks', quantity: 3, unitPrice: 15000 },
        { id: uuidv4(), productId: 'p9', productName: 'Sofa 3-Seater', category: 'Seating', quantity: 2, unitPrice: 12500 },
      ],
      totalAmount: 70000,
      versions: [
        {
          id: uuidv4(), versionNumber: 1, createdAt: day(8), status: 'pending_pricing',
          changedBy: 'salesperson', changeDescription: 'Created initial quotation',
          snapshot: { items: [], totalAmount: 0, status: 'pending_pricing' },
        },
        {
          id: uuidv4(), versionNumber: 2, createdAt: day(7), status: 'priced',
          changedBy: 'manager', changeDescription: 'Assigned pricing to items',
          snapshot: { items: [], totalAmount: 70000, status: 'priced' },
        },
        {
          id: uuidv4(), versionNumber: 3, createdAt: day(5), status: 'sent_to_client',
          changedBy: 'salesperson', changeDescription: 'Sent quotation to client',
          snapshot: { items: [], totalAmount: 70000, status: 'sent_to_client' },
        },
        {
          id: uuidv4(), versionNumber: 4, createdAt: day(3), status: 'client_rejected',
          changedBy: 'salesperson', changeDescription: 'Client rejected quotation',
          snapshot: { items: [], totalAmount: 70000, status: 'client_rejected' },
        },
      ],
      currentVersion: 4,
      createdAt: day(8),
      updatedAt: day(3),
    },
  ];

  // Set up the reference counters to match seed data
  localStorage.setItem('nammos_ref_counters', JSON.stringify({ IQ: 5, OQ: 1, year: 2026 }));
  localStorage.setItem('nammos_quotations', JSON.stringify(quotations));
}
