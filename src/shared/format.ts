const mxn = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });
export const money = (n: number) => mxn.format(n);

export function elapsed(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

export const clock = (at: number) =>
  new Date(at).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" });

export const uid = () => crypto.randomUUID().slice(0, 8);
