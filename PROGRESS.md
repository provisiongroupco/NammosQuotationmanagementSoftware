# NaMMos Quotation Management — Progress Tracker

## Epic 1.1: Quotation Workflow (localStorage Prototype)

### Stories

| # | Story | Description | Status |
|---|-------|-------------|--------|
| A | Create Initial Quotation | Salesperson creates IQ with client info + product selection. Generates `IQ-YYYY-NNN`, status → `pending_pricing`, Manager notified. | DONE |
| B | Manager Assigns Pricing | Manager opens IQ, inline-edits unit prices per item, saves. Status → `priced`, Salesperson notified. | DONE |
| C | Send to Client & Record Response | Salesperson sends priced IQ to client. Records approval or rejection. Status → `sent_to_client` → `client_approved` / `client_rejected`. | DONE |
| D | Create Official Quotation | Salesperson converts approved IQ to OQ. Selects material per product (mandatory). Carries over prices. Generates `OQ-YYYY-NNN`, status → `material_selection`, Manager notified. | DONE |
| E | Generate BOM / RFQ | Manager reviews OQ, generates BOM/RFQ (CSV download). Status → `awaiting_bom`, Salesperson notified. | DONE |
| F | Version History | Every status change creates a version snapshot. Version history panel shows all versions with "Current" badge on latest. | DONE |

---

### Cross-Cutting Features

