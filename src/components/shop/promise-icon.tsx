import { BadgePercent, Banknote, Clock, Headphones, PackageSearch, RotateCcw, ShieldCheck, Truck, type LucideProps } from "lucide-react";
import type { PromiseIcon as PromiseIconName } from "@/lib/site-content";

const ICONS: Record<PromiseIconName, React.ComponentType<LucideProps>> = {
  truck: Truck,
  banknote: Banknote,
  "package-search": PackageSearch,
  "shield-check": ShieldCheck,
  "rotate-ccw": RotateCcw,
  headphones: Headphones,
  "badge-percent": BadgePercent,
  clock: Clock,
};

export function PromiseIcon({ name, ...props }: { name: PromiseIconName } & LucideProps) {
  const Icon = ICONS[name] ?? Truck;
  return <Icon {...props} />;
}
