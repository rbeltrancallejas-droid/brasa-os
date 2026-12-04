import { cn } from "@/lib/utils";

export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <svg viewBox="0 0 64 64" className="size-9 shrink-0" aria-hidden="true">
        <rect width="64" height="64" rx="14" className="fill-ember" />
        <path
          d="M33 8c2 9-9 13-9 25 0 3 1 6 3 8-1-6 2-9 5-12 0 6 6 8 6 15 0 2-.5 4-1.5 5.5C42 46 45 41 45 35c0-8-5-12-7-16-1.5-3-2-6-5-11z"
          className="fill-primary"
        />
        <path
          d="M32 56c-6 0-10-4-10-9 0-4 3-6 4.5-9 1 3 3 4 3 4s0-6 4-9c0 5 6 8 6 14 0 5-3 9-7.5 9z"
          className="fill-warning"
        />
      </svg>
      {!compact && (
        <span className="font-display text-xl font-extrabold tracking-tight">
          Brasa<span className="text-primary">OS</span>
        </span>
      )}
    </span>
  );
}
