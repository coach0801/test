"use client";

import { useState, useEffect, useCallback } from 'react';
import { SERVICE_FEE_GTQ } from '@/lib/constants';
import type { CartItem } from '@/lib/types';

const CART_KEY = 'svh_cart';
const CART_META_KEY = 'svh_cart_meta';

interface CartMeta {
  vendorId: string;
  branchId: string;
}

interface UseCartReturn {
  items: CartItem[];
  addItem: (item: Omit<CartItem, 'quantity'>) => void;
  removeItem: (menuItemId: string) => void;
  updateQuantity: (menuItemId: string, quantity: number) => void;
  clearCart: () => void;
  subtotal: number;
  serviceFee: number;
  total: number;
  itemCount: number;
  vendorId: string | null;
  branchId: string | null;
}

function loadCart(): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const stored = localStorage.getItem(CART_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

function loadMeta(): CartMeta | null {
  if (typeof window === 'undefined') return null;
  try {
    const stored = localStorage.getItem(CART_META_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
}

export function useCart(vendorId?: string, branchId?: string): UseCartReturn {
  const [items, setItems] = useState<CartItem[]>([]);
  const [meta, setMeta] = useState<CartMeta | null>(null);

  useEffect(() => {
    const loadedItems = loadCart();
    const loadedMeta = loadMeta();

    // Clear cart if vendor/branch changed
    if (vendorId && branchId && loadedMeta &&
        (loadedMeta.vendorId !== vendorId || loadedMeta.branchId !== branchId)) {
      setItems([]);
      setMeta({ vendorId, branchId });
      localStorage.removeItem(CART_KEY);
      localStorage.setItem(CART_META_KEY, JSON.stringify({ vendorId, branchId }));
    } else {
      setItems(loadedItems);
      setMeta(loadedMeta);
    }
  }, [vendorId, branchId]);

  const saveItems = useCallback((newItems: CartItem[]) => {
    setItems(newItems);
    localStorage.setItem(CART_KEY, JSON.stringify(newItems));
  }, []);

  const saveMeta = useCallback((newMeta: CartMeta) => {
    setMeta(newMeta);
    localStorage.setItem(CART_META_KEY, JSON.stringify(newMeta));
  }, []);

  const addItem = useCallback((item: Omit<CartItem, 'quantity'>) => {
    if (vendorId && branchId) {
      saveMeta({ vendorId, branchId });
    }
    setItems(prev => {
      const existing = prev.find(i => i.menuItemId === item.menuItemId);
      const newItems = existing
        ? prev.map(i => i.menuItemId === item.menuItemId ? { ...i, quantity: i.quantity + 1 } : i)
        : [...prev, { ...item, quantity: 1 }];
      localStorage.setItem(CART_KEY, JSON.stringify(newItems));
      return newItems;
    });
  }, [vendorId, branchId, saveMeta]);

  const removeItem = useCallback((menuItemId: string) => {
    setItems(prev => {
      const existing = prev.find(i => i.menuItemId === menuItemId);
      if (!existing) return prev;
      const newItems = existing.quantity > 1
        ? prev.map(i => i.menuItemId === menuItemId ? { ...i, quantity: i.quantity - 1 } : i)
        : prev.filter(i => i.menuItemId !== menuItemId);
      localStorage.setItem(CART_KEY, JSON.stringify(newItems));
      return newItems;
    });
  }, []);

  const updateQuantity = useCallback((menuItemId: string, quantity: number) => {
    setItems(prev => {
      const newItems = quantity <= 0
        ? prev.filter(i => i.menuItemId !== menuItemId)
        : prev.map(i => i.menuItemId === menuItemId ? { ...i, quantity } : i);
      localStorage.setItem(CART_KEY, JSON.stringify(newItems));
      return newItems;
    });
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setMeta(null);
    localStorage.removeItem(CART_KEY);
    localStorage.removeItem(CART_META_KEY);
  }, []);

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const serviceFee = itemCount > 0 ? SERVICE_FEE_GTQ : 0;
  const total = subtotal + serviceFee;

  return {
    items,
    addItem,
    removeItem,
    updateQuantity,
    clearCart,
    subtotal,
    serviceFee,
    total,
    itemCount,
    vendorId: meta?.vendorId || null,
    branchId: meta?.branchId || null,
  };
}
