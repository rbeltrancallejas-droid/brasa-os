import { Delete } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;

/**
 * Touch PIN pad (4 to 6 digits). `onTry` is called from the 4th digit on and returns true
 * when the PIN is accepted, so a valid PIN signs in without pressing anything else.
 */
export function PinPad({
  onTry,
  listenKeyboard = true,
}: {
  onTry: (pin: string) => boolean | Promise<boolean>;
  listenKeyboard?: boolean;
}) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);
  const [pending, setPending] = useState(false);
  const pinRef = useRef("");
  const tryRef = useRef(onTry);
  tryRef.current = onTry;

  const update = useCallback((value: string) => {
    pinRef.current = value;
    setPin(value);
  }, []);

  const push = useCallback(
    async (digit: string) => {
      if (pending) return;
      setError(false);
      const next = (pinRef.current + digit).slice(0, 6);
      update(next);
      if (next.length >= 4) {
        setPending(true);
        try {
          if (await tryRef.current(next)) {
            update("");
            return;
          }
        } finally {
          setPending(false);
        }
      }
      if (next.length === 6) {
        setError(true);
        return update("");
      }
    },
    [pending, update],
  );

  const back = useCallback(() => update(pinRef.current.slice(0, -1)), [update]);

  const submit = useCallback(async () => {
    if (pending) return;
    const current = pinRef.current;
    if (current.length < 4) {
      setError(true);
      update("");
      return;
    }
    setPending(true);
    try {
      if (!(await tryRef.current(current))) setError(true);
    } finally {
      setPending(false);
      update("");
    }
  }, [pending, update]);

  useEffect(() => {
    if (!listenKeyboard) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (/^\d$/.test(e.key)) void push(e.key);
      else if (e.key === "Backspace") back();
      else if (e.key === "Enter") void submit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [listenKeyboard, push, back, submit]);

  const key = "touch h-16 rounded-xl border bg-card text-2xl font-semibold num shadow-xs transition-colors hover:bg-accent active:bg-primary active:text-primary-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";

  return (
    <div className="mx-auto w-full max-w-xs">
      <div className="mb-2 flex h-10 items-center justify-center gap-3" aria-label={`PIN: ${pin.length} dígitos`}>
        {Array.from({ length: 6 }, (_, i) => (
          <span
            key={i}
            className={cn(
              "size-3.5 rounded-full border-2 transition-colors",
              i < pin.length ? "border-primary bg-primary" : i < 4 ? "border-input" : "border-border",
            )}
          />
        ))}
      </div>
      <p role="alert" className={cn("mb-3 h-5 text-center text-sm font-medium text-danger", !error && "invisible")}>
        PIN incorrecto. Intenta de nuevo.
      </p>
      <div className="grid grid-cols-3 gap-3">
        {KEYS.map((k) => (
          <button key={k} type="button" className={key} disabled={pending} onClick={() => void push(k)}>
            {k}
          </button>
        ))}
        <button type="button" className={cn(key, "text-base")} disabled={pending} onClick={back} aria-label="Borrar">
          <Delete className="mx-auto size-6" />
        </button>
        <button type="button" className={key} disabled={pending} onClick={() => void push("0")}>
          0
        </button>
        <button type="button" className={cn(key, "bg-primary text-base text-primary-foreground hover:bg-primary/90")} disabled={pending} onClick={() => void submit()}>
          Entrar
        </button>
      </div>
    </div>
  );
}
