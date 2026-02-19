'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useRole } from '@/contexts/role-context';
import {
  getQuotationById,
  completeSiteVisit,
  claimSiteVisit,
  saveCanvasData,
  saveSiteImageIds,
  formatCurrency,
} from '@/lib/store/quotation-store';
import { saveImage, deleteImage, getImageUrls } from '@/lib/store/image-store';
import { Quotation, FloorPlanAnnotation, FreehandStroke, CanvasMode, ImageTransform } from '@/types';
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
  Pencil,
  Camera,
  Plus,
  Trash2,
  X,
  Loader2,
  Layers,
} from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

export default function SiteVisitDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { role } = useRole();
  const [quotation, setQuotation] = useState<Quotation | null>(null);
  const [engineerNote, setEngineerNote] = useState('');
  const [showComplete, setShowComplete] = useState(false);
  const [annotatorOpen, setAnnotatorOpen] = useState(false);
  const [showModeChoice, setShowModeChoice] = useState(false);
  const [annotations, setAnnotations] = useState<FloorPlanAnnotation[]>([]);
  const [freehandStrokes, setFreehandStrokes] = useState<FreehandStroke[]>([]);
  const [canvasMode, setCanvasMode] = useState<CanvasMode>('image_annotation');
  const [imageTransform, setImageTransform] = useState<ImageTransform | undefined>();
  const [siteImageIds, setSiteImageIds] = useState<string[]>([]);
  const [siteImageUrls, setSiteImageUrls] = useState<Record<string, string>>({});
  const [uploadingImages, setUploadingImages] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const refresh = () => {
    const q = getQuotationById(params.id as string);
    if (q) {
      setQuotation(q);
      if (q.siteVisitEngineerNote) {
        setEngineerNote(q.siteVisitEngineerNote);
      }
      if (q.floorPlanAnnotations) {
        setAnnotations(q.floorPlanAnnotations);
      }
      if (q.freehandStrokes) {
        setFreehandStrokes(q.freehandStrokes);
      }
      if (q.canvasMode) {
        setCanvasMode(q.canvasMode);
      }
      if (q.imageTransform) {
        setImageTransform(q.imageTransform);
      }
      if (q.siteImageIds) {
        setSiteImageIds(q.siteImageIds);
      }
    }
  };

  useEffect(() => {
    refresh();
  }, [params.id]);

  // Load image URLs from IndexedDB when IDs change
  useEffect(() => {
    if (siteImageIds.length === 0) {
      setSiteImageUrls({});
      return;
    }
    let cancelled = false;
    getImageUrls(siteImageIds).then((urls) => {
      if (!cancelled) setSiteImageUrls(urls);
    });
    return () => {
      cancelled = true;
      // Revoke old object URLs
      Object.values(siteImageUrls).forEach(URL.revokeObjectURL);
    };
  }, [siteImageIds]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !quotation) return;

    setUploadingImages(true);
    const newIds: string[] = [];

    for (const file of Array.from(files)) {
      const id = uuidv4();
      await saveImage(id, file);
      newIds.push(id);
    }

    const updatedIds = [...siteImageIds, ...newIds];
    setSiteImageIds(updatedIds);
    saveSiteImageIds(quotation.id, updatedIds);
    setUploadingImages(false);

    // Reset file input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDeleteImage = async (imageId: string) => {
    if (!quotation) return;
    await deleteImage(imageId);

    // Revoke the object URL
    if (siteImageUrls[imageId]) {
      URL.revokeObjectURL(siteImageUrls[imageId]);
    }

    const updatedIds = siteImageIds.filter((id) => id !== imageId);
    setSiteImageIds(updatedIds);
    saveSiteImageIds(quotation.id, updatedIds);
  };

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

  const isSiteEngineer = role === 'site_engineer';
  const isInProgress = quotation.status === 'site_visit_in_progress';
  const isPending = quotation.status === 'pending_site_visit';
  const isComplete = quotation.status === 'site_visit_complete';
  const canEdit = isSiteEngineer && isInProgress;
  const canClaim = isSiteEngineer && isPending;

  const openAnnotator = (mode?: CanvasMode) => {
    if (mode) {
      setCanvasMode(mode);
    } else if (!quotation.floorPlanUrl) {
      setCanvasMode('blank_canvas');
    }
    setAnnotatorOpen(true);
    setShowModeChoice(false);
  };

  const handleAnnotateClick = () => {
    if (quotation.floorPlanUrl) {
      // Has an image — let user choose mode
      setShowModeChoice(true);
    } else {
      // No image — go straight to blank canvas
      openAnnotator('blank_canvas');
    }
  };

  const handleClaim = () => {
    const result = claimSiteVisit(quotation.id);
    if (result) {
      toast.success('Site visit claimed');
      refresh();
    }
  };

  const handleComplete = () => {
    const result = completeSiteVisit(quotation.id, [], engineerNote || undefined, annotations.length > 0 ? annotations : undefined);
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
              className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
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
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleAnnotateClick}
                  className="gap-1.5"
                >
                  <PenLine className="size-3.5" />
                  {canEdit
                    ? (quotation.floorPlanUrl ? 'Annotate' : 'Sketch from Scratch')
                    : 'View Annotations'}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {quotation.floorPlanUrl || annotations.length > 0 || freehandStrokes.length > 0 ? (
                <div
                  className="rounded-lg border overflow-hidden cursor-pointer hover:ring-2 hover:ring-primary/40 transition-shadow"
                  onClick={handleAnnotateClick}
                >
                  {annotations.length > 0 || freehandStrokes.length > 0 ? (
                    <FloorPlanAnnotationViewer
                      imageUrl={quotation.floorPlanUrl}
                      annotations={annotations}
                      freehandStrokes={freehandStrokes}
                      imageTransform={imageTransform}
                      className="w-full bg-secondary/30"
                    />
                  ) : (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={quotation.floorPlanUrl!}
                      alt="Floor plan"
                      className="w-full max-h-80 object-contain bg-secondary/30"
                    />
                  )}
                  {(annotations.length > 0 || freehandStrokes.length > 0) && (
                    <p className="text-xs text-center text-primary py-2">
                      {annotations.length} measurement{annotations.length !== 1 ? 's' : ''}
                      {freehandStrokes.length > 0 && `, ${freehandStrokes.length} sketch${freehandStrokes.length !== 1 ? 'es' : ''}`}
                       — Click to {canEdit ? 'edit' : 'view'}
                    </p>
                  )}
                  {annotations.length === 0 && freehandStrokes.length === 0 && (
                    <p className="text-xs text-center text-muted-foreground py-2">
                      Click to {canEdit ? 'annotate' : 'enlarge'}
                    </p>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                  <ImageIcon className="size-10 mb-2 opacity-40" />
                  <p className="text-sm">No floor plan uploaded</p>
                  {canEdit && (
                    <Button
                      variant="link"
                      size="sm"
                      className="mt-1 gap-1"
                      onClick={() => openAnnotator('blank_canvas')}
                    >
                      <Pencil className="size-3" />
                      Sketch from scratch
                    </Button>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Site Engineer Notes */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Site Engineer Notes</CardTitle>
            </CardHeader>
            <CardContent>
              {canEdit ? (
                <Textarea
                  placeholder="Add notes about the site visit..."
                  value={engineerNote}
                  onChange={(e) => setEngineerNote(e.target.value)}
                  rows={4}
                />
              ) : (
                <p className="text-sm text-muted-foreground">
                  {quotation.siteVisitEngineerNote || 'No notes provided.'}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Site Images */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <Camera className="size-5 text-teal-400" />
                  Site Images
                  {siteImageIds.length > 0 && (
                    <Badge variant="secondary" className="text-xs">
                      {siteImageIds.length}
                    </Badge>
                  )}
                </CardTitle>
                {canEdit && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingImages}
                    className="gap-1.5"
                  >
                    {uploadingImages ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Plus className="size-3.5" />
                    )}
                    Add Photos
                  </Button>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={handleImageUpload}
                />
              </div>
            </CardHeader>
            <CardContent>
              {siteImageIds.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {siteImageIds.map((id) => (
                    <div
                      key={id}
                      className="group relative aspect-[4/3] rounded-lg overflow-hidden border bg-secondary/30"
                    >
                      {siteImageUrls[id] ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={siteImageUrls[id]}
                          alt="Site photo"
                          className="w-full h-full object-cover cursor-pointer hover:opacity-90 transition-opacity"
                          onClick={() => setLightboxImage(siteImageUrls[id])}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Loader2 className="size-5 animate-spin text-muted-foreground" />
                        </div>
                      )}
                      {canEdit && (
                        <button
                          onClick={() => handleDeleteImage(id)}
                          className="absolute top-1.5 right-1.5 size-7 rounded-full bg-black/60 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center hover:bg-destructive"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                  <Camera className="size-10 mb-2 opacity-40" />
                  <p className="text-sm">No site photos yet</p>
                  {canEdit && (
                    <Button
                      variant="link"
                      size="sm"
                      className="mt-1"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Upload photos
                    </Button>
                  )}
                </div>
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
                  {!isSiteEngineer && (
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
                    <span>{annotations.length + freehandStrokes.length}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Site Photos</span>
                    <span>{siteImageIds.length}</span>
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

      {/* Image Lightbox */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setLightboxImage(null)}
        >
          <Button
            size="icon"
            variant="ghost"
            className="absolute top-4 right-4 text-white hover:bg-white/20"
            onClick={() => setLightboxImage(null)}
          >
            <X className="size-5" />
          </Button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightboxImage}
            alt="Site photo"
            className="max-w-full max-h-[90vh] object-contain rounded-lg"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      {/* Canvas Mode Choice Dialog */}
      <AlertDialog open={showModeChoice} onOpenChange={setShowModeChoice}>
        <AlertDialogContent className="max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Choose Drawing Mode</AlertDialogTitle>
            <AlertDialogDescription>
              How do you want to work with the floor plan?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex flex-col gap-2 py-2">
            <Button
              variant="outline"
              className="justify-start gap-3 h-auto py-3"
              onClick={() => openAnnotator('image_annotation')}
            >
              <PenLine className="size-5 shrink-0 text-teal-400" />
              <div className="text-left">
                <div className="font-medium text-sm">Annotate Image</div>
                <div className="text-xs text-muted-foreground">Draw measurements over the floor plan</div>
              </div>
            </Button>
            <Button
              variant="outline"
              className="justify-start gap-3 h-auto py-3"
              onClick={() => openAnnotator('blank_canvas')}
            >
              <Pencil className="size-5 shrink-0 text-teal-400" />
              <div className="text-left">
                <div className="font-medium text-sm">Blank Canvas</div>
                <div className="text-xs text-muted-foreground">Sketch from scratch without the image</div>
              </div>
            </Button>
            <Button
              variant="outline"
              className="justify-start gap-3 h-auto py-3"
              onClick={() => openAnnotator('image_and_canvas')}
            >
              <Layers className="size-5 shrink-0 text-teal-400" />
              <div className="text-left">
                <div className="font-medium text-sm">Image + Canvas</div>
                <div className="text-xs text-muted-foreground">Position the image on a canvas, draw around it</div>
              </div>
            </Button>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Floor Plan Annotator */}
      {annotatorOpen && (
        <FloorPlanAnnotator
          open={annotatorOpen}
          onClose={() => setAnnotatorOpen(false)}
          imageUrl={quotation.floorPlanUrl}
          canvasMode={canvasMode}
          annotations={annotations}
          freehandStrokes={freehandStrokes}
          imageTransform={imageTransform}
          readOnly={!canEdit}
          onSave={(updatedAnnotations, updatedStrokes, updatedMode, updatedTransform) => {
            setAnnotations(updatedAnnotations);
            setFreehandStrokes(updatedStrokes);
            setCanvasMode(updatedMode);
            setImageTransform(updatedTransform);
            saveCanvasData(quotation.id, updatedAnnotations, updatedStrokes, updatedMode, updatedTransform);
            const total = updatedAnnotations.length + updatedStrokes.length;
            toast.success(`${total} item${total !== 1 ? 's' : ''} saved`);
          }}
        />
      )}
    </div>
  );
}
