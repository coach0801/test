"use client";

import { useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Navbar } from '@/components/navbar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { ArrowLeft, Loader2, Minus, Plus, Trash2, CreditCard, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { useCart } from '@/hooks/use-cart';
import { useFirestore } from '@/firebase';
import { collection, addDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { SERVICE_FEE_GTQ } from '@/lib/constants';
import type { OrderItem } from '@/lib/types';

function CheckoutContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const firestore = useFirestore();
  const { toast } = useToast();

  const vendorId = searchParams.get('vendor') || '';
  const branchId = searchParams.get('branch') || '';
  const tableNumber = searchParams.get('table') || '';

  const { items, removeItem, updateQuantity, clearCart, subtotal, serviceFee, total, itemCount } = useCart(vendorId, branchId);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const handleCreateOrder = async () => {
    if (items.length === 0) return;
    if (!firestore) return;

    setIsProcessing(true);
    try {
      const orderItems: OrderItem[] = items.map(item => ({
        menuItemId: item.menuItemId,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
      }));

      const orderRef = await addDoc(collection(firestore, 'orders'), {
        vendorId,
        branchId,
        tableNumber: tableNumber || null,
        items: orderItems,
        subtotal,
        serviceFee: SERVICE_FEE_GTQ,
        total,
        status: 'pending',
        customerName: customerName.trim() || null,
        customerPhone: customerPhone.trim() || null,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });

      // Now redirect to payment
      clearCart();
      router.push(`/order?id=${orderRef.id}&pay=true`);
    } catch (error: any) {
      toast({ variant: "destructive", title: "Error", description: error.message });
      setIsProcessing(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <main className="container mx-auto px-4 py-16 text-center">
          <div className="max-w-md mx-auto">
            <h2 className="text-2xl font-black mb-4">Tu orden está vacía</h2>
            <p className="text-muted-foreground mb-6">Agrega productos del menú para continuar.</p>
            <Button asChild className="rounded-xl">
              <Link href={vendorId ? `/vendors/detail?id=${vendorId}&branch=${branchId}&table=${tableNumber}` : '/vendors'}>
                Volver al Menú
              </Link>
            </Button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b">
        <div className="container mx-auto px-4 h-16 flex items-center gap-4">
          <Button variant="ghost" size="icon" className="rounded-full" asChild>
            <Link href={`/vendors/detail?id=${vendorId}&branch=${branchId}&table=${tableNumber}`}>
              <ArrowLeft className="h-5 w-5" />
            </Link>
          </Button>
          <h1 className="text-xl font-black font-headline">Tu Orden</h1>
          {tableNumber && (
            <span className="text-sm text-muted-foreground font-bold ml-auto">Mesa {tableNumber}</span>
          )}
        </div>
      </div>

      <main className="container mx-auto px-4 py-6 max-w-lg">
        {/* Order Items */}
        <Card className="border-none shadow-lg rounded-3xl overflow-hidden mb-6">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-black">Productos ({itemCount})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {items.map(item => (
              <div key={item.menuItemId} className="flex items-center justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm truncate">{item.name}</p>
                  <p className="text-primary font-black text-sm">Q{item.price.toFixed(2)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8 rounded-full"
                    onClick={() => removeItem(item.menuItemId)}
                  >
                    {item.quantity === 1 ? <Trash2 className="h-3 w-3" /> : <Minus className="h-3 w-3" />}
                  </Button>
                  <span className="font-black text-sm w-6 text-center">{item.quantity}</span>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8 rounded-full"
                    onClick={() => updateQuantity(item.menuItemId, item.quantity + 1)}
                  >
                    <Plus className="h-3 w-3" />
                  </Button>
                </div>
                <span className="font-black text-sm w-16 text-right">Q{(item.price * item.quantity).toFixed(2)}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Customer Info (Optional) */}
        <Card className="border-none shadow-lg rounded-3xl overflow-hidden mb-6">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg font-black">Tus Datos (opcional)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label className="font-bold text-sm">Nombre</Label>
              <Input
                placeholder="Tu nombre"
                className="h-11 rounded-xl"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label className="font-bold text-sm">Teléfono / WhatsApp</Label>
              <Input
                placeholder="+502 0000 0000"
                className="h-11 rounded-xl"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>

        {/* Order Summary */}
        <Card className="border-none shadow-lg rounded-3xl overflow-hidden mb-6">
          <CardContent className="pt-6 space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">Subtotal</span>
              <span className="font-bold">Q{subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-600">Cargo por servicio</span>
              <span className="font-bold">Q{serviceFee.toFixed(2)}</span>
            </div>
            <Separator />
            <div className="flex justify-between text-lg">
              <span className="font-black">Total</span>
              <span className="font-black text-primary">Q{total.toFixed(2)}</span>
            </div>
          </CardContent>
        </Card>

        {/* Pay Button */}
        <Button
          className="w-full h-16 bg-primary text-white shadow-2xl rounded-3xl font-black text-lg uppercase tracking-tight"
          onClick={handleCreateOrder}
          disabled={isProcessing}
        >
          {isProcessing ? (
            <Loader2 className="animate-spin h-6 w-6" />
          ) : (
            <>
              <CreditCard className="mr-3 h-6 w-6" />
              Pagar Q{total.toFixed(2)}
            </>
          )}
        </Button>

        <div className="flex items-center justify-center gap-2 mt-4 text-xs text-slate-400">
          <ShieldCheck className="h-4 w-4" />
          <span>Pago seguro con encriptación SSL</span>
        </div>
      </main>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin h-8 w-8" /></div>}>
      <CheckoutContent />
    </Suspense>
  );
}
