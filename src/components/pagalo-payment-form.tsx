"use client";

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, CreditCard, ShieldCheck, Lock } from 'lucide-react';

interface PagaloPaymentFormProps {
  orderId: string;
  vendorId: string;
  branchId: string;
  total: number;
  items: { id_producto: string; cantidad: number; nombre: string; precio: number }[];
  customerName?: string;
  onSuccess: () => void;
  onError: (message: string) => void;
}

export function PagaloPaymentForm({
  orderId,
  vendorId,
  branchId,
  total,
  items,
  customerName,
  onSuccess,
  onError,
}: PagaloPaymentFormProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [cardName, setCardName] = useState(customerName || '');
  const [cardNumber, setCardNumber] = useState('');
  const [expMonth, setExpMonth] = useState('');
  const [expYear, setExpYear] = useState('');
  const [cvv, setCvv] = useState('');
  const [email, setEmail] = useState('');

  const formatCardNumber = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(.{4})/g, '$1 ').trim();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const cleanCard = cardNumber.replace(/\s/g, '');
    if (cleanCard.length < 13 || cleanCard.length > 16) {
      onError('Número de tarjeta inválido.');
      return;
    }
    if (!expMonth || !expYear || !cvv || cvv.length < 3) {
      onError('Completa todos los datos de la tarjeta.');
      return;
    }

    setIsProcessing(true);

    try {
      const nameParts = cardName.trim().split(' ');
      const firstName = nameParts[0] || 'Cliente';
      const lastName = nameParts.slice(1).join(' ') || '';

      const res = await fetch('/api/pagalo/process-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId,
          vendorId,
          branchId,
          amount: total,
          items,
          card: {
            nameCard: cardName,
            accountNumber: cleanCard,
            expirationMonth: expMonth,
            expirationYear: expYear,
            cvv,
          },
          customer: {
            firstName,
            lastName,
            email: email || 'cliente@svh.gt',
          },
        }),
      });

      const data = await res.json();

      if (data.success) {
        onSuccess();
      } else {
        onError(data.error || 'El pago fue rechazado.');
      }
    } catch (err: any) {
      onError(err.message || 'Error de conexión.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="cardName" className="text-sm font-bold text-slate-700">
          Nombre en la tarjeta
        </Label>
        <Input
          id="cardName"
          value={cardName}
          onChange={e => setCardName(e.target.value)}
          placeholder="Como aparece en la tarjeta"
          required
          className="h-12 rounded-xl"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="cardNumber" className="text-sm font-bold text-slate-700">
          Número de tarjeta
        </Label>
        <div className="relative">
          <Input
            id="cardNumber"
            value={cardNumber}
            onChange={e => setCardNumber(formatCardNumber(e.target.value))}
            placeholder="1234 5678 9012 3456"
            required
            maxLength={19}
            inputMode="numeric"
            className="h-12 rounded-xl pr-12"
          />
          <CreditCard className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-300" />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="space-y-2">
          <Label htmlFor="expMonth" className="text-sm font-bold text-slate-700">
            Mes
          </Label>
          <Input
            id="expMonth"
            value={expMonth}
            onChange={e => setExpMonth(e.target.value.replace(/\D/g, '').slice(0, 2))}
            placeholder="MM"
            required
            maxLength={2}
            inputMode="numeric"
            className="h-12 rounded-xl text-center"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="expYear" className="text-sm font-bold text-slate-700">
            Año
          </Label>
          <Input
            id="expYear"
            value={expYear}
            onChange={e => setExpYear(e.target.value.replace(/\D/g, '').slice(0, 4))}
            placeholder="AAAA"
            required
            maxLength={4}
            inputMode="numeric"
            className="h-12 rounded-xl text-center"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="cvv" className="text-sm font-bold text-slate-700">
            CVV
          </Label>
          <div className="relative">
            <Input
              id="cvv"
              type="password"
              value={cvv}
              onChange={e => setCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="***"
              required
              maxLength={4}
              inputMode="numeric"
              className="h-12 rounded-xl text-center"
            />
            <Lock className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300" />
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="email" className="text-sm font-bold text-slate-700">
          Correo electrónico <span className="text-slate-400 font-normal">(opcional)</span>
        </Label>
        <Input
          id="email"
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          placeholder="tu@correo.com"
          className="h-12 rounded-xl"
        />
      </div>

      <Button
        type="submit"
        className="w-full h-14 bg-primary text-white shadow-xl rounded-2xl font-black text-lg mt-2"
        disabled={isProcessing}
      >
        {isProcessing ? (
          <Loader2 className="animate-spin h-6 w-6" />
        ) : (
          <>
            <CreditCard className="mr-2 h-5 w-5" />
            Pagar Q{total.toFixed(2)}
          </>
        )}
      </Button>

      <div className="flex items-center justify-center gap-2 text-xs text-slate-400">
        <ShieldCheck className="h-4 w-4" />
        <span>Procesado de forma segura por Pagalo</span>
      </div>
    </form>
  );
}
