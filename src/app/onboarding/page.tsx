"use client";

import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import { Navbar } from '@/components/navbar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Store, CheckCircle2, ChevronRight, ChevronLeft, MapPin, Upload, Loader2, X } from 'lucide-react';
import { useUser, useFirestore, useFirebaseApp } from '@/firebase';
import { doc, setDoc, collection, addDoc } from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';

export default function OnboardingPage() {
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const firebaseApp = useFirebaseApp();
  const { toast } = useToast();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState(1);
  const [isSaving, setIsSaving] = useState(false);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    businessName: '',
    category: '',
    location: '',
    phone: ''
  });

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast({ variant: "destructive", title: "Error", description: "Solo se permiten imágenes (PNG, JPG)." });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast({ variant: "destructive", title: "Error", description: "La imagen no debe superar 5MB." });
      return;
    }

    setCoverFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setCoverPreview(ev.target?.result as string);
    reader.readAsDataURL(file);
  };

  const removeCover = () => {
    setCoverFile(null);
    setCoverPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/auth');
    }
  }, [user, isUserLoading, router]);

  const nextStep = () => setStep(prev => prev + 1);
  const prevStep = () => setStep(prev => prev - 1);

  const handleComplete = async () => {
    if (!user || !firestore) return;

    setIsSaving(true);
    try {
      const vendorId = `v-${user.uid}`;
      const vendorRef = doc(firestore, 'vendors', vendorId);

      // Upload cover image to Firebase Storage if selected
      let logoUrl = `https://picsum.photos/seed/${vendorId}/200/200`;
      if (coverFile) {
        const storage = getStorage(firebaseApp);
        const ext = coverFile.name.split('.').pop() || 'jpg';
        const storageRef = ref(storage, `vendors/${vendorId}/cover.${ext}`);
        await uploadBytes(storageRef, coverFile);
        logoUrl = await getDownloadURL(storageRef);
      }

      await setDoc(vendorRef, {
        id: vendorId,
        ownerId: user.uid,
        name: formData.businessName,
        description: `Negocio de ${formData.category}`,
        logoUrl,
      });

      // Crear primera sucursal (sucursal por defecto)
      const branchRef = collection(firestore, 'vendors', vendorId, 'branches');
      await addDoc(branchRef, {
        vendorId: vendorId,
        name: 'Sucursal Principal',
        address: formData.location,
        phone: formData.phone,
        isOpen: true,
        createdAt: Date.now()
      });

      // Crear billetera del vendedor
      const walletRef = doc(firestore, 'wallets', vendorId);
      await setDoc(walletRef, {
        id: vendorId,
        vendorId: vendorId,
        ownerId: user.uid,
        balance: 0,
        totalEarned: 0,
        totalWithdrawn: 0,
        updatedAt: Date.now()
      });

      toast({
        title: "¡Configuración exitosa!",
        description: "Tu negocio ha sido registrado correctamente.",
      });

      router.push('/dashboard');
    } catch (error: any) {
      console.error("Onboarding error:", error);
      toast({
        variant: "destructive",
        title: "Error al guardar",
        description: error.message,
      });
      setIsSaving(false);
    }
  };

  if (isUserLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      
      <main className="container mx-auto px-4 py-16 flex justify-center">
        <div className="w-full max-w-xl">
          <div className="mb-12">
            <div className="flex justify-between mb-4">
              {[1, 2, 3].map((s) => (
                <div 
                  key={s} 
                  className={`flex items-center gap-2 font-bold text-sm ${step >= s ? 'text-primary' : 'text-slate-400'}`}
                >
                  <div className={`h-8 w-8 rounded-full flex items-center justify-center border-2 transition-colors ${step >= s ? 'border-primary bg-primary text-white shadow-md' : 'border-slate-300 bg-white'}`}>
                    {step > s ? <CheckCircle2 className="h-5 w-5" /> : s}
                  </div>
                  <span className="hidden sm:inline">
                    {s === 1 ? 'Info de Negocio' : s === 2 ? 'Ubicación' : 'Confirmar'}
                  </span>
                </div>
              ))}
            </div>
            <div className="h-2 bg-slate-200 rounded-full overflow-hidden shadow-inner">
              <div 
                className="h-full bg-primary transition-all duration-500 ease-out" 
                style={{ width: `${((step - 1) / 2) * 100}%` }}
              />
            </div>
          </div>

          <Card className="border-none shadow-2xl rounded-[2rem] overflow-hidden">
            <CardHeader className="text-center pb-2 bg-slate-50 border-b">
              <div className="bg-white h-16 w-16 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-sm border border-slate-100">
                <Store className="h-8 w-8 text-primary" />
              </div>
              <CardTitle className="text-2xl font-black font-headline tracking-tight uppercase">
                {step === 1 ? "Inicia tu Puesto Digital" : step === 2 ? "¿Dónde vendes?" : "¡Casi listos!"}
              </CardTitle>
              <CardDescription className="text-slate-500 font-medium">
                {step === 1 ? "Dinos los detalles básicos de tu negocio." : step === 2 ? "Ayuda a tus clientes a encontrarte en el mapa." : "Revisa que todo esté correcto y lanza tu tienda."}
              </CardDescription>
            </CardHeader>

            <CardContent className="pt-8">
              {step === 1 && (
                <div className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="businessName" className="font-bold text-slate-700">Nombre del Negocio</Label>
                    <Input 
                      id="businessName" 
                      placeholder="Ej: Tacos El Pastor" 
                      className="h-12 rounded-xl border-slate-200"
                      value={formData.businessName}
                      onChange={(e) => setFormData({...formData, businessName: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="category" className="font-bold text-slate-700">Categoría</Label>
                    <Input 
                      id="category" 
                      placeholder="Ej: Comida Mexicana, Artesanías" 
                      className="h-12 rounded-xl border-slate-200"
                      value={formData.category}
                      onChange={(e) => setFormData({...formData, category: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-bold text-slate-700">Foto de Portada</Label>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={handleFileSelect}
                    />
                    {coverPreview ? (
                      <div className="relative rounded-2xl overflow-hidden border-2 border-primary">
                        <img src={coverPreview} alt="Vista previa" className="w-full h-48 object-cover" />
                        <button
                          type="button"
                          onClick={removeCover}
                          className="absolute top-2 right-2 bg-black/60 text-white rounded-full p-1.5 hover:bg-black/80 transition-colors"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <div
                        onClick={() => fileInputRef.current?.click()}
                        className="border-2 border-dashed rounded-2xl p-8 text-center bg-slate-50 hover:bg-slate-100/80 transition-all cursor-pointer group border-slate-300"
                      >
                        <Upload className="h-10 w-10 text-slate-400 mx-auto mb-3 group-hover:text-primary group-hover:scale-110 transition-all" />
                        <p className="text-sm font-bold text-slate-600">Haz clic para subir una foto de tu puesto</p>
                        <p className="text-xs text-slate-400 mt-1">PNG o JPG hasta 5MB</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="location" className="font-bold text-slate-700">Punto de Venta Principal</Label>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-primary" />
                      <Input 
                        id="location" 
                        className="pl-10 h-12 rounded-xl border-slate-200" 
                        placeholder="Ej: Esquina 5ta y Broadway"
                        value={formData.location}
                        onChange={(e) => setFormData({...formData, location: e.target.value})}
                      />
                    </div>
                  </div>
                  <div className="h-52 bg-slate-100 rounded-2xl flex items-center justify-center text-muted-foreground relative overflow-hidden shadow-inner border border-slate-200">
                    <Image src="https://picsum.photos/seed/map/600/400" alt="Map Preview" fill className="object-cover opacity-50" />
                    <div className="relative z-10 bg-white/90 backdrop-blur-sm px-4 py-2 rounded-full font-bold shadow-sm flex items-center gap-2 border">
                       <MapPin className="h-4 w-4 text-primary" /> Vista de Mapa
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone" className="font-bold text-slate-700">WhatsApp para Pedidos</Label>
                    <Input 
                      id="phone" 
                      placeholder="+52 000 000 0000"
                      className="h-12 rounded-xl border-slate-200"
                      value={formData.phone}
                      onChange={(e) => setFormData({...formData, phone: e.target.value})}
                    />
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-6">
                  <div className="bg-slate-50 p-6 rounded-2xl space-y-4 border">
                    <div className="flex justify-between items-center border-b border-slate-200 pb-3">
                      <span className="text-slate-500 text-sm font-bold">Negocio</span>
                      <span className="font-black text-slate-900">{formData.businessName || 'Nuevo Negocio'}</span>
                    </div>
                    <div className="flex justify-between items-center border-b border-slate-200 pb-3">
                      <span className="text-slate-500 text-sm font-bold">Categoría</span>
                      <span className="font-black text-slate-900">{formData.category || 'Varios'}</span>
                    </div>
                    <div className="flex justify-between items-center border-b border-slate-200 pb-3">
                      <span className="text-slate-500 text-sm font-bold">Ubicación</span>
                      <span className="font-black text-slate-900">{formData.location || 'Calle s/n'}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500 text-sm font-bold">WhatsApp</span>
                      <span className="font-black text-slate-900">{formData.phone || 'No definido'}</span>
                    </div>
                  </div>
                  <div className="p-4 bg-primary/10 rounded-xl text-primary font-bold text-sm border border-primary/20 text-center">
                    ¡Tu menú digital se generará automáticamente con estos datos!
                  </div>
                </div>
              )}

              <div className="flex gap-4 mt-10">
                {step > 1 && (
                  <Button variant="outline" className="flex-1 h-12 rounded-xl font-bold border-slate-200" onClick={prevStep} disabled={isSaving}>
                    <ChevronLeft className="mr-2 h-4 w-4" />
                    Atrás
                  </Button>
                )}
                {step < 3 ? (
                  <Button className="flex-1 h-12 bg-primary hover:bg-primary/90 rounded-xl font-bold shadow-lg" onClick={nextStep}>
                    Siguiente
                    <ChevronRight className="ml-2 h-4 w-4" />
                  </Button>
                ) : (
                  <Button 
                    className="flex-1 h-12 bg-primary hover:bg-primary/90 rounded-xl font-bold shadow-lg" 
                    onClick={handleComplete}
                    disabled={isSaving}
                  >
                    {isSaving ? <Loader2 className="animate-spin h-5 w-5" /> : "Lanzar Mi Puesto"}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}