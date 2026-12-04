import { ShieldCheck } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useDomain } from "@/features/core/store";
import { authService } from "@/services/authService";
import { isMockMode } from "@/services/httpClient";
import { PinPad } from "./PinPad";

/** Asks for an administrator's PIN before a protected action (discounts, courtesies, voids). */
export function AdminPinDialog({
  open, onOpenChange, title, onAuthorized,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  onAuthorized: (adminName: string, authorizationToken: string | null) => void;
}) {
  const staff = useDomain((d) => d.staff);
  const [verificationError, setVerificationError] = useState("");

  const verifyPin = async (pin: string) => {
    setVerificationError("");
    try {
      const approval = isMockMode()
        ? {
            adminName: staff.find((member) => member.role === "ADMIN" && member.pin === pin)?.name,
            authorizationToken: null,
          }
        : await authService.verifyAdminPin(pin);
      const { adminName, authorizationToken } = approval;
      if (!adminName) return false;
      onAuthorized(adminName, authorizationToken);
      onOpenChange(false);
      return true;
    } catch (error) {
      setVerificationError(error instanceof Error ? error.message : "No se pudo verificar el PIN.");
      return false;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheck className="size-5 text-primary" /> {title}
          </DialogTitle>
          <DialogDescription>Requiere el PIN de un administrador.</DialogDescription>
        </DialogHeader>
        <PinPad onTry={verifyPin} />
        {verificationError && (
          <p role="alert" className="text-center text-sm font-medium text-danger">
            {verificationError}
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