| Feature | Status |
|---------|--------|
| Role switcher (Salesperson / Manager) with localStorage persistence | DONE |
| In-app notification bell (per-role, unread count, mark all read) | DONE |
| localStorage data layer (no backend) | DONE |
| NaMMos dark theme (gold #C4A962, charcoal #2d2d2d, cream #F2EADE) | DONE |
| Collapsible sidebar navigation | DONE |
| Dashboard with stats cards (Total, Initial, Official, Pending Pricing, Total Value) | DONE |
| Search bar + status filter + type filter | DONE |
| Quotation table with preview dialog on row click | DONE |
| Delete quotation with AlertDialog confirmation | DONE |
| Seed demo data on first load (4 sample quotations) | DONE |
| Reference number generation (IQ/OQ-YYYY-NNN, auto-incrementing) | DONE |
| Status badges with color coding (8 statuses) | DONE |
| Product catalog (18 seed items, localStorage CRUD) | DONE |
| Materials library (15 seed items, localStorage CRUD) | DONE |
| Currency formatting (AED) | DONE |
| Sticky summary sidebar on create/official forms | DONE |

---

## Epic 1.1b: Product & Material Modules

### Products Module (`/products`)

| Feature | Status |
|---------|--------|
| Product grid with card layout (image placeholder, name, category, price, CBM) | DONE |
| Category filter pills with counts | DONE |
| Search by name or category | DONE |
| Add Product dialog (name, category, base price, dimensions, CBM, description) | DONE |
| Delete product with confirmation | DONE |
| localStorage persistence with 18 seed products | DONE |
| Sidebar navigation link | DONE |

### Materials Module (`/materials`)

| Feature | Status |
|---------|--------|
| Material grid with swatch cards (color circle, type badge, code, price, availability) | DONE |
| Type filter pills with counts (Fabric, Leather, Wood, Metal, Glass, Stone) | DONE |
| Search by name or supplier code | DONE |
| Color-coded type badges (amber, orange, yellow, slate, cyan, gray) | DONE |
| Availability badges (In Stock / Limited / Out of Stock) with color coding | DONE |
| Add Material dialog (name, code, type, color, price, supplier, availability) | DONE |
| Delete material with confirmation | DONE |
| localStorage persistence with 15 seed materials | DONE |
| Sidebar navigation link | DONE |

---

## Epic 1.1c: Site Visit Workflow + Technician Role

### Site Visit Workflow

| Feature | Status |
|---------|--------|
| Technician role (third role with TECH badge, teal colour) | DONE |
| Role switcher updated for three roles (Salesperson / Manager / Technician) | DONE |
| Three new quotation statuses: `pending_site_visit`, `site_visit_in_progress`, `site_visit_complete` | DONE |
| Status badges with colour coding (teal, amber, emerald) | DONE |
| Official quotation now starts at `pending_site_visit` instead of `material_selection` | DONE |
| Floor plan upload on Official Quotation creation page (5MB limit, preview, remove) | DONE |
| `claimSiteVisit()` — Technician claims pending site visit, salesperson notified | DONE |
| `completeSiteVisit()` — Technician submits measurements, salesperson + manager notified | DONE |
| "Proceed to Material Selection" action for manager/salesperson when site visit complete | DONE |

### Site Visits Module (`/site-visits`)

| Feature | Status |
|---------|--------|
| Site Visits list page with stats cards (Pending / In Progress / Completed) | DONE |
| Search by reference or client name | DONE |
| Status filter (all / pending / in progress / complete) | DONE |
| Table with Reference, Client, Status, Items, Floor Plan, Date, Actions | DONE |
| Technician "Claim" button on pending rows | DONE |
| Site Visit detail page with two-column layout + sticky sidebar | DONE |
| Floor plan viewer with click-to-zoom lightbox | DONE |
| Dynamic measurement form (area name, length, width, auto-calculated area, notes, delete) | DONE |
| Total area calculation | DONE |
| Technician notes textarea | DONE |
| "Complete Site Visit" button with confirmation dialog | DONE |
| Read-only mode for non-technician roles or completed status | DONE |
| Sidebar navigation link (MapPin icon) | DONE |

### Quotation Detail Updates

| Feature | Status |
|---------|--------|
| "View Site Visit" button on official quotations in site visit statuses | DONE |
| "Proceed to Material Selection" button with confirm dialog | DONE |
| Measurements display card with table + floor plan thumbnail + technician notes | DONE |
| Seed OQ with `pending_site_visit` status (DIFC Towers) | DONE |
| Three new statuses added to quotation filter dropdown | DONE |

---

## Future Work (Not Yet Started)

### Epic 1.2: Backend Integration
| # | Task | Status |
|---|------|--------|
| 1 | Replace localStorage with Supabase (PostgreSQL) | TODO |
| 2 | User authentication (login/logout, session management) | TODO |
| 3 | Real role-based access control (replace role switcher) | TODO |
| 4 | API routes for quotation CRUD | TODO |
| 5 | Real-time notifications (Supabase subscriptions or polling) | TODO |

### Epic 1.3: Document Export
| # | Task | Status |
|---|------|--------|
| 1 | PDF quotation export (branded template with logo, items, totals) | TODO |
| 2 | Excel export with ExcelJS (embedded images, VAT calculation) | TODO |
| 3 | BOM/RFQ export as formatted PDF (not just CSV) | TODO |

### Epic 1.4: Enhanced UI/UX
| # | Task | Status |
|---|------|--------|
| 1 | Mobile / tablet responsive layout | TODO |
| 2 | Analytics dashboard (charts, trends, conversion rates) | TODO |
| 3 | Client management module (CRUD, link to quotations) | TODO |
| 4 | Product management module (add/edit/delete products) | DONE |
| 5 | Material management module (add/edit/delete materials) | DONE |
| 6 | User management module (admin only) | TODO |
| 7 | Dark/light theme toggle | TODO |
| 8 | Keyboard shortcuts | TODO |

### Epic 1.5: Advanced Features
| # | Task | Status |
|---|------|--------|
| 1 | Quotation duplication / revision flow | TODO |
| 2 | VAT calculation (5% UAE VAT) | TODO |
| 3 | Discount support (per-item and overall) | TODO |
| 4 | Visual annotation (click furniture parts → assign materials) | TODO |
| 5 | Email integration (send quotation PDF to client) | TODO |
| 6 | Audit log (who did what, when) | TODO |
| 7 | Multi-currency support | TODO |

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router) + TypeScript |
| Styling | Tailwind CSS v4 + shadcn/ui (new-york) |
| State | React Context (role) + localStorage (data) |
| Icons | Lucide React |
| Notifications | Sonner (toasts) + custom dropdown (in-app) |
| Fonts | Geist Sans + Geist Mono |

## Commands

```bash
npm run dev      # Start dev server (http://localhost:3000)
npm run build    # Production build
npm run start    # Start production server
npm run lint     # ESLint check
```
