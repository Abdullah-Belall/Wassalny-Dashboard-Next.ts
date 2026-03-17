import type { ButtonHTMLAttributes, ReactNode } from "react";

export type ActionButtonVariant = "accept" | "reject" | "view";

export interface ActionButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  variant: ActionButtonVariant;
  children?: ReactNode;
  label?: string;
}

const variantConfig: Record<
  ActionButtonVariant,
  { className: string; defaultLabel: string }
> = {
  accept: {
    className:
      "bg-green-600 text-white hover:bg-green-700 border-green-600 focus:ring-green-500",
    defaultLabel: "قبول",
  },
  reject: {
    className:
      "bg-red-600 text-white hover:bg-red-700 border-red-600 focus:ring-red-500",
    defaultLabel: "رفض",
  },
  view: {
    className:
      "bg-white text-gray-700 border-gray-300 hover:bg-gray-50 focus:ring-gray-400",
    defaultLabel: "عرض",
  },
};

export function ActionButton({
  variant,
  children,
  label,
  className = "",
  disabled,
  ...props
}: ActionButtonProps) {
  const config = variantConfig[variant];
  const text = label ?? children ?? config.defaultLabel;
  return (
    <button
      type="button"
      disabled={disabled}
      className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:opacity-50 ${config.className} ${className}`}
      {...props}
    >
      {text}
    </button>
  );
}
