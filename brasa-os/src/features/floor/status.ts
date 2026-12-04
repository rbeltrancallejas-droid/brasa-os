import type { TableStatus } from "@/features/core/types";

export const TABLE_STATUS: Record<TableStatus, { label: string; card: string; dot: string }> = {
  LIBRE: { label: "Libre", card: "border-success/60 bg-success/10", dot: "bg-success" },
  OCUPADA: { label: "Ocupada", card: "border-primary/60 bg-primary/10", dot: "bg-primary" },
  ESPERANDO_ORDEN: { label: "Esperando orden", card: "border-warning bg-warning/20", dot: "bg-warning" },
  COMIENDO: { label: "Comiendo", card: "border-info/60 bg-info/10", dot: "bg-info" },
  ESPERANDO_CUENTA: { label: "Esperando cuenta", card: "border-crimson/70 bg-crimson/10", dot: "bg-crimson" },
  POR_LIMPIAR: { label: "Por limpiar", card: "border-input bg-muted", dot: "bg-muted-foreground" },
  RESERVADA: { label: "Reservada", card: "border-reserved/60 bg-reserved/10", dot: "bg-reserved" },
};
