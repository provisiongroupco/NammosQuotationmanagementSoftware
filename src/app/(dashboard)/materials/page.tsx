'use client';

import { useState, useEffect, useMemo } from 'react';
import { Plus, Search, X, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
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
import { getMaterials, deleteMaterial } from '@/lib/store/material-store';
import AddMaterialDialog from '@/components/add-material-dialog';
import type { Material, MaterialType } from '@/types';

const MATERIAL_TYPES: { value: MaterialType | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'Fabric', label: 'Fabrics' },
  { value: 'Leather', label: 'Leather' },
  { value: 'Wood', label: 'Woods' },
  { value: 'Metal', label: 'Metal' },
  { value: 'Glass', label: 'Glass' },
  { value: 'Stone', label: 'Stone' },
];

const typeColors: Record<MaterialType, string> = {
  Fabric: '#8B7355',
  Leather: '#654321',
  Wood: '#DEB887',
  Metal: '#C0C0C0',
  Glass: '#E8E8E8',
  Stone: '#808080',
};

const typeBadgeColors: Record<MaterialType, string> = {
  Fabric: 'bg-amber-800/30 text-amber-400',
  Leather: 'bg-orange-900/30 text-orange-400',
  Wood: 'bg-yellow-800/30 text-yellow-500',
  Metal: 'bg-slate-600/30 text-slate-300',
  Glass: 'bg-cyan-800/30 text-cyan-300',
  Stone: 'bg-gray-600/30 text-gray-300',
};

const availabilityColors = {
  in_stock: 'bg-success/20 text-green-400',
  limited: 'bg-warning/20 text-warning',
  out_of_stock: 'bg-destructive/20 text-red-400',
};

const availabilityLabels = {
  in_stock: 'In Stock',
  limited: 'Limited',
  out_of_stock: 'Out of Stock',
};

export default function MaterialsPage() {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [search, setSearch] = useState('');
  const [selectedType, setSelectedType] = useState<MaterialType | 'all'>('all');
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const refresh = () => setMaterials(getMaterials());

  useEffect(() => {
    refresh();
  }, []);

  const filtered = useMemo(() => {
    return materials.filter((m) => {
      const matchesSearch =
        search === '' ||
        m.name.toLowerCase().includes(search.toLowerCase()) ||
        m.code.toLowerCase().includes(search.toLowerCase());
      const matchesType = selectedType === 'all' || m.type === selectedType;
      return matchesSearch && matchesType;
    });
  }, [materials, search, selectedType]);

  const getCountByType = (type: MaterialType | 'all') => {
    if (type === 'all') return materials.length;
    return materials.filter((m) => m.type === type).length;
  };

  const handleDelete = () => {
    if (deleteId) {
      deleteMaterial(deleteId);
      setDeleteId(null);
      refresh();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Materials</h1>
          <p className="text-muted-foreground mt-1">Fabrics, woods, leathers, and finishes</p>
        </div>
        <Button className="gap-2" onClick={() => setShowAddDialog(true)}>
          <Plus className="size-4" />
          Add Material
        </Button>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            placeholder="Search materials by name or code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
      </div>

      {/* Type filter pills */}
      <div className="flex flex-wrap gap-2">
        {MATERIAL_TYPES.map((type) => (
          <button
            key={type.value}
            onClick={() => setSelectedType(type.value)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              selectedType === type.value
                ? 'bg-primary text-primary-foreground'
                : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'
            }`}
          >
            {type.label} ({getCountByType(type.value)})
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground">
            {search ? `No materials found matching "${search}"` : 'No materials found'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
          {filtered.map((material) => (
            <Card
              key={material.id}
              className="overflow-hidden hover:border-primary transition-colors cursor-pointer group"
            >
              <div className="aspect-square bg-gradient-to-br from-secondary/80 to-secondary/30 flex items-center justify-center relative">
                <div
                  className="w-16 h-16 rounded-full"
                  style={{ backgroundColor: typeColors[material.type] }}
                />
                <Badge
                  className={`absolute top-2 right-2 text-xs capitalize ${typeBadgeColors[material.type]}`}
                >
                  {material.type}
                </Badge>
                {/* Delete button on hover */}
                <Button
                  variant="destructive"
                  size="icon-sm"
                  className="absolute top-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => setDeleteId(material.id)}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
              <CardContent className="p-3">
                <h3 className="font-medium text-sm truncate">{material.name}</h3>
                <p className="text-xs text-muted-foreground">{material.code}</p>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-sm font-medium text-primary">
                    AED {material.pricePerUnit}/{material.unit}
                  </span>
                  <Badge className={`text-xs ${availabilityColors[material.availability]}`}>
                    {availabilityLabels[material.availability]}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <AddMaterialDialog
        open={showAddDialog}
        onOpenChange={setShowAddDialog}
        onMaterialAdded={() => refresh()}
      />

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Material</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this material? This action cannot be undone.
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
