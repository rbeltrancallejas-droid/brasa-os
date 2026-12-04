import { ShieldCheck } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useDomain } from "@/features/core/store";
import { PinPad } from "./PinPad";

/** Asks for an administrator's PIN before a protected action (discounts, courtesies, voids). */
export function AdminPinDialog({
  open, onOpenChange, title, onAuthorized,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  onAuthorized: (adminName: string) => void;
}) {
  const staff = useDomain((d) => d.staff);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheck className="size-5 text-primary" /> {title}
          </DialogTitle>
          <DialogDescription>Requiere el PIN de un administrador.</DialogDescription>
        </DialogHeader>
        <PinPad
          onTry={(pin) => {
            const admin = staff.find((s) => s.role === "ADMIN" && s.pin === pin);
            if (!admin) return false;
            onAuthorized(admin.name);
            onOpenChange(false);
            return true;
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
