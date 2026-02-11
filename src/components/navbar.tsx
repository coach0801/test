
"use client";

import Link from 'next/link';
import { Store, User, LogIn, Menu, LogOut, LayoutDashboard } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useUser, useAuth } from '@/firebase';
import { signOut } from 'firebase/auth';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from '@/components/ui/dropdown-menu';
import { useToast } from '@/hooks/use-toast';

export function Navbar() {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const { toast } = useToast();

  const handleLogout = async () => {
    if (!auth) return;
    await signOut(auth);
    toast({ title: "Sesión cerrada", description: "Vuelve pronto." });
  };

  return (
    <nav className="border-b bg-white/80 backdrop-blur-md sticky top-0 z-50">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 group">
          <div className="bg-primary p-2 rounded-lg text-white group-hover:bg-primary/90 transition-colors shadow-sm">
            <Store className="h-5 w-5" />
          </div>
          <span className="font-headline font-bold text-xl tracking-tighter uppercase">
            StreetVendor<span className="text-primary">Hub</span>
          </span>
        </Link>

        <div className="hidden md:flex items-center gap-4">
          <Link href="/vendors" className="text-sm font-bold text-slate-600 hover:text-primary transition-colors">
            Explorar
          </Link>
          
          <div className="h-4 w-px bg-slate-200 mx-2" />

          {isUserLoading ? (
            <div className="h-8 w-8 rounded-full bg-slate-100 animate-pulse" />
          ) : user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="rounded-xl flex items-center gap-2 px-3 border border-slate-100">
                  <div className="bg-slate-200 h-6 w-6 rounded-full flex items-center justify-center">
                    <User className="h-3 w-3" />
                  </div>
                  <span className="text-sm font-bold truncate max-w-[120px]">{user.email}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 rounded-xl shadow-xl p-2 border-slate-100">
                <DropdownMenuItem asChild className="rounded-lg h-10">
                  <Link href="/dashboard" className="flex items-center gap-2 cursor-pointer">
                    <LayoutDashboard className="h-4 w-4" /> Mi Panel
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="rounded-lg h-10 text-destructive focus:text-destructive cursor-pointer">
                  <LogOut className="h-4 w-4 mr-2" /> Cerrar Sesión
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" asChild className="rounded-xl font-bold">
                <Link href="/auth">Entrar</Link>
              </Button>
              <Button size="sm" className="bg-primary hover:bg-primary/90 rounded-xl font-bold" asChild>
                <Link href="/auth">Ser Vendedor</Link>
              </Button>
            </div>
          )}
        </div>

        <div className="md:hidden">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="rounded-xl">
                <Menu className="h-5 w-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 rounded-xl shadow-xl p-2 mt-2 border-slate-100">
              <DropdownMenuItem asChild className="h-10">
                <Link href="/vendors">Encontrar Vendedores</Link>
              </DropdownMenuItem>
              {!user && (
                <DropdownMenuItem asChild className="h-10 font-bold text-primary">
                  <Link href="/auth">Registrar Mi Puesto</Link>
                </DropdownMenuItem>
              )}
              {user && (
                <>
                  <DropdownMenuItem asChild className="h-10">
                    <Link href="/dashboard">Panel de Control</Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="h-10 text-destructive font-bold">
                    Cerrar Sesión
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </nav>
  );
}
