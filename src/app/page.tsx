
import Image from 'next/image';
import Link from 'next/link';
import { Navbar } from '@/components/navbar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MapPin, QrCode, Star, Utensils, Smartphone, Zap } from 'lucide-react';

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      
      <main className="flex-grow">
        {/* Hero Section */}
        <section className="relative h-[500px] flex items-center overflow-hidden">
          <div className="absolute inset-0 z-0">
            <Image
              src="https://picsum.photos/seed/street-hero/1200/800"
              alt="Street Vendor Hub Hero"
              fill
              className="object-cover brightness-[0.5]"
              priority
              data-ai-hint="street market"
            />
          </div>
          <div className="container mx-auto px-4 relative z-10 text-white text-center">
            <div className="max-w-3xl mx-auto">
              <h1 className="font-headline text-5xl md:text-7xl font-black mb-6 leading-none tracking-tighter">
                SABORES REALES <br/><span className="text-primary">CERCA DE TI</span>
              </h1>
              <p className="text-xl text-blue-50 mb-10 max-w-xl mx-auto leading-relaxed">
                Descubre los mejores puestos de comida callejera, escanea el código y ordena al instante.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button size="lg" className="bg-primary hover:bg-primary/90 text-white text-xl h-16 px-10 rounded-2xl shadow-xl font-black" asChild>
                  <Link href="/vendors">VER VENDEDORES</Link>
                </Button>
                <Button size="lg" variant="outline" className="bg-white/10 backdrop-blur-md border-white/30 text-white hover:bg-white/20 text-xl h-16 px-10 rounded-2xl font-bold" asChild>
                  <Link href="/vendors">EXPLORAR MAPA</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Quick Steps */}
        <section className="py-20 bg-white">
          <div className="container mx-auto px-4">
            <div className="grid md:grid-cols-3 gap-12 text-center">
              {[
                {
                  icon: <MapPin className="h-10 w-10 text-primary" />,
                  title: "Encuentra",
                  desc: "Ubica los puestos más cercanos en tiempo real."
                },
                {
                  icon: <QrCode className="h-10 w-10 text-primary" />,
                  title: "Escanea",
                  desc: "Usa tu cámara para abrir el menú digital del puesto."
                },
                {
                  icon: <Utensils className="h-10 w-10 text-primary" />,
                  title: "Disfruta",
                  desc: "Ordena, paga y retira tu comida sin filas."
                }
              ].map((step, i) => (
                <div key={i} className="flex flex-col items-center">
                  <div className="bg-secondary h-24 w-24 rounded-[2rem] flex items-center justify-center mb-6 shadow-sm">
                    {step.icon}
                  </div>
                  <h3 className="text-2xl font-black mb-2 tracking-tight">{step.title}</h3>
                  <p className="text-muted-foreground max-w-xs">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Demo Experience Section */}
        <section className="py-20 bg-secondary/50">
          <div className="container mx-auto px-4">
            <div className="bg-white rounded-[3rem] overflow-hidden shadow-2xl flex flex-col md:flex-row items-center border border-primary/10">
              <div className="flex-1 p-12 lg:p-20">
                <Badge className="bg-accent text-white mb-6 px-4 py-1 text-sm font-bold rounded-lg">PROBADO POR EL BARRIO</Badge>
                <h2 className="text-4xl lg:text-5xl font-black font-headline mb-6 leading-tight tracking-tighter">
                  Digitaliza tu puesto en <span className="text-primary underline">5 minutos</span>.
                </h2>
                <p className="text-lg text-muted-foreground mb-10 leading-relaxed">
                  Ideal para taquerías, carritos de hot-dogs, ventas de elotes y más. Tus clientes escanean, eligen y tú recibes la orden en tu celular.
                </p>
                <div className="space-y-4 mb-10">
                  <div className="flex items-center gap-3 font-bold">
                    <Zap className="h-5 w-5 text-primary" /> Menú Digital Editable
                  </div>
                  <div className="flex items-center gap-3 font-bold">
                    <Zap className="h-5 w-5 text-primary" /> Códigos QR Personalizados
                  </div>
                  <div className="flex items-center gap-3 font-bold">
                    <Zap className="h-5 w-5 text-primary" /> Control de Inventario
                  </div>
                </div>
                <Button size="lg" className="rounded-2xl h-14 px-8 text-lg font-black" asChild>
                  <Link href="/onboarding">CREAR MI PUESTO GRATIS</Link>
                </Button>
              </div>
              <div className="flex-1 relative aspect-square w-full md:w-auto h-full">
                <Image
                  src="https://picsum.photos/seed/mobile-menu/800/800"
                  alt="Interface Demo"
                  fill
                  className="object-cover"
                  data-ai-hint="phone interface street food"
                />
                <div className="absolute inset-0 bg-gradient-to-l from-white/20 to-transparent md:block hidden" />
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-slate-900 text-white py-20">
        <div className="container mx-auto px-4 text-center">
          <div className="flex items-center justify-center gap-2 mb-8">
            <div className="bg-primary p-2 rounded-xl">
              <Utensils className="h-6 w-6 text-white" />
            </div>
            <span className="font-headline font-black text-2xl tracking-tighter">
              STREET VENDOR <span className="text-primary">HUB</span>
            </span>
          </div>
          <p className="text-slate-400 max-w-md mx-auto mb-10">
            Empoderando a los emprendedores de la calle con herramientas digitales modernas.
          </p>
          <div className="pt-10 border-t border-slate-800 text-sm text-slate-500">
            © 2025 Street Vendor Hub. Hecho para el barrio.
          </div>
        </div>
      </footer>
    </div>
  );
}
