"use client";

import { useState, useEffect } from 'react';
import { Navbar } from '@/components/navbar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ArrowLeft, Loader2, Wallet, ArrowUpRight, ArrowDownLeft, DollarSign } from 'lucide-react';
import Link from 'next/link';
import { useUser, useFirestore, useDoc, useCollection, useMemoFirebase } from '@/firebase';
import { doc, collection, query, where, orderBy, limit as firestoreLimit } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import { WithdrawalDialog } from '@/components/withdrawal-dialog';
import { MIN_WITHDRAWAL_GTQ } from '@/lib/constants';
import type { Wallet as WalletType, Transaction, WithdrawalRequest } from '@/lib/types';

export default function WalletPage() {
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const [withdrawOpen, setWithdrawOpen] = useState(false);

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

  // Wallet data
  const walletRef = useMemoFirebase(() => {
    if (!firestore || !vendorId) return null;
    return doc(firestore, 'wallets', vendorId);
  }, [firestore, vendorId]);
  const { data: wallet, isLoading: isWalletLoading } = useDoc<WalletType>(walletRef);

  // Transactions
  const transactionsQuery = useMemoFirebase(() => {
    if (!firestore || !vendorId) return null;
    return query(
      collection(firestore, 'transactions'),
      where('vendorId', '==', vendorId),
      orderBy('createdAt', 'desc'),
      firestoreLimit(20)
    );
  }, [firestore, vendorId]);
  const { data: transactions, isLoading: isTransactionsLoading } = useCollection<Transaction>(transactionsQuery);

  // Withdrawal requests
  const withdrawalsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(
      collection(firestore, 'withdrawalRequests'),
      where('ownerId', '==', user.uid),
      orderBy('requestedAt', 'desc'),
      firestoreLimit(10)
    );
  }, [firestore, user]);
  const { data: withdrawals } = useCollection<WithdrawalRequest>(withdrawalsQuery);

  if (isUserLoading || isWalletLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const balance = wallet?.balance || 0;
  const canWithdraw = balance >= MIN_WITHDRAWAL_GTQ;

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="container mx-auto px-4 py-8 max-w-2xl">
        <div className="flex items-center gap-4 mb-8">
          <Button variant="ghost" size="icon" asChild className="rounded-full">
            <Link href="/dashboard"><ArrowLeft className="h-5 w-5" /></Link>
          </Button>
          <h1 className="text-3xl font-bold font-headline">Mi Billetera</h1>
        </div>

        {/* Balance Card */}
        <Card className="border-none shadow-xl rounded-3xl overflow-hidden mb-6 bg-slate-900 text-white">
          <CardContent className="p-8 text-center">
            <Wallet className="h-10 w-10 mx-auto mb-4 opacity-50" />
            <p className="text-sm text-slate-400 font-bold uppercase tracking-widest mb-2">Saldo Disponible</p>
            <p className="text-5xl font-black mb-6">Q{balance.toFixed(2)}</p>
            <Button
              className="bg-white text-slate-900 hover:bg-white/90 font-black rounded-2xl h-14 px-8 text-lg"
              disabled={!canWithdraw}
              onClick={() => setWithdrawOpen(true)}
            >
              {canWithdraw ? 'Solicitar Retiro' : `Mínimo Q${MIN_WITHDRAWAL_GTQ.toFixed(0)} para retirar`}
            </Button>
          </CardContent>
        </Card>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <Card className="border-none shadow-lg rounded-2xl">
            <CardContent className="p-5">
              <div className="flex items-center gap-2 mb-2">
                <ArrowDownLeft className="h-4 w-4 text-green-500" />
                <span className="text-xs text-slate-500 font-bold uppercase">Total Ganado</span>
              </div>
              <p className="text-2xl font-black text-green-600">Q{(wallet?.totalEarned || 0).toFixed(2)}</p>
            </CardContent>
          </Card>
          <Card className="border-none shadow-lg rounded-2xl">
            <CardContent className="p-5">
              <div className="flex items-center gap-2 mb-2">
                <ArrowUpRight className="h-4 w-4 text-blue-500" />
                <span className="text-xs text-slate-500 font-bold uppercase">Total Retirado</span>
              </div>
              <p className="text-2xl font-black text-blue-600">Q{(wallet?.totalWithdrawn || 0).toFixed(2)}</p>
            </CardContent>
          </Card>
        </div>

        {/* Transactions */}
        <Card className="border-none shadow-lg rounded-3xl overflow-hidden mb-6">
          <CardHeader>
            <CardTitle className="text-lg font-black">Transacciones Recientes</CardTitle>
          </CardHeader>
          <CardContent>
            {isTransactionsLoading ? (
              <div className="flex justify-center p-8"><Loader2 className="animate-spin h-6 w-6" /></div>
            ) : (transactions || []).length === 0 ? (
              <p className="text-center text-slate-400 py-8 font-medium">Sin transacciones aún.</p>
            ) : (
              <div className="space-y-3">
                {(transactions || []).map(tx => (
                  <div key={tx.id} className="flex items-center justify-between py-3 border-b border-slate-100 last:border-0">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-green-100 flex items-center justify-center">
                        <DollarSign className="h-5 w-5 text-green-600" />
                      </div>
                      <div>
                        <p className="font-bold text-sm">Pago recibido</p>
                        <p className="text-xs text-slate-400">
                          {new Date(tx.createdAt).toLocaleDateString('es-GT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                    <span className="font-black text-green-600">+Q{tx.vendorAmount.toFixed(2)}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Withdrawal Requests */}
        {(withdrawals || []).length > 0 && (
          <Card className="border-none shadow-lg rounded-3xl overflow-hidden">
            <CardHeader>
              <CardTitle className="text-lg font-black">Solicitudes de Retiro</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {(withdrawals || []).map(wr => (
                  <div key={wr.id} className="flex items-center justify-between py-3 border-b border-slate-100 last:border-0">
                    <div>
                      <p className="font-bold text-sm">Q{wr.amount.toFixed(2)}</p>
                      <p className="text-xs text-slate-400">
                        {new Date(wr.requestedAt).toLocaleDateString('es-GT', { day: 'numeric', month: 'short' })}
                      </p>
                    </div>
                    <Badge
                      variant="secondary"
                      className={`font-bold ${
                        wr.status === 'completed' ? 'bg-green-100 text-green-700' :
                        wr.status === 'processing' ? 'bg-blue-100 text-blue-700' :
                        wr.status === 'rejected' ? 'bg-red-100 text-red-700' :
                        'bg-yellow-100 text-yellow-700'
                      }`}
                    >
                      {wr.status === 'pending' ? 'Pendiente' :
                       wr.status === 'processing' ? 'Procesando' :
                       wr.status === 'completed' ? 'Completado' : 'Rechazado'}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </main>

      {vendorId && (
        <WithdrawalDialog
          open={withdrawOpen}
          onOpenChange={setWithdrawOpen}
          vendorId={vendorId}
          currentBalance={balance}
        />
      )}
    </div>
  );
}
