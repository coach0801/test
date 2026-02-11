"use client";

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Navbar } from '@/components/navbar';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Search, Store, Loader2 } from 'lucide-react';
import { useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';
import type { Vendor } from '@/lib/types';

export default function VendorsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const firestore = useFirestore();

  const vendorsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'vendors');
  }, [firestore]);

  const { data: vendors, isLoading } = useCollection<Vendor>(vendorsQuery);

  const filteredVendors = (vendors || []).filter(v =>
    v.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (v.category || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (v.description || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="container mx-auto px-4 py-8 flex-grow">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
          <div>
            <h1 className="text-3xl font-bold font-headline mb-2">Encuentra Vendedores</h1>
            <p className="text-muted-foreground">Descubre los mejores negocios locales cerca de ti.</p>
          </div>
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nombre o categoría..."
              className="pl-10 h-12 bg-white"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="animate-spin h-8 w-8 text-primary" />
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredVendors.map((vendor) => (
              <Link key={vendor.id} href={`/vendors/detail?id=${vendor.id}`}>
                <Card className="h-full overflow-hidden hover:shadow-lg transition-all border-none group">
                  <div className="relative h-48 w-full overflow-hidden bg-slate-100">
                    {vendor.logoUrl ? (
                      <Image
                        src={vendor.logoUrl}
                        alt={vendor.name}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center">
                        <Store className="h-12 w-12 text-slate-300" />
                      </div>
                    )}
                    {vendor.category && (
                      <Badge className="absolute top-3 right-3 bg-white/90 text-primary hover:bg-white backdrop-blur-sm border-none">
                        {vendor.category}
                      </Badge>
                    )}
                  </div>
                  <CardContent className="p-4">
                    <h3 className="font-headline font-bold text-lg">{vendor.name}</h3>
                    {vendor.description && (
                      <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{vendor.description}</p>
                    )}
                  </CardContent>
                  <CardFooter className="p-4 pt-0 border-t bg-slate-50/50 flex justify-between items-center">
                    <span className="text-xs text-muted-foreground">Negocio local</span>
                    <Button variant="link" size="sm" className="p-0 text-primary font-bold h-auto">
                      Ver Menú
                    </Button>
                  </CardFooter>
                </Card>
              </Link>
            ))}
          </div>
        )}

        {!isLoading && filteredVendors.length === 0 && (
          <div className="text-center py-24">
            <div className="bg-slate-100 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-6">
              <Search className="h-10 w-10 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-bold mb-2">No se encontraron vendedores</h3>
            <p className="text-muted-foreground">Intenta con otros términos de búsqueda.</p>
            <Button variant="outline" className="mt-6" onClick={() => setSearchTerm('')}>
              Limpiar Búsqueda
            </Button>
          </div>
        )}
      </main>
    </div>
  );
}
