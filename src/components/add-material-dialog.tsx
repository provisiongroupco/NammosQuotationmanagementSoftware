'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { addMaterial } from '@/lib/store/material-store';
import type { Material, MaterialType, MaterialAvailability } from '@/types';

const MATERIAL_TYPES: { value: MaterialType; label: string }[] = [
  { value: 'Fabric', label: 'Fabric' },
  { value: 'Leather', label: 'Leather' },
  { value: 'Wood', label: 'Wood' },
  { value: 'Metal', label: 'Metal' },
  { value: 'Glass', label: 'Glass' },
  { value: 'Stone', label: 'Stone' },
];

const AVAILABILITY_OPTIONS: { value: MaterialAvailability; label: string }[] = [
  { value: 'in_stock', label: 'In Stock' },
  { value: 'limited', label: 'Limited' },
  { value: 'out_of_stock', label: 'Out of Stock' },
];

interface AddMaterialDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onMaterialAdded: (material: Material) => void;
}

export default function AddMaterialDialog({
  open,
  onOpenChange,
  onMaterialAdded,
}: AddMaterialDialogProps) {
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    type: '' as MaterialType | '',
    color: '',
    pricePerUnit: '',
    unit: 'sqm',
    supplier: '',
    availability: 'in_stock' as MaterialAvailability,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.code || !formData.type) return;

    const material = addMaterial({
      name: formData.name,
      code: formData.code,
      type: formData.type as MaterialType,
      color: formData.color,
      pricePerUnit: formData.pricePerUnit ? parseFloat(formData.pricePerUnit) : 0,
      unit: formData.unit,
      supplier: formData.supplier || undefined,
      availability: formData.availability,
    });

    onMaterialAdded(material);
    resetForm();
    onOpenChange(false);
  };

  const resetForm = () => {
    setFormData({
      name: '', code: '', type: '', color: '', pricePerUnit: '', unit: 'sqm', supplier: '', availability: 'in_stock',
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add New Material</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="mat-name">Material Name *</Label>
              <Input
                id="mat-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Italian Leather"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="mat-code">Supplier Code *</Label>
              <Input
                id="mat-code"
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                placeholder="e.g., LTH-001"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="mat-type">Type *</Label>
              <Select
                value={formData.type}
                onValueChange={(value) => setFormData({ ...formData, type: value as MaterialType })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {MATERIAL_TYPES.map((type) => (
                    <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="mat-color">Color</Label>
              <Input
                id="mat-color"
                value={formData.color}
                onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                placeholder="e.g., Black"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="mat-price">Price per Unit (AED)</Label>
              <Input
                id="mat-price"
                type="number"
                min="0"
                step="0.01"
                value={formData.pricePerUnit}
                onChange={(e) => setFormData({ ...formData, pricePerUnit: e.target.value })}
                placeholder="0.00"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="mat-supplier">Supplier</Label>
              <Input
                id="mat-supplier"
                value={formData.supplier}
                onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                placeholder="e.g., Poltrona Frau"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="mat-avail">Availability</Label>
              <Select
                value={formData.availability}
                onValueChange={(value) => setFormData({ ...formData, availability: value as MaterialAvailability })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select availability" />
                </SelectTrigger>
                <SelectContent>
                  {AVAILABILITY_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!formData.name || !formData.code || !formData.type}>
              Add Material
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
