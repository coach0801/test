"use client";

import { useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { CheckCircle2, Clock, ChefHat, Package, Loader2, Home, CreditCard } from 'lucide-react';
import Link from 'next/link';
import { useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { PagaloPaymentForm } from '@/components/pagalo-payment-form';
import type { Order, OrderStatus } from '@/lib/types';

const STATUS_CONFIG: Record<OrderStatus, { label: string; icon: React.ReactNode; color: string; description: string }> = {
  pending: { label: 'Pendiente', icon: <Clock className="h-6 w-6" />, color: 'bg-yellow-100 text-yellow-700', description: 'Esperando confirmación de pago.' },
  paid: { label: 'Pagado', icon: <CheckCircle2 className="h-6 w-6" />, color: 'bg-green-100 text-green-700', description: 'Pago confirmado. Tu orden será preparada pronto.' },
  preparing: { label: 'Preparando', icon: <ChefHat className="h-6 w-6" />, color: 'bg-blue-100 text-blue-700', description: 'Tu orden está siendo preparada.' },
  ready: { label: 'Lista', icon: <Package className="h-6 w-6" />, color: 'bg-purple-100 text-purple-700', description: '¡Tu orden está lista para recoger!' },
  completed: { label: 'Completada', icon: <CheckCircle2 className="h-6 w-6" />, color: 'bg-slate-100 text-slate-700', description: 'Orden entregada. ¡Gracias!' },
  cancelled: { label: 'Cancelada', icon: <Clock className="h-6 w-6" />, color: 'bg-red-100 text-red-700', description: 'Esta orden fue cancelada.' },
};

function OrderContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const id = searchParams.get('id');
  const shouldPay = searchParams.get('pay') === 'true';
  const firestore = useFirestore();
  const { toast } = useToast();

  const [paymentSuccess, setPaymentSuccess] = useState(false);

  const orderRef = useMemoFirebase(() => {
    if (!firestore || !id) return null;
    return doc(firestore, 'orders', id);
  }, [firestore, id]);

  const { data: order, isLoading } = useDoc<Order>(orderRef);

  const handlePaymentSuccess = async () => {
    setPaymentSuccess(true);
    toast({ title: "¡Pago exitoso!", description: "Tu orden ha sido confirmada." });
    router.replace(`/order?id=${id}`);
  };

  const handlePaymentError = (message: string) => {
    toast({ variant: "destructive", title: "Error en el pago", description: message });
  };

  if (!id) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 text-center px-4">
        <h2 className="text-2xl font-black mb-4">Orden no encontrada</h2>
        <Button asChild className="rounded-xl">
          <Link href="/">Ir al Inicio</Link>
        </Button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 text-center px-4">
        <h2 className="text-2xl font-black mb-4">Orden no encontrada</h2>
        <Button asChild className="rounded-xl">
          <Link href="/">Ir al Inicio</Link>
        </Button>
      </div>
    );
  }

  const statusInfo = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending;
  const showPaymentForm = shouldPay && order.status === 'pending' && !paymentSuccess;

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <h1 className="text-xl font-black font-headline">Mi Orden</h1>
          <Button variant="ghost" size="sm" className="rounded-xl font-bold" asChild>
            <Link href="/"><Home className="mr-2 h-4 w-4" /> Inicio</Link>
          </Button>
        </div>
      </div>

      <main className="container mx-auto px-4 py-6 max-w-lg">
        {showPaymentForm && (
          <Card className="border-none shadow-xl rounded-3xl overflow-hidden mb-6">
            <CardContent className="pt-6 pb-6">
              <div className="flex items-center gap-2 mb-6">
                <CreditCard className="h-5 w-5 text-primary" />
                <h2 className="text-lg font-black">Completa tu Pago</h2>
              </div>
              <PagaloPaymentForm
                orderId={id}
                vendorId={order.vendorId}
                branchId={order.branchId}
                total={order.total}
                items={order.items.map(item => ({
                  id_producto: item.menuItemId,
                  cantidad: item.quantity,
                  nombre: item.name,
                  precio: item.price,
                }))}
                customerName={order.customerName}
                onSuccess={handlePaymentSuccess}
                onError={handlePaymentError}
              />
            </CardContent>
          </Card>
        )}

        {(!showPaymentForm || paymentSuccess) && (
          <Card className="border-none shadow-xl rounded-3xl overflow-hidden mb-6">
            <CardContent className="pt-8 pb-8 text-center">
              <div className={`inline-flex items-center justify-center h-16 w-16 rounded-3xl ${statusInfo.color} mb-4`}>
                {statusInfo.icon}
              </div>
              <h2 className="text-2xl font-black mb-2">{statusInfo.label}</h2>
              <p className="text-muted-foreground font-medium">{statusInfo.description}</p>
            </CardContent>
          </Card>
        )}

        <Card className="border-none shadow-lg rounded-3xl overflow-hidden mb-6">
          <CardContent className="pt-6">
            <div className="flex justify-between items-center mb-4">
              <span className="text-sm text-slate-500 font-bold">Orden</span>
              <span className="text-xs font-mono text-slate-400">#{id.substring(0, 8).toUpperCase()}</span>
            </div>
            {order.tableNumber && (
              <div className="flex justify-between items-center mb-4">
                <span className="text-sm text-slate-500 font-bold">Mesa</span>
                <Badge variant="secondary" className="font-bold">{order.tableNumber}</Badge>
              </div>
            )}
            <Separator className="my-4" />
            <div className="space-y-3">
              {order.items.map((item, i) => (
                <div key={i} className="flex justify-between text-sm">
                  <span className="text-slate-700"><span className="font-bold">{item.quantity}x</span> {item.name}</span>
                  <span className="font-bold">Q{(item.price * item.quantity).toFixed(2)}</span>
                </div>
              ))}
            </div>
            <Separator className="my-4" />
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Subtotal</span>
                <span className="font-bold">Q{order.subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Cargo por servicio</span>
                <span className="font-bold">Q{order.serviceFee.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-lg pt-2">
                <span className="font-black">Total</span>
                <span className="font-black text-primary">Q{order.total.toFixed(2)}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

export default function OrderPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin h-8 w-8" /></div>}>
      <OrderContent />
    </Suspense>
  );
}
