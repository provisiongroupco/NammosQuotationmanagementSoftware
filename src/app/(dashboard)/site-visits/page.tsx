'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRole } from '@/contexts/role-context';
import { getQuotations, claimSiteVisit } from '@/lib/store/quotation-store';
import { Quotation } from '@/types';
import { StatusBadge } from '@/components/status-badge';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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
  MapPin,
  Search,
  Clock,
  Loader2,
  CheckCircle,
  ClipboardCheck,
  Eye,
  ImageIcon,
} from 'lucide-react';

export default function SiteVisitsPage() {
  const { role } = useRole();
  const router = useRouter();
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const refresh = () => {
    const all = getQuotations();
    setQuotations(
      all.filter((q) =>
        ['pending_site_visit', 'site_visit_in_progress', 'site_visit_complete'].includes(q.status)
      )
    );
  };

  useEffect(() => {
    refresh();
  }, []);

  const filtered = useMemo(() => {
    return quotations.filter((q) => {
      const matchesSearch =
        search === '' ||
        q.referenceNumber.toLowerCase().includes(search.toLowerCase()) ||
        q.clientName.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === 'all' || q.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [quotations, search, statusFilter]);

  const stats = useMemo(() => {
    const pending = quotations.filter((q) => q.status === 'pending_site_visit').length;
    const inProgress = quotations.filter((q) => q.status === 'site_visit_in_progress').length;
    const completed = quotations.filter((q) => q.status === 'site_visit_complete').length;
    return { pending, inProgress, completed };
  }, [quotations]);

  const handleClaim = (id: string) => {
    const result = claimSiteVisit(id);
    if (result) {
      toast.success(`Claimed site visit for ${result.referenceNumber}`);
      refresh();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Site Visits</h1>
        <p className="text-sm text-muted-foreground">
          Manage site visits for quotations
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-lg bg-teal-500/10">
                <Clock className="size-5 text-teal-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.pending}</p>
                <p className="text-xs text-muted-foreground">Pending</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-lg bg-amber-500/10">
                <Loader2 className="size-5 text-amber-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.inProgress}</p>
                <p className="text-xs text-muted-foreground">In Progress</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-lg bg-emerald-500/10">
                <CheckCircle className="size-5 text-emerald-400" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.completed}</p>
                <p className="text-xs text-muted-foreground">Completed</p>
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
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="pending_site_visit">Pending</SelectItem>
            <SelectItem value="site_visit_in_progress">In Progress</SelectItem>
            <SelectItem value="site_visit_complete">Completed</SelectItem>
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
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Items</TableHead>
                <TableHead>Floor Plan</TableHead>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    No site visits found
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((q) => (
                  <TableRow key={q.id}>
                    <TableCell className="font-mono text-sm font-medium">
                      {q.referenceNumber}
                    </TableCell>
                    <TableCell>{q.clientName}</TableCell>
                    <TableCell>
                      <StatusBadge status={q.status} />
                    </TableCell>
                    <TableCell className="text-right">{q.items.length}</TableCell>
                    <TableCell>
                      {q.floorPlanUrl ? (
                        <Badge variant="outline" className="gap-1 text-teal-400 border-teal-500/30">
                          <ImageIcon className="size-3" />
                          Yes
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground text-sm">No</span>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {new Date(q.createdAt).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        {role === 'site_engineer' && q.status === 'pending_site_visit' && (
                          <Button
                            size="sm"
                            onClick={() => handleClaim(q.id)}
                            className="gap-1"
                          >
                            <ClipboardCheck className="size-3.5" />
                            Claim
                          </Button>
                        )}
                        {role === 'site_engineer' && q.status === 'site_visit_in_progress' && (
                          <Link href={`/site-visits/${q.id}`}>
                            <Button size="sm" variant="outline" className="gap-1">
                              <MapPin className="size-3.5" />
                              Continue
                            </Button>
                          </Link>
                        )}
                        {(q.status === 'site_visit_complete' || role !== 'site_engineer') && (
                          <Link href={`/site-visits/${q.id}`}>
                            <Button size="sm" variant="ghost" className="gap-1">
                              <Eye className="size-3.5" />
                              View
                            </Button>
                          </Link>
                        )}
                        {role === 'site_engineer' && q.status === 'pending_site_visit' && (
                          <Link href={`/site-visits/${q.id}`}>
                            <Button size="sm" variant="ghost" className="gap-1">
                              <Eye className="size-3.5" />
                              View
                            </Button>
                          </Link>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
