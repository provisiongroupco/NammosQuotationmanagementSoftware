'use client';

import { useState, useMemo } from 'react';
import { Search, Package, Check, X, ShoppingCart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { formatCurrency } from '@/lib/store/quotation-store';
import type { Product } from '@/types';

interface ProductCatalogModalProps {
  open: boolean;
  onClose: () => void;
  products: Product[];
  selectedIds: Set<string>;
  onToggleProduct: (product: Product) => void;
}

export default function ProductCatalogModal({
  open,
  onClose,
  products,
  selectedIds,
  onToggleProduct,
}: ProductCatalogModalProps) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const categories = useMemo(() => {
    const cats = [...new Set(products.map((p) => p.category))].sort();
    return ['all', ...cats];
  }, [products]);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch =
        search === '' ||
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.category.toLowerCase().includes(search.toLowerCase()) ||
        p.description.toLowerCase().includes(search.toLowerCase());
      const matchesCat = selectedCategory === 'all' || p.category === selectedCategory;
      return matchesSearch && matchesCat;
    });
  }, [products, search, selectedCategory]);

  const selectedCount = selectedIds.size;

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background">
      {/* Header */}
      <div className="border-b bg-background/95 backdrop-blur-sm shrink-0">
        <div className="flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-4">
            <h2 className="text-xl font-semibold">Product Catalog</h2>
            <Badge variant="secondary" className="text-sm">
              {products.length} products
            </Badge>
          </div>
          <div className="flex items-center gap-3">
            {selectedCount > 0 && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-primary/10 border border-primary/20">
                <ShoppingCart className="size-4 text-primary" />
                <span className="text-sm font-medium text-primary">
                  {selectedCount} selected
                </span>
              </div>
            )}
            <Button onClick={onClose} className="gap-2">
              Done
            </Button>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="size-5" />
            </Button>
          </div>
        </div>

        {/* Search + Filters */}
        <div className="px-6 pb-4 space-y-3">
          <div className="relative max-w-lg">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, category, or description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
              autoFocus
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => {
              const count = cat === 'all'
                ? products.length
                : products.filter((p) => p.category === cat).length;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    selectedCategory === cat
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
                  }`}
                >
                  {cat === 'all' ? 'All' : cat} ({count})
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Product Grid */}
      <ScrollArea className="flex-1">
        <div className="p-6">
          {filtered.length === 0 ? (
            <div className="text-center py-20">
              <Package className="size-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium">No products found</h3>
              <p className="text-muted-foreground mt-1">Try a different search term or category</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
              {filtered.map((product) => {
                const isSelected = selectedIds.has(product.id);
                return (
                  <button
                    key={product.id}
                    onClick={() => onToggleProduct(product)}
                    className={`group relative rounded-xl border text-left transition-all overflow-hidden ${
                      isSelected
                        ? 'border-primary ring-2 ring-primary/20 bg-primary/5'
                        : 'border-border hover:border-primary/50 hover:shadow-lg bg-card'
                    }`}
                  >
                    {/* Image */}
                    <div className="aspect-square bg-secondary/50 relative overflow-hidden">
                      {product.imageUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <Package className="size-12 text-muted-foreground" />
                        </div>
                      )}
                      {/* Selected overlay */}
                      {isSelected && (
                        <>
                          <div className="absolute inset-0 bg-primary/10" />
                          <div className="absolute top-2 right-2 size-7 rounded-full bg-primary flex items-center justify-center shadow-lg">
                            <Check className="size-4 text-primary-foreground" />
                          </div>
                        </>
                      )}
                      {/* Category badge */}
                      <div className="absolute bottom-2 left-2">
                        <Badge variant="secondary" className="text-[10px] bg-background/80 backdrop-blur-sm">
                          {product.category}
                        </Badge>
                      </div>
                    </div>

                    {/* Info */}
                    <div className="p-3 space-y-1">
                      <p className="font-medium text-sm truncate">{product.name}</p>
                      <p className="text-xs text-muted-foreground line-clamp-1">{product.description}</p>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-sm font-semibold text-primary">
                          {formatCurrency(product.basePrice)}
                        </span>
                        {product.dimensions && (
                          <span className="text-[10px] text-muted-foreground">
                            {product.dimensions} cm
                          </span>
                        )}
                      </div>
                      {product.cbm !== undefined && product.cbm > 0 && (
                        <p className="text-[10px] text-muted-foreground">{product.cbm} CBM</p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Bottom bar */}
      {selectedCount > 0 && (
        <div className="border-t bg-background/95 backdrop-blur-sm shrink-0 px-6 py-3">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">{selectedCount}</span> product{selectedCount !== 1 ? 's' : ''} selected
            </p>
            <Button onClick={onClose} className="gap-2">
              <ShoppingCart className="size-4" />
              Continue with Selection
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
