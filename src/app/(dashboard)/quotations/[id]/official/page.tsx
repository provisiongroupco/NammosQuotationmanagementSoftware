'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { getQuotationById, createQuotation, formatCurrency } from '@/lib/store/quotation-store';
import { getMaterials } from '@/lib/store/material-store';
import { Quotation, QuotationItem, Material } from '@/types';
import { v4 as uuidv4 } from 'uuid';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ArrowLeft, ShieldCheck, Upload, X, ImageIcon } from 'lucide-react';

export default function OfficialQuotationPage() {
  const params = useParams();
  const router = useRouter();
  const [parentQuotation, setParentQuotation] = useState<Quotation | null>(null);
  const [items, setItems] = useState<QuotationItem[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [floorPlanUrl, setFloorPlanUrl] = useState<string | null>(null);
  const [floorPlanName, setFloorPlanName] = useState<string | null>(null);

  useEffect(() => {
    setMaterials(getMaterials());
    const q = getQuotationById(params.id as string);
    if (q && q.type === 'initial' && (q.status === 'client_approved' || q.status === 'site_visit_complete')) {
      setParentQuotation(q);
      setItems(
        q.items.map((item) => ({
          ...item,
          id: uuidv4(),
          materialId: undefined,
          materialName: undefined,
        }))
      );
      if (q.floorPlanUrl) {
        setFloorPlanUrl(q.floorPlanUrl);
        setFloorPlanName('Floor plan (from initial quotation)');
      }
    }
  }, [params.id]);

  if (!parentQuotation) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <p className="text-muted-foreground">
          Parent quotation not found or not eligible for official conversion.
        </p>
        <Link href="/quotations">
          <Button variant="link" className="mt-2">Back to Quotations</Button>
        </Link>
      </div>
    );
  }

  const updateMaterial = (itemId: string, materialId: string) => {
    const mat = materials.find((m) => m.id === materialId);
    setItems(
      items.map((item) =>
        item.id === itemId
          ? { ...item, materialId, materialName: mat?.name }
          : item
      )
    );
  };

  const handleFloorPlanUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size must be under 5MB');
      return;
    }
    if (!file.type.startsWith('image/') && file.type !== 'application/pdf') {
      toast.error('Please upload an image or PDF file');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setFloorPlanUrl(reader.result as string);
      setFloorPlanName(file.name);
    };
    reader.readAsDataURL(file);
  };

  const allMaterialsSelected = items.every((item) => item.materialId);
  const total = items.reduce((sum, item) => sum + item.quantity * (item.unitPrice || 0), 0);

  // Group materials by type
  const materialTypes = [...new Set(materials.map((m) => m.type))];

  const handleSubmit = () => {
    if (!allMaterialsSelected) {
      toast.error('Please select materials for all products');
      return;
    }

    const quotation = createQuotation(
      'official',
      parentQuotation.clientName,
      parentQuotation.clientEmail,
      items,
      `Official quotation based on ${parentQuotation.referenceNumber}`,
      parentQuotation.id,
      floorPlanUrl || undefined,
      parentQuotation.siteVisitMeasurements,
      parentQuotation.siteVisitTechnicianNote,
      parentQuotation.siteVisitClaimedAt,
      parentQuotation.siteVisitCompletedAt,
      parentQuotation.floorPlanAnnotations
    );
    toast.success(`Created ${quotation.referenceNumber}`);
    router.push(`/quotations/${quotation.id}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href={`/quotations/${parentQuotation.id}`}>
          <Button variant="ghost" size="icon">
            <ArrowLeft className="size-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold">Create Official Quotation</h1>
          <p className="text-sm text-muted-foreground">
            Based on {parentQuotation.referenceNumber} — {parentQuotation.clientName}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Material Selection - 2 columns */}
        <div className="lg:col-span-2 space-y-4">
          {/* Technician Notes (if parent had site visit) */}
          {parentQuotation.siteVisitTechnicianNote && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  Technician Notes
                  <Badge variant="secondary" className="text-xs ml-auto">From Site Visit</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm">{parentQuotation.siteVisitTechnicianNote}</p>
              </CardContent>
            </Card>
          )}

          {/* Floor Plan Upload */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <ImageIcon className="size-5 text-teal-400" />
                Floor Plan Upload
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!floorPlanUrl ? (
                <div
                  className="flex flex-col items-center justify-center gap-3 border-2 border-dashed border-muted-foreground/30 rounded-lg p-8 cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-colors"
                  onClick={() => document.getElementById('official-floor-plan-input')?.click()}
                >
                  <Upload className="size-8 text-muted-foreground" />
                  <div className="text-center">
                    <p className="text-sm font-medium">Click to upload floor plan</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Image or PDF, max 5MB
                    </p>
                  </div>
                  <input
                    id="official-floor-plan-input"
                    type="file"
                    accept="image/*,.pdf"
                    onChange={handleFloorPlanUpload}
                    className="hidden"
                  />
                </div>
              ) : (
                <div className="relative rounded-lg border overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={floorPlanUrl}
                    alt="Floor plan"
                    className="w-full max-h-48 object-contain bg-secondary/30"
                  />
                  <div className="flex items-center justify-between p-3 border-t bg-secondary/20">
                    <p className="text-xs text-muted-foreground truncate">{floorPlanName}</p>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => { setFloorPlanUrl(null); setFloorPlanName(null); }}
                    >
                      <X className="size-4" />
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <ShieldCheck className="size-5 text-primary" />
                Material Selection
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Assign a material to each product. All materials must be selected before submitting.
              </p>
              {items.map((item, idx) => (
                <div key={item.id} className="rounded-lg border bg-secondary/30 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">{item.productName}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.category} — Qty: {item.quantity} — {item.unitPrice !== null ? formatCurrency(item.unitPrice) : 'N/A'}/unit
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-primary">
                        {item.unitPrice !== null ? formatCurrency(item.quantity * item.unitPrice) : '—'}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Material *</Label>
                    <Select value={item.materialId || ''} onValueChange={(v) => updateMaterial(item.id, v)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a material..." />
                      </SelectTrigger>
                      <SelectContent>
                        {materialTypes.map((type) => (
                          <div key={type}>
                            <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground">
                              {type}
                            </div>
                            {materials
                              .filter((m) => m.type === type)
                              .map((m) => (
                                <SelectItem key={m.id} value={m.id}>
                                  <span className="flex items-center gap-2">
                                    {m.name}
                                    <span className="text-muted-foreground">
                                      ({formatCurrency(m.pricePerUnit)}/{m.unit})
                                    </span>
                                  </span>
                                </SelectItem>
                              ))}
                          </div>
                        ))}
                      </SelectContent>
                    </Select>
                    {item.materialName && (
                      <p className="text-xs text-primary">Selected: {item.materialName}</p>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Summary Sidebar */}
        <div className="lg:col-span-1">
          <div className="sticky top-20">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Type</span>
                    <Badge variant="default">Official Quotation</Badge>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Based on</span>
                    <span className="font-mono text-xs">{parentQuotation.referenceNumber}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Client</span>
                    <span className="text-right truncate max-w-[150px]">
                      {parentQuotation.clientName}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Products</span>
                    <span>{items.length}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Materials Set</span>
                    <span>
                      {items.filter((i) => i.materialId).length} / {items.length}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Floor Plan</span>
                    <span className={floorPlanUrl ? 'text-teal-400' : 'text-muted-foreground'}>
                      {floorPlanUrl ? 'Uploaded' : 'None'}
                    </span>
                  </div>
                </div>
                <Separator />
                <div className="flex justify-between text-sm font-bold">
                  <span>Total</span>
                  <span className="text-primary text-lg">{formatCurrency(total)}</span>
                </div>
                <Separator />
                <Button
                  className="w-full"
                  onClick={handleSubmit}
                  disabled={!allMaterialsSelected}
                >
                  Create Official Quotation
                </Button>
                <p className="text-xs text-center text-muted-foreground">
                  Status will be set to &quot;Material Selection&quot; and the Manager will be notified for BOM review.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
