"use client";

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2 } from 'lucide-react';
import { useFirestore } from '@/firebase';
import { collection, addDoc, doc, updateDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import type { MenuItem } from '@/lib/types';

interface MenuItemDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vendorId: string;
  branchId: string;
  editItem?: (MenuItem & { id: string }) | null;
}

const CATEGORIES = ['Pan', 'Pasteles', 'Bebidas', 'Snacks', 'Comida', 'Postres', 'Otros'];

export function MenuItemDialog({ open, onOpenChange, vendorId, branchId, editItem }: MenuItemDialogProps) {
  const firestore = useFirestore();
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState<'active' | 'out_of_stock'>('active');

  useEffect(() => {
    if (editItem) {
      setName(editItem.name);
      setDescription(editItem.description || '');
      setPrice(editItem.price.toString());
      setCategory(editItem.category);
      setStatus(editItem.status);
    } else {
      setName('');
      setDescription('');
      setPrice('');
      setCategory('');
      setStatus('active');
    }
  }, [editItem, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firestore || !vendorId || !branchId) return;

    const priceNum = parseFloat(price);
    if (isNaN(priceNum) || priceNum <= 0) {
      toast({ variant: "destructive", title: "Error", description: "Ingresa un precio válido." });
      return;
    }
    if (!name.trim() || !category) {
      toast({ variant: "destructive", title: "Error", description: "Nombre y categoría son obligatorios." });
      return;
    }

    setIsSaving(true);
    try {
      const menuItemsRef = collection(firestore, 'vendors', vendorId, 'branches', branchId, 'menuItems');

      if (editItem) {
        const itemRef = doc(firestore, 'vendors', vendorId, 'branches', branchId, 'menuItems', editItem.id);
        await updateDoc(itemRef, {
          name: name.trim(),
          description: description.trim(),
          price: priceNum,
          category,
          status,
          updatedAt: Date.now(),
        });
        toast({ title: "Producto actualizado", description: `${name} ha sido actualizado.` });
      } else {
        await addDoc(menuItemsRef, {
          vendorId,
          branchId,
          name: name.trim(),
          description: description.trim(),
          price: priceNum,
          category,
          status,
          sortOrder: 0,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });
        toast({ title: "Producto creado", description: `${name} ha sido agregado al menú.` });
      }

      onOpenChange(false);
    } catch (error: any) {
      toast({ variant: "destructive", title: "Error al guardar", description: error.message });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-black">
            {editItem ? 'Editar Producto' : 'Nuevo Producto'}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="item-name" className="font-bold">Nombre</Label>
            <Input
              id="item-name"
              placeholder="Ej: Pan Francés"
              className="h-11 rounded-xl"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="item-desc" className="font-bold">Descripción</Label>
            <Textarea
              id="item-desc"
              placeholder="Descripción breve del producto..."
              className="rounded-xl resize-none"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="item-price" className="font-bold">Precio (Q)</Label>
              <Input
                id="item-price"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="0.00"
                className="h-11 rounded-xl"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label className="font-bold">Categoría</Label>
              <Select value={category} onValueChange={setCategory} required>
                <SelectTrigger className="h-11 rounded-xl">
                  <SelectValue placeholder="Seleccionar" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map(cat => (
                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label className="font-bold">Estado</Label>
            <Select value={status} onValueChange={(v) => setStatus(v as 'active' | 'out_of_stock')}>
              <SelectTrigger className="h-11 rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Activo</SelectItem>
                <SelectItem value="out_of_stock">Agotado</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button type="submit" className="w-full h-12 rounded-xl font-bold" disabled={isSaving}>
              {isSaving ? <Loader2 className="animate-spin h-5 w-5" /> : (editItem ? 'Guardar Cambios' : 'Crear Producto')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
