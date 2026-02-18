'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRole } from '@/contexts/role-context';
import { getQuotations, deleteQuotation, formatCurrency } from '@/lib/store/quotation-store';
import { Quotation, QuotationStatus, QuotationType } from '@/types';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  FileText,
  Search,
  MoreHorizontal,
  Eye,
  Trash2,
  TrendingUp,
  Clock,
  CheckCircle,
  DollarSign,
  RotateCcw,
} from 'lucide-react';
import { toast } from 'sonner';
import { seedDemoData } from './seed';

export default function QuotationsPage() {
  const { role } = useRole();
  const router = useRouter();
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [previewQuotation, setPreviewQuotation] = useState<Quotation | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const refresh = () => setQuotations(getQuotations());

  useEffect(() => {
    const existing = getQuotations();
    if (existing.length === 0) {
      seedDemoData();
    }
    refresh();
  }, []);

  const filtered = useMemo(() => {
    return quotations.filter((q) => {
      const matchesSearch =
        search === '' ||
        q.referenceNumber.toLowerCase().includes(search.toLowerCase()) ||
        q.clientName.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === 'all' || q.status === statusFilter;
      const matchesType = typeFilter === 'all' || q.type === typeFilter;
      return matchesSearch && matchesStatus && matchesType;
    });
  }, [quotations, search, statusFilter, typeFilter]);

  const stats = useMemo(() => {
    const total = quotations.length;
    const initial = quotations.filter((q) => q.type === 'initial').length;
    const official = quotations.filter((q) => q.type === 'official').length;
    const pendingPricing = quotations.filter((q) => q.status === 'pending_pricing').length;
    const totalValue = quotations.reduce((sum, q) => sum + q.totalAmount, 0);
    return { total, initial, official, pendingPricing, totalValue };
  }, [quotations]);

  const handleDelete = () => {
    if (deleteId) {
      deleteQuotation(deleteId);
      setDeleteId(null);
      refresh();
    }
  };

  const handleResetData = () => {
    const keys = Object.keys(localStorage).filter((k) => k.startsWith('nammos_'));
    keys.forEach((k) => localStorage.removeItem(k));
    seedDemoData();
    refresh();
    toast.success('Demo data has been reset');
  };

  const getCreatedByLabel = (quotation: Quotation) => {
    const creator = quotation.createdBy ?? quotation.created_by ?? quotation.versions[0]?.changedBy;
    if (!creator) return '—';
    return creator.charAt(0).toUpperCase() + creator.slice(1);
  };

  const formatCreatedDate = (createdAt: string) => {
    return new Date(createdAt).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Quotations</h1>
          <p className="text-sm text-muted-foreground">
            Manage initial and official quotations
          </p>
        </div>
        <Button variant="outline" size="sm" className="gap-2" onClick={handleResetData}>
          <RotateCcw className="size-3.5" />
          Reset Demo Data
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10">
                <FileText className="size-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.total}</p>
                <p className="text-xs text-muted-foreground">Total</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-lg bg-blue-500/10">
                <Clock className="size-5 text-blue-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.initial}</p>
                <p className="text-xs text-muted-foreground">Initial</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-lg bg-success/10">
                <CheckCircle className="size-5 text-green-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.official}</p>
                <p className="text-xs text-muted-foreground">Official</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-lg bg-warning/10">
                <TrendingUp className="size-5 text-warning" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.pendingPricing}</p>
                <p className="text-xs text-muted-foreground">Pending Pricing</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10">
                <DollarSign className="size-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold text-primary">
                  {formatCurrency(stats.totalValue)}
                </p>
                <p className="text-xs text-muted-foreground">Total Value</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            placeholder="Search by reference or client..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="pending_pricing">Pending Pricing</SelectItem>
            <SelectItem value="priced">Priced</SelectItem>
            <SelectItem value="sent_to_client">Sent to Client</SelectItem>
            <SelectItem value="client_approved">Client Approved</SelectItem>
            <SelectItem value="client_rejected">Client Rejected</SelectItem>
            <SelectItem value="pending_site_visit">Pending Site Visit</SelectItem>
            <SelectItem value="site_visit_in_progress">Site Visit In Progress</SelectItem>
            <SelectItem value="site_visit_complete">Site Visit Complete</SelectItem>
            <SelectItem value="material_selection">Material Selection</SelectItem>
            <SelectItem value="awaiting_bom">Awaiting BOM</SelectItem>
          </SelectContent>
        </Select>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="All Types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="initial">Initial</SelectItem>
            <SelectItem value="official">Official</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Reference</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Items</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                    No quotations found
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((q) => (
                  <TableRow
                    key={q.id}
                    className="cursor-pointer"
                    onClick={() => setPreviewQuotation(q)}
                  >
                    <TableCell className="font-mono text-sm font-medium">
                      {q.referenceNumber}
                      {q.revisionNumber && (
                        <Badge variant="outline" className="ml-2 text-xs">R{q.revisionNumber}</Badge>
                      )}
                    </TableCell>
                    <TableCell>{q.clientName}</TableCell>
                    <TableCell>
                      <div className="space-y-0.5">
                        <div className="text-sm capitalize">{getCreatedByLabel(q)}</div>
                        <div className="text-xs text-muted-foreground">
                          {formatCreatedDate(q.createdAt)}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={q.type === 'initial' ? 'secondary' : 'default'} className="text-xs">
                        {q.type === 'initial' ? 'Initial' : 'Official'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={q.status} />
                    </TableCell>
                    <TableCell className="text-right">{q.items.length}</TableCell>
                    <TableCell className="text-right font-medium">
                      {q.totalAmount > 0 ? formatCurrency(q.totalAmount) : '—'}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                          <Button variant="ghost" size="icon-sm">
                            <MoreHorizontal className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={(e) => {
                              e.stopPropagation();
                              router.push(`/quotations/${q.id}`);
                            }}
                          >
                            <Eye className="size-4" />
                            View Details
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteId(q.id);
                            }}
                          >
                            <Trash2 className="size-4" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Preview Dialog */}
      <Dialog open={!!previewQuotation} onOpenChange={() => setPreviewQuotation(null)}>
        <DialogContent className="sm:max-w-lg">
          {previewQuotation && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  {previewQuotation.referenceNumber}
                  {previewQuotation.revisionNumber && (
                    <Badge variant="outline" className="text-xs">R{previewQuotation.revisionNumber}</Badge>
                  )}
                  <Badge variant={previewQuotation.type === 'initial' ? 'secondary' : 'default'} className="text-xs">
                    {previewQuotation.type === 'initial' ? 'Initial' : 'Official'}
                  </Badge>
                </DialogTitle>
                <DialogDescription>
                  {previewQuotation.clientName} — {previewQuotation.clientEmail}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Status</span>
                  <StatusBadge status={previewQuotation.status} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Items</span>
                  <span className="text-sm">{previewQuotation.items.length} products</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Total</span>
                  <span className="text-sm font-bold text-primary">
                    {previewQuotation.totalAmount > 0 ? formatCurrency(previewQuotation.totalAmount) : 'Pending'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Version</span>
                  <span className="text-sm">v{previewQuotation.currentVersion}</span>
                </div>
                <div className="pt-3">
                  <Button
                    className="w-full"
                    onClick={() => {
                      setPreviewQuotation(null);
                      router.push(`/quotations/${previewQuotation.id}`);
                    }}
                  >
                    View Full Details
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Alert */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Quotation</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this quotation? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
