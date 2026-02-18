'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { getProducts } from '@/lib/store/product-store';
import { createQuotation, formatCurrency } from '@/lib/store/quotation-store';
import { Product } from '@/types';
import { QuotationItem } from '@/types';
import { v4 as uuidv4 } from 'uuid';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ArrowLeft, Package, Minus, Plus, Trash2, ShoppingCart, ImageIcon, Upload, X } from 'lucide-react';
import Link from 'next/link';
import ProductCatalogModal from '@/components/product-catalog-modal';

export default function NewQuotationPage() {
  const router = useRouter();
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<QuotationItem[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [floorPlanUrl, setFloorPlanUrl] = useState<string | null>(null);
  const [floorPlanName, setFloorPlanName] = useState<string | null>(null);

  useEffect(() => {
    setProducts(getProducts());
  }, []);

  const addedProductIds = useMemo(() => new Set(items.map((i) => i.productId)), [items]);

  const toggleProduct = (product: Product) => {
    if (addedProductIds.has(product.id)) {
      setItems(items.filter((i) => i.productId !== product.id));
    } else {
      setItems([
        ...items,
        {
          id: uuidv4(),
          productId: product.id,
          productName: product.name,
          category: product.category,
          quantity: 1,
          unitPrice: null,
        },
      ]);
    }
  };

  const updateQuantity = (id: string, quantity: number) => {
    setItems(items.map((item) => (item.id === id ? { ...item, quantity: Math.max(1, quantity) } : item)));
  };

  const updateUnitPrice = (id: string, value: string) => {
    const trimmed = value.trim();
    const parsed = trimmed === '' ? Number.NaN : parseFloat(trimmed);
    const nextPrice = Number.isFinite(parsed) && parsed > 0 ? parsed : null;
    setItems(items.map((item) => (item.id === id ? { ...item, unitPrice: nextPrice } : item)));
  };

  const removeItem = (id: string) => {
    setItems(items.filter((item) => item.id !== id));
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

  const handleSubmit = () => {
    if (!clientName.trim()) {
      toast.error('Please enter client name');
      return;
    }
    if (items.length === 0) {
      toast.error('Please add at least one product');
      return;
    }

    const quotation = createQuotation('initial', clientName.trim(), clientEmail.trim(), items, notes.trim() || undefined, undefined, floorPlanUrl || undefined);
    toast.success(`Created ${quotation.referenceNumber}`);
    router.push(`/quotations/${quotation.id}`);
  };

  return (
    <>
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/quotations">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="size-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold">Create Initial Quotation</h1>
            <p className="text-sm text-muted-foreground">
              Add client details, browse the catalog, and submit for pricing
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left side - 2 columns */}
          <div className="lg:col-span-2 space-y-6">
            {/* Client Info */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Client Information</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="clientName">Client Name *</Label>
                    <Input
                      id="clientName"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="e.g. Al Futtaim Group"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="clientEmail">Client Email</Label>
                    <Input
                      id="clientEmail"
                      type="email"
                      value={clientEmail}
                      onChange={(e) => setClientEmail(e.target.value)}
                      placeholder="e.g. procurement@client.ae"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Selected Products */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">Products</CardTitle>
                  <Button onClick={() => setCatalogOpen(true)} className="gap-2">
                    <ImageIcon className="size-4" />
                    Browse Catalog
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {items.length === 0 ? (
                  <button
                    onClick={() => setCatalogOpen(true)}
                    className="w-full flex flex-col items-center justify-center py-12 rounded-lg border-2 border-dashed border-border hover:border-primary/50 transition-colors cursor-pointer"
                  >
                    <ShoppingCart className="size-10 text-muted-foreground mb-3" />
                    <p className="font-medium text-sm">No products added yet</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Click to open the product catalog and start browsing
                    </p>
                  </button>
                ) : (
                  <div className="space-y-3">
                    {items.map((item) => {
                      const product = products.find((p) => p.id === item.productId);
                      return (
                        <div key={item.id} className="flex gap-4 rounded-lg border bg-secondary/30 p-3">
                          {/* Thumbnail */}
                          <div className="size-16 rounded-lg bg-secondary/50 shrink-0 overflow-hidden">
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
                          {/* Details */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="font-medium text-sm">{item.productName}</p>
                                <p className="text-xs text-muted-foreground">{item.category}</p>
                              </div>
                              {item.unitPrice !== null ? (
                                <Badge variant="outline" className="text-xs text-primary border-primary/30 shrink-0">
                                  Entered
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="text-xs text-warning border-warning/30 shrink-0">
                                  Pending
                                </Badge>
                              )}
                            </div>
                            {/* Quantity controls */}
                            <div className="flex items-center gap-2 mt-2 flex-wrap">
                              <span className="text-xs text-muted-foreground">Qty:</span>
                              <Button
                                variant="outline"
                                size="icon"
                                className="size-7"
                                onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                disabled={item.quantity <= 1}
                              >
                                <Minus className="size-3" />
                              </Button>
                              <Input
                                type="number"
                                min={1}
                                value={item.quantity}
                                onChange={(e) => updateQuantity(item.id, parseInt(e.target.value) || 1)}
                                className="w-14 h-7 text-center text-sm"
                              />
                              <Button
                                variant="outline"
                                size="icon"
                                className="size-7"
                                onClick={() => updateQuantity(item.id, item.quantity + 1)}
                              >
                                <Plus className="size-3" />
                              </Button>
                              <span className="text-xs text-muted-foreground ml-2">Unit Price:</span>
                              <Input
                                type="number"
                                min={0}
                                step="0.01"
                                value={item.unitPrice ?? ''}
                                onChange={(e) => updateUnitPrice(item.id, e.target.value)}
                                className="w-28 h-7 text-right text-sm"
                                placeholder="Optional"
                              />
                              <div className="flex-1" />
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                onClick={() => removeItem(item.id)}
                                className="text-muted-foreground hover:text-destructive"
                              >
                                <Trash2 className="size-4" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      );
                    })}

                    <Button
                      variant="outline"
                      className="w-full gap-2 border-dashed"
                      onClick={() => setCatalogOpen(true)}
                    >
                      <ImageIcon className="size-4" />
                      Add More Products
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Notes */}
            {items.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Notes</CardTitle>
                </CardHeader>
                <CardContent>
                  <Textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Additional notes for the manager..."
                    rows={3}
                  />
                </CardContent>
              </Card>
            )}

            {/* Floor Plan Upload */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <ImageIcon className="size-5 text-teal-400" />
                  Floor Plan
                  <span className="text-xs font-normal text-muted-foreground">(optional)</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {!floorPlanUrl ? (
                  <div
                    className="flex flex-col items-center justify-center gap-3 border-2 border-dashed border-muted-foreground/30 rounded-lg p-8 cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-colors"
                    onClick={() => document.getElementById('floor-plan-input')?.click()}
                  >
                    <Upload className="size-8 text-muted-foreground" />
                    <div className="text-center">
                      <p className="text-sm font-medium">Click to upload floor plan</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Image or PDF, max 5MB
                      </p>
                    </div>
                    <input
                      id="floor-plan-input"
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
                      <Badge variant="secondary">Initial Quotation</Badge>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Client</span>
                      <span className="text-right truncate max-w-[150px]">
                        {clientName || '—'}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Products</span>
                      <span>{items.length}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Total Qty</span>
                      <span>{items.reduce((sum, i) => sum + i.quantity, 0)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Priced Items</span>
                      <span>{items.filter((item) => item.unitPrice !== null).length}/{items.length}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Floor Plan</span>
                      <span className={floorPlanUrl ? 'text-teal-400' : 'text-muted-foreground'}>
                        {floorPlanUrl ? 'Uploaded' : 'None'}
                      </span>
                    </div>
                  </div>
                  <Separator />
                  <div className="flex justify-between text-sm font-medium">
                    <span>Pricing</span>
                    {items.some((item) => item.unitPrice !== null) ? (
                      <span className="text-primary">
                        {formatCurrency(
                          items.reduce((sum, item) => sum + item.quantity * (item.unitPrice ?? 0), 0)
                        )}
                      </span>
                    ) : (
                      <Badge variant="outline" className="text-warning border-warning/30">
                        Pending Manager Review
                      </Badge>
                    )}
                  </div>
                  <Separator />
                  <Button className="w-full" onClick={handleSubmit} disabled={!clientName.trim() || items.length === 0}>
                    Submit for Pricing
                  </Button>
                  <p className="text-xs text-center text-muted-foreground">
                    Status will be set to &quot;Pending Pricing&quot; and the Manager will be notified.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>

      {/* Full-screen catalog modal */}
      <ProductCatalogModal
        open={catalogOpen}
        onClose={() => setCatalogOpen(false)}
        products={products}
        selectedIds={addedProductIds}
        onToggleProduct={toggleProduct}
      />
    </>
  );
}
