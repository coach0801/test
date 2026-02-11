"use client";

import { useState, useEffect } from 'react';
import { Navbar } from '@/components/navbar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ArrowLeft, Loader2, ChefHat, Clock, CheckCircle2, Package, XCircle, DollarSign } from 'lucide-react';
import Link from 'next/link';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, where, orderBy, limit as firestoreLimit, doc, updateDoc } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import type { Order, OrderStatus } from '@/lib/types';

const STATUS_CONFIG: Record<OrderStatus, { label: string; color: string; icon: React.ReactNode }> = {
  pending: { label: 'Pendiente', color: 'bg-yellow-100 text-yellow-700', icon: <Clock className="h-4 w-4" /> },
  paid: { label: 'Pagado', color: 'bg-blue-100 text-blue-700', icon: <DollarSign className="h-4 w-4" /> },
  preparing: { label: 'Preparando', color: 'bg-orange-100 text-orange-700', icon: <ChefHat className="h-4 w-4" /> },
  ready: { label: 'Listo', color: 'bg-green-100 text-green-700', icon: <Package className="h-4 w-4" /> },
  completed: { label: 'Completado', color: 'bg-slate-100 text-slate-600', icon: <CheckCircle2 className="h-4 w-4" /> },
  cancelled: { label: 'Cancelado', color: 'bg-red-100 text-red-700', icon: <XCircle className="h-4 w-4" /> },
};

const STATUS_FLOW: Partial<Record<OrderStatus, OrderStatus>> = {
  paid: 'preparing',
  preparing: 'ready',
  ready: 'completed',
};

const STATUS_ACTION_LABEL: Partial<Record<OrderStatus, string>> = {
  paid: 'Iniciar Preparación',
  preparing: 'Marcar Listo',
  ready: 'Completar',
};

type FilterStatus = 'active' | 'all' | OrderStatus;

export default function OrdersPage() {
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [filter, setFilter] = useState<FilterStatus>('active');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/auth');
    }
  }, [user, isUserLoading, router]);

  // Get vendor ID for current user
  const vendorsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'vendors'), where('ownerId', '==', user.uid), firestoreLimit(1));
  }, [firestore, user]);
  const { data: vendors } = useCollection(vendorsQuery);
  const vendorId = vendors?.[0]?.id || null;

  // All orders for this vendor
  const ordersQuery = useMemoFirebase(() => {
    if (!firestore || !vendorId) return null;
    return query(
      collection(firestore, 'orders'),
      where('vendorId', '==', vendorId),
      orderBy('createdAt', 'desc'),
      firestoreLimit(100)
    );
  }, [firestore, vendorId]);
  const { data: orders, isLoading: isOrdersLoading } = useCollection<Order>(ordersQuery);

  const filteredOrders = (orders || []).filter(o => {
    if (filter === 'active') return ['paid', 'preparing', 'ready'].includes(o.status);
    if (filter === 'all') return true;
    return o.status === filter;
  });

  const handleUpdateStatus = async (order: Order & { id: string }) => {
    if (!firestore) return;
    const nextStatus = STATUS_FLOW[order.status];
    if (!nextStatus) return;

    setUpdatingId(order.id);
    try {
      const orderRef = doc(firestore, 'orders', order.id);
      await updateDoc(orderRef, {
        status: nextStatus,
        updatedAt: Date.now(),
      });
      toast({ title: "Estado actualizado", description: `Orden actualizada a "${STATUS_CONFIG[nextStatus].label}".` });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Error", description: error.message });
    } finally {
      setUpdatingId(null);
    }
  };

  if (isUserLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const activeCount = (orders || []).filter(o => ['paid', 'preparing', 'ready'].includes(o.status)).length;

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="container mx-auto px-4 py-8 max-w-3xl">
        <div className="flex items-center gap-4 mb-8">
          <Button variant="ghost" size="icon" asChild className="rounded-full">
            <Link href="/dashboard"><ArrowLeft className="h-5 w-5" /></Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold font-headline">Órdenes</h1>
            {activeCount > 0 && (
              <p className="text-sm text-slate-500 font-medium">{activeCount} orden{activeCount !== 1 ? 'es' : ''} activa{activeCount !== 1 ? 's' : ''}</p>
            )}
          </div>
        </div>

        {/* Filters */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          {([
            { key: 'active' as FilterStatus, label: 'Activas' },
            { key: 'paid' as FilterStatus, label: 'Pagadas' },
            { key: 'preparing' as FilterStatus, label: 'Preparando' },
            { key: 'ready' as FilterStatus, label: 'Listas' },
            { key: 'completed' as FilterStatus, label: 'Completadas' },
            { key: 'all' as FilterStatus, label: 'Todas' },
          ]).map(f => (
            <Button
              key={f.key}
              variant={filter === f.key ? 'default' : 'outline'}
              size="sm"
              className="rounded-xl font-bold whitespace-nowrap"
              onClick={() => setFilter(f.key)}
            >
              {f.label}
            </Button>
          ))}
        </div>

        {/* Orders List */}
        {isOrdersLoading ? (
          <div className="flex justify-center p-16"><Loader2 className="animate-spin h-8 w-8 text-primary" /></div>
        ) : filteredOrders.length === 0 ? (
          <Card className="border-none shadow-lg rounded-3xl">
            <CardContent className="p-12 text-center">
              <p className="text-slate-400 font-medium text-lg">No hay órdenes en esta categoría.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredOrders.map(order => {
              const config = STATUS_CONFIG[order.status];
              const nextStatus = STATUS_FLOW[order.status];
              const actionLabel = STATUS_ACTION_LABEL[order.status];

              return (
                <Card key={order.id} className="border-none shadow-lg rounded-2xl overflow-hidden">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-black text-sm text-slate-800">
                            #{order.id.slice(-6).toUpperCase()}
                          </span>
                          {order.tableNumber && (
                            <Badge variant="outline" className="text-[10px] font-bold">
                              Mesa {order.tableNumber}
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 font-medium">
                          {new Date(order.createdAt).toLocaleDateString('es-GT', {
                            day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
                          })}
                          {order.customerName && ` · ${order.customerName}`}
                        </p>
                      </div>
                      <Badge className={`${config.color} font-bold text-xs flex items-center gap-1`}>
                        {config.icon} {config.label}
                      </Badge>
                    </div>

                    <div className="bg-slate-50 rounded-xl p-3 mb-3">
                      {order.items.map((item, i) => (
                        <div key={i} className="flex justify-between text-sm py-1">
                          <span className="text-slate-600">
                            <span className="font-bold">{item.quantity}x</span> {item.name}
                          </span>
                          <span className="font-bold text-slate-700">Q{(item.price * item.quantity).toFixed(2)}</span>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="text-right">
                        <span className="text-xs text-slate-400 mr-2">Total:</span>
                        <span className="font-black text-lg">Q{order.total.toFixed(2)}</span>
                      </div>
                      {nextStatus && actionLabel && (
                        <Button
                          size="sm"
                          className="rounded-xl font-bold"
                          disabled={updatingId === order.id}
                          onClick={() => handleUpdateStatus(order as Order & { id: string })}
                        >
                          {updatingId === order.id ? (
                            <Loader2 className="animate-spin h-4 w-4" />
                          ) : (
                            actionLabel
                          )}
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
