"use client";

import { useState, useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Download, Printer } from 'lucide-react';

interface QRCodeGeneratorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vendorId: string;
  branchId: string;
  branchName: string;
  vendorName: string;
}

export function QRCodeGenerator({
  open,
  onOpenChange,
  vendorId,
  branchId,
  branchName,
  vendorName,
}: QRCodeGeneratorProps) {
  const [tableCount, setTableCount] = useState(1);
  const printRef = useRef<HTMLDivElement>(null);

  const getQRUrl = (table: number) => {
    const base = typeof window !== 'undefined' ? window.location.origin : '';
    return `${base}/vendors/detail?id=${vendorId}&branch=${branchId}&table=${table}`;
  };

  const handlePrint = () => {
    const printContent = printRef.current;
    if (!printContent) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>QR Codes - ${vendorName}</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { font-family: system-ui, -apple-system, sans-serif; }
            .page { display: grid; grid-template-columns: repeat(2, 1fr); gap: 24px; padding: 24px; }
            .card {
              border: 2px solid #e2e8f0;
              border-radius: 16px;
              padding: 24px;
              text-align: center;
              page-break-inside: avoid;
            }
            .card h2 { font-size: 18px; font-weight: 800; margin-bottom: 4px; }
            .card p { font-size: 12px; color: #64748b; margin-bottom: 16px; }
            .card .table-num { font-size: 24px; font-weight: 900; color: #ea580c; margin-top: 12px; }
            .card .scan-text { font-size: 14px; font-weight: 700; margin-top: 8px; color: #334155; }
            svg { display: block; margin: 0 auto; }
            @media print {
              .page { padding: 12px; gap: 16px; }
            }
          </style>
        </head>
        <body>
          ${printContent.innerHTML}
          <script>window.onload = function() { window.print(); window.close(); }<\/script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-black">Kit QR - {branchName}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label className="font-bold">Número de mesas / puntos</Label>
            <Input
              type="number"
              min={1}
              max={50}
              value={tableCount}
              onChange={(e) => setTableCount(Math.min(50, Math.max(1, parseInt(e.target.value) || 1)))}
              className="h-11 rounded-xl"
            />
          </div>

          {/* Preview */}
          <div className="border rounded-2xl p-4 bg-slate-50 max-h-64 overflow-y-auto">
            <div className="grid grid-cols-2 gap-4">
              {Array.from({ length: Math.min(tableCount, 4) }, (_, i) => (
                <div key={i} className="bg-white rounded-xl p-4 text-center border">
                  <p className="text-[10px] font-bold text-slate-500 uppercase mb-2">{vendorName}</p>
                  <QRCodeSVG
                    value={getQRUrl(i + 1)}
                    size={100}
                    level="M"
                    className="mx-auto"
                  />
                  <p className="text-lg font-black text-primary mt-2">Mesa {i + 1}</p>
                  <p className="text-[10px] text-slate-500 font-bold">Escanea para ordenar</p>
                </div>
              ))}
            </div>
            {tableCount > 4 && (
              <p className="text-center text-xs text-slate-400 mt-3 font-medium">
                +{tableCount - 4} más en el PDF
              </p>
            )}
          </div>

          <Button onClick={handlePrint} className="w-full h-12 rounded-xl font-bold">
            <Printer className="mr-2 h-5 w-5" />
            Imprimir / Descargar PDF ({tableCount} {tableCount === 1 ? 'código' : 'códigos'})
          </Button>
        </div>

        {/* Hidden print content */}
        <div ref={printRef} className="hidden">
          <div className="page">
            {Array.from({ length: tableCount }, (_, i) => (
              <div key={i} className="card">
                <h2>{vendorName}</h2>
                <p>{branchName}</p>
                <QRCodeSVG
                  value={getQRUrl(i + 1)}
                  size={160}
                  level="M"
                />
                <div className="table-num">Mesa {i + 1}</div>
                <div className="scan-text">Escanea para ordenar</div>
              </div>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
