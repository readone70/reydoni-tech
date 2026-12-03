const STYLES: Record<string, string> = {
  PENDING: "bg-amber-400/15 text-amber-300",
  PROCESSING: "bg-fresh/20 text-blue-300",
  SHIPPED: "bg-violet-400/15 text-violet-300",
  DELIVERED: "bg-lime/15 text-lime",
  CANCELLED: "bg-white/10 text-white/50",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`chip ${STYLES[status] ?? "bg-white/10 text-white"}`}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {status.charAt(0) + status.slice(1).toLowerCase()}
    </span>
  );
}

export function PaidBadge({ paid }: { paid: boolean }) {
  return paid ? (
    <span className="chip bg-lime/15 text-lime">Paid</span>
  ) : (
    <span className="chip bg-white/10 text-white/60">Unpaid</span>
  );
}
