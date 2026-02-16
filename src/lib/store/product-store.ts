import { Product } from '@/types';
import { defaultProducts } from '@/data/products';
import { v4 as uuidv4 } from 'uuid';

const STORAGE_KEY = 'nammos_products';

export function getProducts(): Product[] {
  if (typeof window === 'undefined') return [];
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultProducts));
    return defaultProducts;
  }
  const products: Product[] = JSON.parse(stored);
  // Re-seed if existing seed products lack images (added in update)
  const seedIds = new Set(defaultProducts.map((p) => p.id));
  const needsReseed = products.some((p) => seedIds.has(p.id) && !p.imageUrl);
  if (needsReseed) {
    const merged = products.map((p) => {
      if (seedIds.has(p.id)) {
        const seed = defaultProducts.find((d) => d.id === p.id)!;
        return { ...p, imageUrl: p.imageUrl || seed.imageUrl };
      }
      return p;
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    return merged;
  }
  return products;
}

function saveProducts(products: Product[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
}

export function addProduct(data: {
  name: string;
  category: string;
  description: string;
  basePrice: number;
  dimensions?: string;
  cbm?: number;
  imageUrl?: string;
}): Product {
  const now = new Date().toISOString();
  const product: Product = {
    id: uuidv4(),
    ...data,
    createdAt: now,
    updatedAt: now,
  };
  const products = getProducts();
  products.unshift(product);
  saveProducts(products);
  return product;
}

export function deleteProduct(id: string) {
  const products = getProducts().filter((p) => p.id !== id);
  saveProducts(products);
}
