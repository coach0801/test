
"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, useUser } from '@/firebase';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  GoogleAuthProvider, 
  signInWithPopup 
} from 'firebase/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Navbar } from '@/components/navbar';
import { Store, Loader2, Mail, Lock, Chrome } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Separator } from '@/components/ui/separator';

export default function AuthPage() {
  const router = useRouter();
  const { auth } = useAuth ? { auth: useAuth() } : { auth: null };
  const { user, isUserLoading } = useUser();
  const { toast } = useToast();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (user && !isUserLoading) {
      router.push('/onboarding');
    }
  }, [user, isUserLoading, router]);

  const handleGoogleSignIn = async () => {
    if (!auth) return;
    setIsLoading(true);
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
      toast({ title: "Bienvenido", description: "Has iniciado sesión con Google con éxito." });
    } catch (error: any) {
      toast({ 
        variant: "destructive", 
        title: "Error con Google", 
        description: error.message 
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) return;
    setIsLoading(true);
    try {
      await createUserWithEmailAndPassword(auth, email, password);
      toast({ title: "Cuenta creada", description: "Bienvenido a Street Vendor Hub." });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Error en registro", description: error.message });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) return;
    setIsLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      toast({ title: "Sesión iniciada", description: "Hola de nuevo." });
    } catch (error: any) {
      toast({ variant: "destructive", title: "Error al ingresar", description: error.message });
    } finally {
      setIsLoading(false);
    }
  };

  if (isUserLoading) {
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
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="bg-primary h-16 w-16 rounded-3xl flex items-center justify-center mx-auto mb-4 shadow-lg rotate-3">
              <Store className="h-8 w-8 text-white" />
            </div>
            <h1 className="text-3xl font-black font-headline tracking-tighter uppercase">Área de Vendedores</h1>
            <p className="text-muted-foreground mt-2 font-medium">Gestiona tu puesto digital desde hoy.</p>
          </div>

          <Tabs defaultValue="login" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-4 bg-white border h-12 rounded-xl p-1">
              <TabsTrigger value="login" className="rounded-lg data-[state=active]:bg-primary data-[state=active]:text-white transition-all font-bold">Ingresar</TabsTrigger>
              <TabsTrigger value="register" className="rounded-lg data-[state=active]:bg-primary data-[state=active]:text-white transition-all font-bold">Registrarse</TabsTrigger>
            </TabsList>

            <TabsContent value="login">
              <Card className="border-none shadow-xl rounded-3xl overflow-hidden">
                <CardHeader>
                  <CardTitle className="text-xl">¡Qué bueno verte!</CardTitle>
                  <CardDescription>Ingresa para administrar tu negocio.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Button 
                    variant="outline" 
                    className="w-full h-12 rounded-xl border-slate-200 font-bold flex items-center justify-center gap-2 hover:bg-slate-50 transition-all"
                    onClick={handleGoogleSignIn}
                    disabled={isLoading}
                  >
                    <Chrome className="h-5 w-5 text-red-500" />
                    Continuar con Google
                  </Button>
                  
                  <div className="flex items-center gap-2">
                    <Separator className="flex-1" />
                    <span className="text-[10px] text-muted-foreground font-black uppercase tracking-widest">o con tu email</span>
                    <Separator className="flex-1" />
                  </div>

                  <form onSubmit={handleSignIn} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="login-email">Email</Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input id="login-email" type="email" placeholder="tu@email.com" className="pl-10 h-12 rounded-xl" value={email} onChange={(e) => setEmail(e.target.value)} required />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="login-password">Contraseña</Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input id="login-password" type="password" className="pl-10 h-12 rounded-xl" value={password} onChange={(e) => setPassword(e.target.value)} required />
                      </div>
                    </div>
                    <Button type="submit" className="w-full h-12 bg-primary hover:bg-primary/90 rounded-xl font-bold text-lg" disabled={isLoading}>
                      {isLoading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : "Iniciar Sesión"}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="register">
              <Card className="border-none shadow-xl rounded-3xl overflow-hidden">
                <CardHeader>
                  <CardTitle className="text-xl">Crea tu Cuenta</CardTitle>
                  <CardDescription>Únete a la red de vendedores digitales.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Button 
                    variant="outline" 
                    className="w-full h-12 rounded-xl border-slate-200 font-bold flex items-center justify-center gap-2 hover:bg-slate-50 transition-all"
                    onClick={handleGoogleSignIn}
                    disabled={isLoading}
                  >
                    <Chrome className="h-5 w-5 text-red-500" />
                    Registrarse con Google
                  </Button>

                  <div className="flex items-center gap-2">
                    <Separator className="flex-1" />
                    <span className="text-[10px] text-muted-foreground font-black uppercase tracking-widest">o crea una cuenta</span>
                    <Separator className="flex-1" />
                  </div>

                  <form onSubmit={handleSignUp} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="reg-email">Email</Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input id="reg-email" type="email" placeholder="tu@email.com" className="pl-10 h-12 rounded-xl" value={email} onChange={(e) => setEmail(e.target.value)} required />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="reg-password">Contraseña</Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input id="reg-password" type="password" placeholder="Mínimo 6 caracteres" className="pl-10 h-12 rounded-xl" value={password} onChange={(e) => setPassword(e.target.value)} required />
                      </div>
                    </div>
                    <Button type="submit" className="w-full h-12 bg-primary hover:bg-primary/90 rounded-xl font-bold text-lg" disabled={isLoading}>
                      {isLoading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : "Crear Mi Cuenta"}
                    </Button>
                  </form>
                </CardContent>
                <CardFooter>
                  <p className="text-xs text-center text-muted-foreground px-4 w-full">
                    Al registrarte, aceptas nuestros términos de servicio y política de privacidad.
                  </p>
                </CardFooter>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
}
