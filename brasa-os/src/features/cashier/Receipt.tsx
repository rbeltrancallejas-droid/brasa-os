import type { ReactNode } from "react";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

/** 80 mm thermal layout; the browser's print dialog also saves it as PDF. */
export function Receipt({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="space-y-3">
      <div className="print-area num mx-auto w-full max-w-[80mm] rounded-md border bg-card p-4 text-xs leading-relaxed">
        <p className="text-center text-sm font-bold">BrasaOS</p>
        <p className="mb-2 text-center">{title}</p>
        {children}
      </div>
      <Button variant="outline" className="h-12 w-full" onClick={() => window.print()}>
        <Printer /> Imprimir o guardar PDF
      </Button>
    </div>
  );
}

export function Row({ label, value, bold = false }: { label: string; value: string; bold?: boolean }) {
  return (
    <p className={`flex justify-between gap-3 ${bold ? "font-bold" : ""}`}>
      <span>{label}</span>
      <span>{value}</span>
    </p>
  );
}

export const Rule = () => <hr className="my-2 border-dashed border-current/40" />;
