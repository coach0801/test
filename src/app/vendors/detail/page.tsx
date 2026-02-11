"use client";

import { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Plus, Minus, ShoppingBag, MapPin, Star, Flame,
  ChevronLeft, Share2, Loader2
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';
import { useFirestore, useCollection, useDoc, useMemoFirebase } from '@/firebase';
import { collection, doc, query, where } from 'firebase/firestore';
import type { Vendor, Branch, MenuItem } from '@/lib/types';

function VendorDetailContent() {
  const searchParams = useSearchParams();
  const id = searchParams.get('id');
  const branchParam = searchParams.get('branch');
  const tableParam = searchParams.get('table');

  const { toast } = useToast();
  const firestore = useFirestore();
  const [cart, setCart] = useState<Record<string, number>>({});
  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(branchParam);

  const vendorRef = useMemoFirebase(() => {
    if (!firestore || !id) return null;
    return doc(firestore, 'vendors', id);
  }, [firestore, id]);
  const { data: vendor, isLoading: isVendorLoading } = useDoc<Vendor>(vendorRef);

  const branchesQuery = useMemoFirebase(() => {
    if (!firestore || !id) return null;
    return collection(firestore, 'vendors', id, 'branches');
  }, [firestore, id]);
  const { data: branches, isLoading: isBranchesLoading } = useCollection<Branch>(branchesQuery);

  const activeBranchId = selectedBranchId || (branches && branches.length > 0 ? branches[0].id : null);
  const currentBranch = branches?.find(b => b.id === activeBranchId);

  const menuQuery = useMemoFirebase(() => {
    if (!firestore || !id || !activeBranchId) return null;
    return query(
      collection(firestore, 'vendors', id, 'branches', activeBranchId, 'menuItems'),
      where('status', '==', 'active')
    );
  }, [firestore, id, activeBranchId]);
  const { data: menuItems, isLoading: isMenuLoading } = useCollection<MenuItem>(menuQuery);

  const addToCart = (itemId: string, name: string) => {
    setCart(prev => ({ ...prev, [itemId]: (prev[itemId] || 0) + 1 }));
    toast({ title: "Agregado", description: `${name} se añadió a tu orden.` });
  };

  const removeFromCart = (itemId: string) => {
    if (cart[itemId] > 0) {
      setCart(prev => ({ ...prev, [itemId]: prev[itemId] - 1 }));
    }
  };

  const cartTotal = (menuItems || []).reduce((acc, item) => acc + (item.price * (cart[item.id] || 0)), 0);
  const cartCount = Object.values(cart).reduce((a, b) => a + b, 0);

  const categories = (menuItems || []).reduce<Record<string, (MenuItem & { id: string })[]>>((acc, item) => {
    const cat = item.category || 'Otros';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(item);
    return acc;
  }, {});

  if (!id) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background text-center px-4">
        <h2 className="text-2xl font-black mb-4">Vendedor no encontrado</h2>
        <Button asChild className="rounded-xl"><Link href="/vendors">Ver Vendedores</Link></Button>
      </div>
    );
  }

  if (isVendorLoading || isBranchesLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!vendor) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background text-center px-4">
        <h2 className="text-2xl font-black mb-4">Vendedor no encontrado</h2>
        <p className="text-muted-foreground mb-6">Este negocio no existe o fue eliminado.</p>
        <Button asChild className="rounded-xl"><Link href="/vendors">Ver Vendedores</Link></Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-32">
      <div className="fixed top-0 left-0 right-0 z-50 flex justify-between items-center p-4">
        <Button variant="secondary" size="icon" className="rounded-full bg-white/80 backdrop-blur-sm shadow-sm" asChild>
          <Link href="/vendors"><ChevronLeft className="h-6 w-6" /></Link>
        </Button>
        <Button variant="secondary" size="icon" className="rounded-full bg-white/80 backdrop-blur-sm shadow-sm">
          <Share2 className="h-5 w-5" />
        </Button>
      </div>

      <div className="relative h-72 w-full">
        <Image
          src={vendor.logoUrl || "https://picsum.photos/seed/puesto/800/600"}
          alt={vendor.name}
          fill
          sizes="100vw"
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/20 to-transparent" />
      </div>

      <div className="container mx-auto px-4 -mt-16 relative z-10">
        <Card className="border-none shadow-xl rounded-3xl overflow-hidden">
          <CardContent className="p-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h1 className="text-3xl font-black font-headline text-foreground leading-none mb-2">{vendor.name}</h1>
                <div className="flex items-center gap-2 text-sm text-muted-foreground font-medium">
                  <MapPin className="h-4 w-4 text-primary" />
                  <span>{currentBranch?.address || 'Sin ubicación'}</span>
                </div>
              </div>
            </div>
            <div className="flex gap-4 py-2 overflow-x-auto no-scrollbar border-t mt-4">
              <Badge variant="secondary" className="whitespace-nowrap rounded-lg px-4 py-1.5 bg-primary/10 text-primary border-none">
                {currentBranch?.isOpen ? 'Abierto Ahora' : 'Cerrado'}
              </Badge>
              {tableParam && (
                <Badge variant="secondary" className="whitespace-nowrap rounded-lg px-4 py-1.5">Mesa {tableParam}</Badge>
              )}
              <Badge variant="secondary" className="whitespace-nowrap rounded-lg px-4 py-1.5">Pago Digital</Badge>
            </div>
            {branches && branches.length > 1 && (
              <div className="flex gap-2 mt-4 overflow-x-auto no-scrollbar">
                {branches.map(branch => (
                  <Button
                    key={branch.id}
                    variant={activeBranchId === branch.id ? "default" : "outline"}
                    size="sm"
                    className="rounded-xl whitespace-nowrap"
                    onClick={() => setSelectedBranchId(branch.id)}
                  >
                    {branch.name}
                  </Button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {isMenuLoading ? (
          <div className="flex justify-center py-12"><Loader2 className="animate-spin h-8 w-8 text-primary" /></div>
        ) : (menuItems || []).length === 0 ? (
          <div className="text-center py-16"><p className="text-muted-foreground font-bold">Este menú aún no tiene productos.</p></div>
        ) : (
          Object.entries(categories).map(([category, items]) => (
            <div key={category}>
              <div className="mt-10 mb-6">
                <h2 className="text-2xl font-black font-headline flex items-center gap-2">
                  <Flame className="h-6 w-6 text-primary" />{category}
                </h2>
              </div>
              <div className="grid gap-6">
                {items.map((item) => (
                  <div key={item.id} className="group bg-white rounded-3xl p-4 flex gap-4 shadow-sm border border-border/50 active:scale-[0.98] transition-all">
                    {item.imageUrl && (
                      <div className="relative h-24 w-24 rounded-2xl overflow-hidden flex-shrink-0">
                        <Image src={item.imageUrl} alt={item.name} fill sizes="96px" className="object-cover" />
                      </div>
                    )}
                    <div className="flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-start">
                          <h3 className="font-bold text-lg leading-tight">{item.name}</h3>
                          <span className="font-black text-primary text-lg">Q{item.price.toFixed(2)}</span>
                        </div>
                        {item.description && (
                          <p className="text-xs text-muted-foreground line-clamp-2 mt-1 leading-relaxed">{item.description}</p>
                        )}
                      </div>
                      <div className="flex justify-end mt-2">
                        <div className="flex items-center gap-2 bg-secondary rounded-full p-1">
                          {cart[item.id] > 0 && (
                            <>
                              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full hover:bg-white" onClick={() => removeFromCart(item.id)}>
                                <Minus className="h-4 w-4" />
                              </Button>
                              <span className="font-black text-sm w-4 text-center">{cart[item.id]}</span>
                            </>
                          )}
                          <Button size="icon" className="h-8 w-8 rounded-full bg-primary text-white shadow-md active:scale-90" onClick={() => addToCart(item.id, item.name)}>
                            <Plus className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      {cartCount > 0 && (
        <div className="fixed bottom-8 left-4 right-4 z-50 animate-in slide-in-from-bottom-10 duration-300">
          <Link href={`/checkout?vendor=${id}&branch=${activeBranchId || ''}&table=${tableParam || ''}`}>
            <Button className="w-full h-16 bg-primary text-white shadow-2xl flex justify-between px-8 rounded-3xl border-4 border-white/20">
              <div className="flex items-center gap-4">
                <div className="bg-white/20 h-10 w-10 flex items-center justify-center rounded-2xl font-black text-lg">{cartCount}</div>
                <span className="font-black text-xl tracking-tight uppercase">Ver mi Orden</span>
              </div>
              <span className="font-black text-xl">Q{cartTotal.toFixed(2)}</span>
            </Button>
          </Link>
        </div>
      )}
    </div>
  );
}

export default function VendorDetailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin h-8 w-8" /></div>}>
      <VendorDetailContent />
    </Suspense>
  );
}
