"use client";

import { StoreSelect } from "@/components/store-select";

const COLORS = ["#10B981", "#34D399", "#0EA5E9", "#2563EB", "#8B5CF6", "#A78BFA", "#EC4899", "#EF4444", "#F59E0B", "#F8FAFC", "#111827", "#000000"];

export function StoreColorPicker({ value, onChange, label }: { value: string; onChange: (value: string) => void; label: string }) {
  const colors = [...new Set([value, ...COLORS])];
  return (
    <StoreSelect
      value={value}
      onChange={(event) => onChange(event.target.value)}
      aria-label={label}
      className="store-color-picker"
      compact
      icon={<span className="store-color-dot" style={{ backgroundColor: value }} />}
    >
      {colors.map((color) => <option key={color} value={color}>{color}</option>)}
    </StoreSelect>
  );
}
