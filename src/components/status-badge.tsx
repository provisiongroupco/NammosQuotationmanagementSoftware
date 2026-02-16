'use client';

import { Badge } from '@/components/ui/badge';
import { QuotationStatus } from '@/types';
import { cn } from '@/lib/utils';

const statusConfig: Record<QuotationStatus, { label: string; className: string }> = {
  draft: { label: 'Draft', className: 'bg-muted text-muted-foreground' },
  pending_pricing: { label: 'Pending Pricing', className: 'bg-warning/20 text-warning border-warning/30' },
  priced: { label: 'Priced', className: 'bg-primary/20 text-primary border-primary/30' },
  sent_to_client: { label: 'Sent to Client', className: 'bg-blue-500/20 text-blue-400 border-blue-500/30' },
  client_approved: { label: 'Client Approved', className: 'bg-success/20 text-green-400 border-success/30' },
  client_rejected: { label: 'Client Rejected', className: 'bg-destructive/20 text-red-400 border-destructive/30' },
  pending_site_visit: { label: 'Pending Site Visit', className: 'bg-teal-500/20 text-teal-400 border-teal-500/30' },
  site_visit_in_progress: { label: 'Site Visit In Progress', className: 'bg-amber-500/20 text-amber-400 border-amber-500/30' },
  site_visit_complete: { label: 'Site Visit Complete', className: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' },
  material_selection: { label: 'Material Selection', className: 'bg-purple-500/20 text-purple-400 border-purple-500/30' },
  awaiting_bom: { label: 'Awaiting BOM', className: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30' },
};

export function StatusBadge({ status }: { status: QuotationStatus }) {
  const config = statusConfig[status];
  return (
    <Badge variant="outline" className={cn('border', config.className)}>
      {config.label}
    </Badge>
  );
}
