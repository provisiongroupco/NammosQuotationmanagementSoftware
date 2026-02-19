'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useRole } from '@/contexts/role-context';
import {
  getQuotationById,
  updateQuotationPricing,
  updateQuotationStatus,
  formatCurrency,
} from '@/lib/store/quotation-store';
import { addNotification } from '@/lib/store/notification-store';
import { Quotation, QuotationItem } from '@/types';
import { StatusBadge } from '@/components/status-badge';
import { VersionHistoryPanel } from '@/components/version-history-panel';
import { FloorPlanAnnotationViewer } from '@/components/floor-plan-annotation-viewer';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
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
import { getProducts } from '@/lib/store/product-store';
import type { Product } from '@/types';
import {
  ArrowLeft,
  DollarSign,
  Send,
  CheckCircle,
  XCircle,
  FileUp,
  History,
  Download,
  Package,
  MapPin,
  ArrowRight,
  Ruler,
  ImageIcon,
  RefreshCw,
} from 'lucide-react';

export default function QuotationDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { role } = useRole();
  const [quotation, setQuotation] = useState<Quotation | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editItems, setEditItems] = useState<QuotationItem[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    description: string;
    action: () => void;
  } | null>(null);
  const [productMap, setProductMap] = useState<Record<string, Product>>({});
  const [previewImage, setPreviewImage] = useState<{ url: string; name: string } | null>(null);

  const refresh = () => {
    const q = getQuotationById(params.id as string);
    if (q) {
      setQuotation(q);
      setEditItems(JSON.parse(JSON.stringify(q.items)));
    }
  };

  useEffect(() => {
    refresh();
    const products = getProducts();
    const map: Record<string, Product> = {};
    products.forEach((p) => { map[p.id] = p; });
    setProductMap(map);
  }, [params.id]);

  if (!quotation) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <p className="text-muted-foreground">Quotation not found</p>
        <Link href="/quotations">
          <Button variant="link" className="mt-2">Back to Quotations</Button>
        </Link>
      </div>
    );
  }

  const handleSavePricing = () => {
    const hasEmptyPrices = editItems.some((item) => item.unitPrice === null || item.unitPrice <= 0);
    if (hasEmptyPrices) {
      toast.error('Please assign a price to all items');
      return;
    }
    updateQuotationPricing(quotation.id, editItems);
    setIsEditing(false);
    refresh();
    toast.success('Pricing saved successfully');
  };

  const handleSendToClient = () => {
    setConfirmAction({
      title: 'Send to Client',
      description: `Send ${quotation.referenceNumber} to ${quotation.clientName}? The client will be able to review the quotation.`,
      action: () => {
        updateQuotationStatus(quotation.id, 'sent_to_client', 'salesperson', 'Sent quotation to client');
        refresh();
        toast.success('Quotation sent to client');
      },
    });
  };

  const handleClientApproved = () => {
    setConfirmAction({
      title: 'Client Approved',
      description: `Mark ${quotation.referenceNumber} as approved by ${quotation.clientName}?`,
      action: () => {
        updateQuotationStatus(quotation.id, 'client_approved', 'salesperson', 'Client approved quotation');
        refresh();
        toast.success('Quotation marked as approved');
      },
    });
  };

  const handleClientRejected = () => {
    setConfirmAction({
      title: 'Client Rejected',
      description: `Mark ${quotation.referenceNumber} as rejected by ${quotation.clientName}?`,
      action: () => {
        updateQuotationStatus(quotation.id, 'client_rejected', 'salesperson', 'Client rejected quotation');
        refresh();
        toast.error('Quotation marked as rejected');
      },
    });
  };

  const handleGenerateBOM = () => {
    setConfirmAction({
      title: 'Generate BOM / RFQ',
      description: `Generate Bill of Materials and RFQ document for ${quotation.referenceNumber}? This will mark the quotation as "Awaiting BOM".`,
      action: () => {
        updateQuotationStatus(quotation.id, 'awaiting_bom', 'manager', 'Generated BOM/RFQ document');
        refresh();
        toast.success('BOM/RFQ generated successfully');

        // Trigger a mock CSV download
        const csvLines = [
          'Product,Material,Quantity,Unit Price (AED),Total (AED)',
          ...quotation.items.map((item) =>
            `"${item.productName}","${item.materialName || 'N/A'}",${item.quantity},${item.unitPrice || 0},${(item.quantity * (item.unitPrice || 0))}`
          ),
          `,,,,${formatCurrency(quotation.totalAmount)}`,
        ];
        const blob = new Blob([csvLines.join('\n')], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${quotation.referenceNumber}-BOM.csv`;
        a.click();
        URL.revokeObjectURL(url);
      },
    });
  };

  const updateItemPrice = (id: string, price: number) => {
    setEditItems(editItems.map((item) => (item.id === id ? { ...item, unitPrice: price } : item)));
  };

  // Determine available actions based on role + status
  const canAssignPrices = role === 'manager' && quotation.status === 'pending_pricing';
  const canSendToClient = role === 'salesperson' && quotation.status === 'priced';
  const canApproveReject = role === 'salesperson' && quotation.status === 'sent_to_client';
  const canCreateOfficial =
    role === 'salesperson' && quotation.type === 'initial' &&
    (quotation.status === 'client_approved' || quotation.status === 'site_visit_complete');
  const canGenerateBOM =
    role === 'manager' && quotation.status === 'material_selection' && quotation.type === 'official';
  const canViewSiteVisit =
    ['pending_site_visit', 'site_visit_in_progress', 'site_visit_complete'].includes(quotation.status) ||
    (quotation.type === 'official' && ['material_selection', 'awaiting_bom'].includes(quotation.status));
  const canConductSiteVisit =
    quotation.type === 'initial' && quotation.status === 'client_approved' && (role === 'salesperson' || role === 'manager');
  const canCreateRevision = role === 'salesperson' && quotation.type === 'initial' && quotation.status === 'client_rejected';

  const handleConductSiteVisit = () => {
    setConfirmAction({
      title: 'Conduct Site Visit',
      description: `Schedule a site visit for ${quotation.referenceNumber}? A site engineer will be notified to conduct the visit and take measurements.`,
      action: () => {
        updateQuotationStatus(quotation.id, 'pending_site_visit', role, 'Scheduled site visit before official quotation');
        addNotification(
          'Site Visit Required',
          `${quotation.referenceNumber} for ${quotation.clientName} requires a site visit`,
          'site_engineer',
          quotation.id,
          quotation.referenceNumber
        );
        refresh();
        toast.success('Site visit scheduled — site engineer notified');
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <Link href="/quotations">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="size-5" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold font-mono">{quotation.referenceNumber}</h1>
              <Badge variant={quotation.type === 'initial' ? 'secondary' : 'default'}>
                {quotation.type === 'initial' ? 'Initial' : 'Official'}
              </Badge>
              <StatusBadge status={quotation.status} />
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              {quotation.clientName} — {quotation.clientEmail || 'No email'}
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="gap-2"
          onClick={() => setShowHistory(!showHistory)}
        >
          <History className="size-4" />
          {showHistory ? 'Hide' : 'Show'} Log
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className={`${showHistory ? 'lg:col-span-2' : 'lg:col-span-3'} space-y-6`}>
          {/* Action Bar */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-wrap items-center gap-3">
                {canAssignPrices && !isEditing && (
                  <Button onClick={() => setIsEditing(true)} className="gap-2">
                    <DollarSign className="size-4" />
                    Assign Prices
                  </Button>
                )}
                {isEditing && (
                  <>
                    <Button onClick={handleSavePricing} className="gap-2">
                      <CheckCircle className="size-4" />
                      Save Prices
                    </Button>
                    <Button variant="outline" onClick={() => { setIsEditing(false); setEditItems(JSON.parse(JSON.stringify(quotation.items))); }}>
                      Cancel
                    </Button>
                  </>
                )}
                {canSendToClient && (
                  <Button onClick={handleSendToClient} className="gap-2">
                    <Send className="size-4" />
                    Send to Client
                  </Button>
                )}
                {canApproveReject && (
                  <>
                    <Button onClick={handleClientApproved} className="gap-2 bg-green-600 hover:bg-green-700 text-white">
                      <CheckCircle className="size-4" />
                      Client Approved
                    </Button>
                    <Button variant="destructive" onClick={handleClientRejected} className="gap-2">
                      <XCircle className="size-4" />
                      Client Rejected
                    </Button>
                  </>
                )}
                {canCreateOfficial && (
                  <Link href={`/quotations/${quotation.id}/official`}>
                    <Button className="gap-2">
                      <FileUp className="size-4" />
                      Create Official Quotation
                    </Button>
                  </Link>
                )}
                {canGenerateBOM && (
                  <Button onClick={handleGenerateBOM} className="gap-2">
                    <Download className="size-4" />
                    Generate BOM / RFQ
                  </Button>
                )}
                {canConductSiteVisit && (
                  <Button onClick={handleConductSiteVisit} className="gap-2 bg-teal-600 hover:bg-teal-700 text-white">
                    <MapPin className="size-4" />
                    Conduct Site Visit
                  </Button>
                )}
                {canViewSiteVisit && (
                  <Link href={`/site-visits/${quotation.id}`}>
                    <Button variant="outline" className="gap-2">
                      <MapPin className="size-4" />
                      View Site Visit
                    </Button>
                  </Link>
                )}
                {canCreateRevision && (
                  <Link href={`/quotations/${quotation.id}/revise`}>
                    <Button className="gap-2" variant="outline">
                      <RefreshCw className="size-4" />
                      Create Revision
                    </Button>
                  </Link>
                )}
                {!canAssignPrices && !canSendToClient && !canApproveReject && !canCreateOfficial && !canGenerateBOM && !canViewSiteVisit && !canConductSiteVisit && !canCreateRevision && !isEditing && (
                  <p className="text-sm text-muted-foreground">
                    No actions available for your role at this status.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Items Table */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Quotation Items</CardTitle>
              <CardDescription>
                {quotation.items.length} products — {quotation.totalAmount > 0 ? formatCurrency(quotation.totalAmount) : 'Pricing pending'}
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[50px]">#</TableHead>
                    <TableHead>Product</TableHead>
                    {quotation.type === 'official' && <TableHead>Material</TableHead>}
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Unit Price</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(isEditing ? editItems : quotation.items).map((item, idx) => {
                    const product = productMap[item.productId];
                    return (
                    <TableRow key={item.id}>
                      <TableCell className="text-muted-foreground">{idx + 1}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-4">
                          <div
                            className={`size-24 rounded-lg bg-secondary/50 shrink-0 overflow-hidden ${product?.imageUrl ? 'cursor-pointer hover:ring-2 hover:ring-primary/40 transition-shadow' : ''}`}
                            onClick={() => product?.imageUrl && setPreviewImage({ url: product.imageUrl, name: item.productName })}
                          >
                            {product?.imageUrl ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={product.imageUrl}
                                alt={item.productName}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <Package className="size-6 text-muted-foreground" />
                              </div>
                            )}
                          </div>
                          <div>
                            <p className="font-medium">{item.productName}</p>
                            <p className="text-xs text-muted-foreground">{item.category}</p>
                            {product?.dimensions && (
                              <p className="text-xs text-muted-foreground">{product.dimensions} cm</p>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      {quotation.type === 'official' && (
                        <TableCell>
                          {item.materialName ? (
                            <Badge variant="outline" className="text-xs">{item.materialName}</Badge>
                          ) : '—'}
                        </TableCell>
                      )}
                      <TableCell className="text-right">{item.quantity}</TableCell>
                      <TableCell className="text-right">
                        {isEditing ? (
                          <Input
                            type="number"
                            min={0}
                            value={item.unitPrice || ''}
                            onChange={(e) => updateItemPrice(item.id, parseFloat(e.target.value) || 0)}
                            className="w-28 text-right ml-auto"
                            placeholder="0"
                          />
                        ) : item.unitPrice !== null ? (
                          formatCurrency(item.unitPrice)
                        ) : (
                          <Badge variant="outline" className="text-xs text-warning border-warning/30">
                            Pending
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {item.unitPrice !== null ? formatCurrency(item.quantity * item.unitPrice) : '—'}
                      </TableCell>
                    </TableRow>
                    );
                  })}
                  {/* Total row */}
                  <TableRow className="bg-secondary/30">
                    <TableCell colSpan={quotation.type === 'official' ? 4 : 3} />
                    <TableCell className="text-right font-bold">Total</TableCell>
                    <TableCell className="text-right font-bold text-primary text-lg">
                      {isEditing
                        ? formatCurrency(editItems.reduce((sum, i) => sum + i.quantity * (i.unitPrice || 0), 0))
                        : quotation.totalAmount > 0
                        ? formatCurrency(quotation.totalAmount)
                        : '—'}
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Details Card */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Details</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground">Created</p>
                  <p className="text-sm">
                    {new Date(quotation.createdAt).toLocaleDateString('en-GB', {
                      day: 'numeric', month: 'short', year: 'numeric',
                    })}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Last Updated</p>
                  <p className="text-sm">
                    {new Date(quotation.updatedAt).toLocaleDateString('en-GB', {
                      day: 'numeric', month: 'short', year: 'numeric',
                    })}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Version</p>
                  <p className="text-sm">v{quotation.currentVersion}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Parent Quotation</p>
                  <p className="text-sm">
                    {quotation.parentQuotationId ? (
                      <Link href={`/quotations/${quotation.parentQuotationId}`} className="text-primary hover:underline font-mono text-xs">
                        View Parent
                      </Link>
                    ) : 'N/A'}
                  </p>
                </div>
              </div>
              {quotation.notes && (
                <div className="mt-4 pt-4 border-t">
                  <p className="text-xs text-muted-foreground mb-1">Notes</p>
                  <p className="text-sm">{quotation.notes}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Site Engineer Notes (shown when notes exist from site visit) */}
          {quotation.siteVisitEngineerNote && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Site Engineer Notes</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm">{quotation.siteVisitEngineerNote}</p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Log Sidebar */}
        {showHistory && (
          <div className="lg:col-span-1">
            <div className="sticky top-20">
              <VersionHistoryPanel versions={quotation.versions} currentVersion={quotation.currentVersion} />
            </div>
          </div>
        )}
      </div>

      {/* Confirm Dialog */}
      <AlertDialog open={!!confirmAction} onOpenChange={() => setConfirmAction(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirmAction?.title}</AlertDialogTitle>
            <AlertDialogDescription>{confirmAction?.description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                confirmAction?.action();
                setConfirmAction(null);
              }}
            >
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Image Lightbox */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 cursor-pointer"
          onClick={() => setPreviewImage(null)}
        >
          <div className="relative max-w-3xl max-h-[80vh] m-6" onClick={(e) => e.stopPropagation()}>
            {previewImage.name === 'Floor Plan' && quotation.floorPlanAnnotations && quotation.floorPlanAnnotations.length > 0 ? (
              <FloorPlanAnnotationViewer
                imageUrl={previewImage.url}
                annotations={quotation.floorPlanAnnotations}
                className="max-w-full max-h-[80vh] rounded-xl shadow-2xl overflow-hidden"
              />
            ) : (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={previewImage.url}
                alt={previewImage.name}
                className="max-w-full max-h-[80vh] object-contain rounded-xl shadow-2xl"
              />
            )}
            <p className="text-center text-sm text-white/70 mt-3">{previewImage.name}</p>
            <button
              onClick={() => setPreviewImage(null)}
              className="absolute -top-3 -right-3 size-8 rounded-full bg-background border flex items-center justify-center hover:bg-secondary transition-colors"
            >
              <span className="sr-only">Close</span>
              <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
