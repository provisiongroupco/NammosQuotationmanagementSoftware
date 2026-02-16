import { Material, MaterialType, MaterialAvailability } from '@/types';
import { defaultMaterials } from '@/data/materials';
import { v4 as uuidv4 } from 'uuid';

const STORAGE_KEY = 'nammos_materials';

export function getMaterials(): Material[] {
  if (typeof window === 'undefined') return [];
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultMaterials));
    return defaultMaterials;
  }
  return JSON.parse(stored);
}

function saveMaterials(materials: Material[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(materials));
}

export function addMaterial(data: {
  name: string;
  code: string;
  type: MaterialType;
  color: string;
  pricePerUnit: number;
  unit: string;
  supplier?: string;
  availability: MaterialAvailability;
  swatchImageUrl?: string;
}): Material {
  const now = new Date().toISOString();
  const material: Material = {
    id: uuidv4(),
    ...data,
    createdAt: now,
    updatedAt: now,
  };
  const materials = getMaterials();
  materials.unshift(material);
  saveMaterials(materials);
  return material;
}

export function deleteMaterial(id: string) {
  const materials = getMaterials().filter((m) => m.id !== id);
  saveMaterials(materials);
}
