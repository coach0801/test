"use client";

import { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Navbar } from '@/components/navbar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Plus,
  Search,
  MoreVertical,
  Edit2,
  Trash2,
  ArrowLeft,
  Loader2
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { useFirestore, useUser, useCollection, useMemoFirebase } from '@/firebase';
import { collection, doc, deleteDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { MenuItemDialog } from '@/components/menu-item-dialog';
import type { MenuItem } from '@/lib/types';

function MenuContent() {
  const searchParams = useSearchParams();
  const branchId = searchParams.get('branch') || '';
  const vendorId = searchParams.get('vendor') || '';
  const firestore = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();

  const [searchTerm, setSearchTerm] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editItem, setEditItem] = useState<(MenuItem & { id: string }) | null>(null);

  const menuQuery = useMemoFirebase(() => {
    if (!firestore || !vendorId || !branchId) return null;
    return collection(firestore, 'vendors', vendorId, 'branches', branchId, 'menuItems');
  }, [firestore, vendorId, branchId]);

  const { data: menuItems, isLoading } = useCollection<MenuItem>(menuQuery);

  const filteredMenu = (menuItems || []).filter(item =>
    item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDelete = async (itemId: string, itemName: string) => {
    if (!firestore || !vendorId || !branchId) return;
    try {
      const itemRef = doc(firestore, 'vendors', vendorId, 'branches', branchId, 'menuItems', itemId);
      await deleteDoc(itemRef);
      toast({ title: "Eliminado", description: `${itemName} fue eliminado del menú.` });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Error", description: error.message });
    }
  };

  const handleEdit = (item: MenuItem & { id: string }) => {
    setEditItem(item);
    setDialogOpen(true);
  };

  const handleNewItem = () => {
    setEditItem(null);
    setDialogOpen(true);
  };

  if (!vendorId || !branchId) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <main className="container mx-auto px-4 py-16 text-center">
          <p className="text-slate-500 font-medium">No se encontró la sucursal. Regresa al panel de control.</p>
          <Button asChild className="mt-4 rounded-xl">
            <Link href="/dashboard">Volver al Panel</Link>
          </Button>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="container mx-auto px-4 py-8">
        <div className="flex items-center gap-4 mb-6">
          <Button variant="ghost" size="icon" asChild className="rounded-full">
            <Link href="/dashboard"><ArrowLeft className="h-5 w-5" /></Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold font-headline">Gestionar Menú</h1>
            <Badge variant="secondary" className="mt-1">Sucursal: {branchId.substring(0, 8)}...</Badge>
          </div>
        </div>

        <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-6 border-b flex flex-col sm:flex-row gap-4 justify-between items-center">
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar producto..."
                className="pl-10 h-12 rounded-xl"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <Button className="bg-primary hover:bg-primary/90 rounded-xl h-12 px-6" onClick={handleNewItem}>
              <Plus className="mr-2 h-5 w-5" />
              Nuevo Producto
            </Button>
          </div>

          {isLoading ? (
            <div className="flex justify-center p-12">
              <Loader2 className="animate-spin h-8 w-8 text-primary" />
            </div>
          ) : filteredMenu.length === 0 ? (
            <div className="text-center py-16 px-4">
              <p className="text-slate-400 font-bold text-lg mb-2">Sin productos aún</p>
              <p className="text-slate-400 text-sm mb-6">Agrega tu primer producto al menú.</p>
              <Button className="rounded-xl" onClick={handleNewItem}>
                <Plus className="mr-2 h-4 w-4" /> Agregar Producto
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider">
                    <th className="px-6 py-4 text-left">Producto</th>
                    <th className="px-6 py-4 text-left">Categoría</th>
                    <th className="px-6 py-4 text-left">Precio</th>
                    <th className="px-6 py-4 text-left">Estado</th>
                    <th className="px-6 py-4 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredMenu.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-black text-slate-900">{item.name}</div>
                        {item.description && (
                          <div className="text-xs text-slate-400 mt-0.5 line-clamp-1">{item.description}</div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant="outline" className="font-medium bg-white">{item.category}</Badge>
                      </td>
                      <td className="px-6 py-4 font-black text-primary">Q{item.price.toFixed(2)}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className={`h-2 w-2 rounded-full ${item.status === 'active' ? 'bg-green-500' : 'bg-red-500'}`} />
                          <span className="font-bold text-slate-600">
                            {item.status === 'active' ? 'Activo' : 'Agotado'}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="rounded-full">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="rounded-xl">
                            <DropdownMenuItem className="flex items-center gap-2 py-2" onClick={() => handleEdit(item)}>
                              <Edit2 className="h-4 w-4" /> Editar
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="flex items-center gap-2 py-2 text-destructive"
                              onClick={() => handleDelete(item.id, item.name)}
                            >
                              <Trash2 className="h-4 w-4" /> Eliminar
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      <MenuItemDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        vendorId={vendorId}
        branchId={branchId}
        editItem={editItem}
      />
    </div>
  );
}

export default function MenuManagementPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin h-8 w-8" /></div>}>
      <MenuContent />
    </Suspense>
  );
}
