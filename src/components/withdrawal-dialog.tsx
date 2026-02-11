"use client";

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2 } from 'lucide-react';
import { useFirestore, useUser } from '@/firebase';
import { collection, addDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { MIN_WITHDRAWAL_GTQ } from '@/lib/constants';

interface WithdrawalDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vendorId: string;
  currentBalance: number;
}

export function WithdrawalDialog({ open, onOpenChange, vendorId, currentBalance }: WithdrawalDialogProps) {
  const firestore = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();
  const [amount, setAmount] = useState(currentBalance.toString());
  const [bankInfo, setBankInfo] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firestore || !user) return;

    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum <= 0 || amountNum > currentBalance) {
      toast({ variant: "destructive", title: "Error", description: "Monto inválido." });
      return;
    }
    if (currentBalance < MIN_WITHDRAWAL_GTQ) {
      toast({ variant: "destructive", title: "Saldo insuficiente", description: `Necesitas al menos Q${MIN_WITHDRAWAL_GTQ.toFixed(2)} para retirar.` });
      return;
    }
    if (!bankInfo.trim()) {
      toast({ variant: "destructive", title: "Error", description: "Ingresa tus datos bancarios." });
      return;
    }

    setIsSaving(true);
    try {
      await addDoc(collection(firestore, 'withdrawalRequests'), {
        vendorId,
        ownerId: user.uid,
        amount: amountNum,
        status: 'pending',
        bankInfo: bankInfo.trim(),
        requestedAt: Date.now(),
      });
      toast({ title: "Solicitud enviada", description: `Se ha solicitado un retiro de Q${amountNum.toFixed(2)}.` });
      onOpenChange(false);
    } catch (error: any) {
      toast({ variant: "destructive", title: "Error", description: error.message });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-black">Solicitar Retiro</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="p-4 bg-primary/10 rounded-xl text-center">
            <p className="text-sm text-slate-600 font-bold">Saldo disponible</p>
            <p className="text-3xl font-black text-primary">Q{currentBalance.toFixed(2)}</p>
          </div>
          <div className="space-y-2">
            <Label className="font-bold">Monto a retirar (Q)</Label>
            <Input
              type="number"
              step="0.01"
              min="1"
              max={currentBalance}
              className="h-11 rounded-xl"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label className="font-bold">Datos bancarios / cuenta</Label>
            <Textarea
              placeholder="Número de cuenta, banco, nombre del titular..."
              className="rounded-xl resize-none"
              rows={3}
              value={bankInfo}
              onChange={(e) => setBankInfo(e.target.value)}
              required
            />
          </div>
          <DialogFooter>
            <Button type="submit" className="w-full h-12 rounded-xl font-bold" disabled={isSaving || currentBalance < MIN_WITHDRAWAL_GTQ}>
              {isSaving ? <Loader2 className="animate-spin h-5 w-5" /> : 'Solicitar Retiro'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
