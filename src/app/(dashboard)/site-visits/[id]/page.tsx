'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useRole } from '@/contexts/role-context';
import {
  getQuotationById,
  completeSiteVisit,
  claimSiteVisit,
  saveFloorPlanAnnotations,
  formatCurrency,
} from '@/lib/store/quotation-store';
import { Quotation, FloorPlanAnnotation } from '@/types';
import { FloorPlanAnnotator } from '@/components/floor-plan-annotator';
import { FloorPlanAnnotationViewer } from '@/components/floor-plan-annotation-viewer';
import { StatusBadge } from '@/components/status-badge';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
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
  ArrowLeft,
  ImageIcon,
  ClipboardCheck,
  CheckCircle,
  PenLine,
} from 'lucide-react';

export default function SiteVisitDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { role } = useRole();
  const [quotation, setQuotation] = useState<Quotation | null>(null);
  const [technicianNote, setTechnicianNote] = useState('');
  const [showComplete, setShowComplete] = useState(false);
  const [annotatorOpen, setAnnotatorOpen] = useState(false);
  const [annotations, setAnnotations] = useState<FloorPlanAnnotation[]>([]);

  const refresh = () => {
    const q = getQuotationById(params.id as string);
    if (q) {
      setQuotation(q);
      if (q.siteVisitTechnicianNote) {
        setTechnicianNote(q.siteVisitTechnicianNote);
      }
      if (q.floorPlanAnnotations) {
        setAnnotations(q.floorPlanAnnotations);
      }
    }
  };

  useEffect(() => {
    refresh();
  }, [params.id]);

  if (!quotation) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <p className="text-muted-foreground">Site visit not found</p>
        <Link href="/site-visits">
          <Button variant="link" className="mt-2">Back to Site Visits</Button>
        </Link>
      </div>
    );
  }

  const isTechnician = role === 'technician';
  const isInProgress = quotation.status === 'site_visit_in_progress';
  const isPending = quotation.status === 'pending_site_visit';
  const isComplete = quotation.status === 'site_visit_complete';
  const canEdit = isTechnician && isInProgress;
  const canClaim = isTechnician && isPending;

  const handleClaim = () => {
    const result = claimSiteVisit(quotation.id);
    if (result) {
      toast.success('Site visit claimed');
      refresh();
    }
  };

  const handleComplete = () => {
    const result = completeSiteVisit(quotation.id, [], technicianNote || undefined, annotations.length > 0 ? annotations : undefined);
    if (result) {
      toast.success('Site visit completed');
      setShowComplete(false);
      refresh();
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <Link href="/site-visits">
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
              Site Visit — {quotation.clientName}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {canClaim && (
            <Button onClick={handleClaim} className="gap-2">
              <ClipboardCheck className="size-4" />
              Claim Site Visit
            </Button>
          )}
          {canEdit && (
            <Button
              onClick={() => setShowComplete(true)}
              className="gap-2 bg-emerald-600 hover:bg-emerald-700"
            >
              <CheckCircle className="size-4" />
              Complete Site Visit
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Floor Plan Card */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <ImageIcon className="size-5 text-teal-400" />
                  Floor Plan
                </CardTitle>
                {quotation.floorPlanUrl && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setAnnotatorOpen(true)}
                    className="gap-1.5"
                  >
                    <PenLine className="size-3.5" />
                    {canEdit ? 'Annotate Floor Plan' : 'View Annotations'}
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {quotation.floorPlanUrl ? (
                <div
                  className="rounded-lg border overflow-hidden cursor-pointer hover:ring-2 hover:ring-primary/40 transition-shadow"
                  onClick={() => setAnnotatorOpen(true)}
                >
                  {annotations.length > 0 ? (
                    <FloorPlanAnnotationViewer
                      imageUrl={quotation.floorPlanUrl}
                      annotations={annotations}
                      className="w-full bg-secondary/30"
                    />
                  ) : (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={quotation.floorPlanUrl}
                      alt="Floor plan"
                      className="w-full max-h-80 object-contain bg-secondary/30"
                    />
                  )}
                  {annotations.length > 0 && (
                    <p className="text-xs text-center text-primary py-2">
                      {annotations.length} annotation{annotations.length !== 1 ? 's' : ''} — Click to {canEdit ? 'edit' : 'view'}
                    </p>
                  )}
                  {annotations.length === 0 && (
                    <p className="text-xs text-center text-muted-foreground py-2">
                      Click to {canEdit ? 'annotate' : 'enlarge'}
                    </p>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                  <ImageIcon className="size-10 mb-2 opacity-40" />
                  <p className="text-sm">No floor plan uploaded</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Technician Notes */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Technician Notes</CardTitle>
            </CardHeader>
            <CardContent>
              {canEdit ? (
                <Textarea
                  placeholder="Add notes about the site visit..."
                  value={technicianNote}
                  onChange={(e) => setTechnicianNote(e.target.value)}
                  rows={4}
                />
              ) : (
                <p className="text-sm text-muted-foreground">
                  {quotation.siteVisitTechnicianNote || 'No notes provided.'}
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="lg:col-span-1">
          <div className="sticky top-20">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Site Visit Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Reference</span>
                    <span className="font-mono text-xs">{quotation.referenceNumber}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Client</span>
                    <span className="text-right truncate max-w-[150px]">{quotation.clientName}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Status</span>
                    <StatusBadge status={quotation.status} />
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Products</span>
                    <span>{quotation.items.length}</span>
                  </div>
                  {!isTechnician && (
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Total Value</span>
                      <span className="font-medium text-primary">
                        {formatCurrency(quotation.totalAmount)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Floor Plan</span>
                    <span className={quotation.floorPlanUrl ? 'text-teal-400' : 'text-muted-foreground'}>
                      {quotation.floorPlanUrl ? 'Yes' : 'No'}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Annotations</span>
                    <span>{annotations.length}</span>
                  </div>
                </div>
                {quotation.siteVisitClaimedAt && (
                  <>
                    <Separator />
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Claimed</span>
                        <span className="text-xs">
                          {new Date(quotation.siteVisitClaimedAt).toLocaleDateString('en-GB', {
                            day: 'numeric', month: 'short', year: 'numeric',
                          })}
                        </span>
                      </div>
                      {quotation.siteVisitCompletedAt && (
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Completed</span>
                          <span className="text-xs">
                            {new Date(quotation.siteVisitCompletedAt).toLocaleDateString('en-GB', {
                              day: 'numeric', month: 'short', year: 'numeric',
                            })}
                          </span>
                        </div>
                      )}
                    </div>
                  </>
                )}
                <Separator />
                <Link href={`/quotations/${quotation.id}`}>
                  <Button variant="outline" className="w-full" size="sm">
                    View Quotation
                  </Button>
                </Link>
                {quotation.type === 'initial' && quotation.status === 'site_visit_complete' && (
                  <Link href={`/quotations/${quotation.id}/official`}>
                    <Button className="w-full gap-2" size="sm">
                      Create Official Quotation
                    </Button>
                  </Link>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Complete Confirmation Dialog */}
      <AlertDialog open={showComplete} onOpenChange={setShowComplete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Complete Site Visit</AlertDialogTitle>
            <AlertDialogDescription>
              Complete the site visit for {quotation.referenceNumber}?
              {annotations.length > 0 && ` ${annotations.length} floor plan annotation${annotations.length !== 1 ? 's' : ''} will be saved.`}
              {' '}The salesperson and manager will be notified.
              {quotation.type === 'initial' && ' The salesperson can then create the official quotation with material selection.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleComplete}>
              Complete Site Visit
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Floor Plan Annotator */}
      {annotatorOpen && quotation.floorPlanUrl && (
        <FloorPlanAnnotator
          open={annotatorOpen}
          onClose={() => setAnnotatorOpen(false)}
          imageUrl={quotation.floorPlanUrl}
          annotations={annotations}
          readOnly={!canEdit}
          onSave={(updated) => {
            setAnnotations(updated);
            saveFloorPlanAnnotations(quotation.id, updated);
            toast.success(`${updated.length} annotation${updated.length !== 1 ? 's' : ''} saved`);
          }}
        />
      )}
    </div>
  );
}
