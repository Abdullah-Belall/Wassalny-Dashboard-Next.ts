export type StatusVariant = "pending" | "confirmed" | "rejected" | "default";

export interface StatusTagProps {
  label: string;
  variant?: StatusVariant;
  className?: string;
}

const variantStyles: Record<
  StatusVariant,
  { bg: string; text: string; dot: string }
> = {
  pending: {
    bg: "bg-amber-100",
    text: "text-amber-800",
    dot: "bg-amber-500",
  },
  confirmed: {
    bg: "bg-green-100",
    text: "text-green-800",
    dot: "bg-green-500",
  },
  rejected: {
    bg: "bg-red-100",
    text: "text-red-800",
    dot: "bg-red-500",
  },
  default: {
    bg: "bg-gray-100",
    text: "text-gray-700",
    dot: "bg-gray-500",
  },
};

export function StatusTag({
  label,
  variant = "default",
  className = "",
}: StatusTagProps) {
  const styles = variantStyles[variant];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${styles.bg} ${styles.text} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${styles.dot}`} />
      {label}
    </span>
  );
}

export function statusToVariant(
  status: string
): "pending" | "confirmed" | "rejected" | "default" {
  const s = status?.toLowerCase();
  if (s === "pending") return "pending";
  if (s === "confirmed") return "confirmed";
  if (s === "rejected") return "rejected";
  return "default";
}
