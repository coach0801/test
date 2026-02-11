"use client";

import { useState, useEffect, useMemo } from 'react';
import { Navbar } from '@/components/navbar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useUser, useFirestore, useCollection, useDoc, useMemoFirebase } from '@/firebase';
import { collection, query, where, limit, orderBy, doc } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import {
  Store,
  MapPin,
  Plus,
  TrendingUp,
  Settings,
  ChevronRight,
  LayoutGrid,
  Loader2,
  AlertCircle,
  Wallet,
  ClipboardList
} from 'lucide-react';
import Link from 'next/link';
import { QRCodeGenerator } from '@/components/qr-code-generator';
import type { Order, Wallet as WalletType } from '@/lib/types';

export default function VendorDashboard() {
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  // Consulta para obtener los negocios del usuario actual
  const vendorsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'vendors'), where('ownerId', '==', user.uid), limit(10));
  }, [firestore, user]);

  const { data: vendors, isLoading: isVendorsLoading } = useCollection(vendorsQuery);
  const [selectedVendorId, setSelectedVendorId] = useState<string | null>(null);

  // Consulta para obtener las sucursales del negocio seleccionado
  const branchesQuery = useMemoFirebase(() => {
    if (!firestore || !selectedVendorId) return null;
    return collection(firestore, 'vendors', selectedVendorId, 'branches');
  }, [firestore, selectedVendorId]);

  const { data: branches, isLoading: isBranchesLoading } = useCollection(branchesQuery);
  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(null);
  const [qrDialogOpen, setQrDialogOpen] = useState(false);

  // Real-time orders for selected branch
  const ordersQuery = useMemoFirebase(() => {
    if (!firestore || !selectedVendorId || !selectedBranchId) return null;
    return query(
      collection(firestore, 'orders'),
      where('vendorId', '==', selectedVendorId),
      where('branchId', '==', selectedBranchId),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
  }, [firestore, selectedVendorId, selectedBranchId]);
  const { data: orders } = useCollection<Order>(ordersQuery);

  // Wallet balance
  const walletRef = useMemoFirebase(() => {
    if (!firestore || !selectedVendorId) return null;
    return doc(firestore, 'wallets', selectedVendorId);
  }, [firestore, selectedVendorId]);
  const { data: wallet } = useDoc<WalletType>(walletRef);

  // Compute stats from real data
  const stats = useMemo(() => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

    const todaysOrders = (orders || []).filter(o => o.createdAt >= todayStart && o.status !== 'cancelled');
    const todaySales = todaysOrders.reduce((sum, o) => sum + (o.status !== 'pending' ? o.subtotal : 0), 0);
    const activeOrders = (orders || []).filter(o => ['paid', 'preparing', 'ready'].includes(o.status)).length;

    return { todaySales, activeOrders };
  }, [orders]);

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/auth');
    }
  }, [user, isUserLoading, router]);

  useEffect(() => {
    if (vendors && vendors.length > 0 && !selectedVendorId) {
      setSelectedVendorId(vendors[0].id);
    }
  }, [vendors, selectedVendorId]);

  useEffect(() => {
    if (branches && branches.length > 0 && !selectedBranchId) {
      setSelectedBranchId(branches[0].id);
    }
  }, [branches, selectedBranchId]);

  const currentVendor = vendors?.find(v => v.id === selectedVendorId);
  const currentBranch = branches?.find(b => b.id === selectedBranchId);

  if (isUserLoading || isVendorsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (vendors && vendors.length === 0) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <main className="container mx-auto px-4 py-16 flex flex-col items-center justify-center text-center">
          <div className="bg-white p-12 rounded-[3rem] shadow-xl max-w-md border">
            <AlertCircle className="h-16 w-16 text-primary mx-auto mb-6" />
            <h2 className="text-3xl font-black mb-4 uppercase tracking-tighter">Sin Negocio Registrado</h2>
            <p className="text-slate-500 mb-8 font-medium">Parece que aún no has configurado tu perfil de vendedor.</p>
            <Button size="lg" className="rounded-2xl w-full h-14 font-black" asChild>
              <Link href="/onboarding">Comenzar Ahora</Link>
            </Button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      
      <main className="container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8">
          <div>
            <h1 className="text-3xl font-bold font-headline uppercase tracking-tighter">
              {currentVendor?.name || 'Panel de Control'}
            </h1>
            <p className="text-slate-500 font-medium">Gestiona tu red de sucursales e inventarios.</p>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" className="rounded-xl font-bold border-slate-200" asChild>
              <Link href="/onboarding">
                <Plus className="mr-2 h-4 w-4" /> Nueva Sucursal
              </Link>
            </Button>
          </div>
        </div>

        <div className="grid lg:grid-cols-4 gap-8">
          {/* Sidebar de Sucursales */}
          <div className="lg:col-span-1 space-y-4">
            <h2 className="font-black text-lg mb-4 flex items-center gap-2 text-slate-700">
              <Store className="h-5 w-5 text-primary" />
              Tus Sucursales
            </h2>
            {isBranchesLoading ? (
              <div className="flex justify-center p-8"><Loader2 className="animate-spin h-6 w-6" /></div>
            ) : branches?.map((branch) => (
              <Card 
                key={branch.id} 
                className={`cursor-pointer transition-all border-2 rounded-[1.5rem] shadow-sm ${selectedBranchId === branch.id ? 'border-primary bg-primary/5' : 'border-transparent bg-white hover:border-slate-200'}`}
                onClick={() => setSelectedBranchId(branch.id)}
              >
                <CardContent className="p-4">
                  <div className="font-black text-slate-800">{branch.name}</div>
                  <div className="text-xs text-slate-500 flex items-center gap-1 mt-1 font-medium">
                    <MapPin className="h-3 w-3 text-primary" /> {branch.address || 'Sin dirección'}
                  </div>
                  <div className="mt-3 flex justify-between items-center">
                    <Badge variant="secondary" className="text-[10px] font-bold bg-slate-100">
                      {branch.isOpen ? 'Abierto' : 'Cerrado'}
                    </Badge>
                    <ChevronRight className={`h-4 w-4 ${selectedBranchId === branch.id ? 'text-primary' : 'text-slate-300'}`} />
                  </div>
                </CardContent>
              </Card>
            ))}
            {branches?.length === 0 && (
              <div className="text-center p-8 bg-white rounded-3xl border border-dashed text-slate-400">
                Aún no tienes sucursales.
              </div>
            )}
          </div>

          {/* Área de Detalle de Sucursal */}
          <div className="lg:col-span-3 space-y-8">
            {currentBranch ? (
              <>
                <Card className="border-none shadow-xl bg-white overflow-hidden rounded-[2rem]">
                  <CardHeader className="bg-slate-900 text-white p-6 md:p-10">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                      <div>
                        <CardTitle className="text-3xl font-black font-headline tracking-tight">{currentBranch.name}</CardTitle>
                        <p className="text-slate-400 text-sm mt-1 font-medium flex items-center gap-1">
                          <MapPin className="h-3 w-3" /> {currentBranch.address}
                        </p>
                      </div>
                      <Button variant="secondary" className="rounded-xl font-bold shadow-md w-full sm:w-auto" asChild>
                        <Link href={`/dashboard/menu?branch=${currentBranch.id}&vendor=${selectedVendorId}`}>
                          <LayoutGrid className="mr-2 h-4 w-4" />
                          Gestionar Menú
                        </Link>
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="p-8 md:p-10">
                    <div className="grid sm:grid-cols-4 gap-6">
                      <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 flex flex-col justify-center">
                        <div className="text-slate-500 text-[10px] uppercase font-black tracking-widest mb-1">Ventas Hoy</div>
                        <div className="text-3xl font-black text-slate-900">Q{stats.todaySales.toFixed(2)}</div>
                      </div>
                      <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 flex flex-col justify-center">
                        <div className="text-slate-500 text-[10px] uppercase font-black tracking-widest mb-1">Órdenes Activas</div>
                        <div className="text-3xl font-black text-primary">{stats.activeOrders}</div>
                      </div>
                      <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 flex flex-col justify-center">
                        <div className="text-slate-500 text-[10px] uppercase font-black tracking-widest mb-1">Billetera</div>
                        <div className="text-3xl font-black text-green-600">Q{(wallet?.balance || 0).toFixed(2)}</div>
                      </div>
                      <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 flex flex-col justify-center">
                        <div className="text-slate-500 text-[10px] uppercase font-black tracking-widest mb-1">Estado</div>
                        <div className="flex items-center gap-2 mt-1">
                          <div className={`h-3 w-3 rounded-full ${currentBranch.isOpen ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
                          <span className={`font-black uppercase tracking-tighter text-lg ${currentBranch.isOpen ? 'text-green-700' : 'text-red-700'}`}>
                            {currentBranch.isOpen ? 'Abierto' : 'Cerrado'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <div className="grid md:grid-cols-2 gap-6">
                  <Card className="border-none shadow-lg rounded-[2rem] overflow-hidden bg-white">
                    <CardHeader>
                      <CardTitle className="text-xl font-black">Acciones Rápidas</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 px-6 pb-8">
                      <Button variant="outline" className="w-full justify-between h-14 rounded-2xl border-slate-100 font-bold group" asChild>
                        <Link href="/dashboard/orders">
                          <span className="flex items-center gap-2">
                            <ClipboardList className="h-5 w-5 text-primary" /> Ver Órdenes
                          </span>
                          <ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-primary transition-colors" />
                        </Link>
                      </Button>
                      <Button variant="outline" className="w-full justify-between h-14 rounded-2xl border-slate-100 font-bold group" asChild>
                        <Link href="/dashboard/wallet">
                          <span className="flex items-center gap-2">
                            <Wallet className="h-5 w-5 text-primary" /> Mi Billetera
                          </span>
                          <ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-primary transition-colors" />
                        </Link>
                      </Button>
                      <Button variant="outline" className="w-full justify-between h-14 rounded-2xl border-slate-100 font-bold group" asChild>
                        <Link href="/dashboard/reviews">
                          <span className="flex items-center gap-2">
                            <TrendingUp className="h-5 w-5 text-primary" /> Analizar Opiniones
                          </span>
                          <ChevronRight className="h-4 w-4 text-slate-300 group-hover:text-primary transition-colors" />
                        </Link>
                      </Button>
                    </CardContent>
                  </Card>

                  <Card className="border-none shadow-lg rounded-[2rem] overflow-hidden bg-accent/5 border border-accent/10">
                    <CardHeader>
                      <CardTitle className="text-xl font-black text-slate-800">Kit QR de Sucursal</CardTitle>
                    </CardHeader>
                    <CardContent className="px-6 pb-8">
                      <p className="text-sm text-slate-600 mb-6 font-medium leading-relaxed">
                        Genera el código QR para <b>{currentBranch.name}</b>. Al escanearlo, tus clientes verán el menú exclusivo de esta ubicación.
                      </p>
                      <Button
                        className="w-full bg-accent hover:bg-accent/90 text-white font-black rounded-2xl h-14 shadow-lg shadow-accent/20 text-lg uppercase tracking-tight"
                        onClick={() => setQrDialogOpen(true)}
                      >
                        Generar Códigos QR
                      </Button>
                    </CardContent>
                  </Card>
                </div>

                {selectedVendorId && currentBranch && (
                  <QRCodeGenerator
                    open={qrDialogOpen}
                    onOpenChange={setQrDialogOpen}
                    vendorId={selectedVendorId}
                    branchId={currentBranch.id}
                    branchName={currentBranch.name}
                    vendorName={currentVendor?.name || ''}
                  />
                )}
              </>
            ) : (
              <div className="h-full flex items-center justify-center p-12 bg-white rounded-[3rem] border-2 border-dashed">
                <p className="text-slate-400 font-bold">Selecciona o crea una sucursal para ver los detalles.</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}