import type { ReactNode } from "react";

export interface KpiCardProps {
  title: string;
  value: string | number;
  growth?: string;
  growthUp?: boolean;
  icon?: ReactNode;
  className?: string;
}

export function KpiCard({
  title,
  value,
  growth,
  growthUp = true,
  icon,
  className = "",
}: KpiCardProps) {
  return (
    <div
      className={`rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md ${className}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <p className="mt-1 text-2xl font-bold text-gray-900">{value}</p>
          {growth != null && (
            <p
              className={`mt-1 text-sm font-medium ${growthUp ? "text-green-600" : "text-red-600"}`}
            >
              {growthUp ? "↑" : "↓"} {growth}
            </p>
          )}
        </div>
        {icon && (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-green-50 text-green-600">
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}
