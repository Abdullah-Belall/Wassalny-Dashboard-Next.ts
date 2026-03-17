"use client";

import type { ReactNode } from "react";

export interface TabItem {
  id: string;
  label: string;
  content?: ReactNode;
  badge?: number;
}

export interface TabsProps {
  tabs: TabItem[];
  activeId: string;
  onTabChange: (id: string) => void;
  className?: string;
}

export function Tabs({ tabs, activeId, onTabChange, className = "" }: TabsProps) {
  return (
    <div className={`flex gap-1 rounded-lg bg-gray-100 p-1 ${className}`}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => onTabChange(tab.id)}
          className={`flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors ${
            activeId === tab.id
              ? "bg-white text-gray-900 shadow-sm"
              : "text-gray-600 hover:bg-gray-200/60"
          }`}
        >
          {tab.label}
          {tab.badge != null && tab.badge > 0 && (
            <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-500 px-1.5 text-xs font-medium text-white">
              {tab.badge}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
