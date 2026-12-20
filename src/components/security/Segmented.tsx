"use client";
import type { ReactNode } from "react";
import { Eyebrow } from "@/components/ui";

export type SegTone = "good" | "bad" | "neutral";
export function Segmented<T extends string>({ label, value, options, onChange }: {
  label: string;
  value: T | undefined;
  options: { v: T; label: string; tone: SegTone }[];
  onChange: (v: T) => void;
}) {
  const onCls: Record<SegTone, string> = {
    good: "bg-brand text-white",
    bad: "bg-risk-yellow-bg text-risk-yellow",
    neutral: "bg-navy/[0.08] text-navy",
  };
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex shrink-0 rounded-btn border-[1.5px] border-[#C3CDE3] bg-surface p-0.5">
      {options.map((o) => {
        const on = value === o.v;
        return (
          <button key={o.v} type="button" role="radio" aria-checked={on} onClick={() => onChange(o.v)}
            className={`h-8 rounded-[8px] px-3 text-small font-semibold transition-colors ${on ? onCls[o.tone] : "text-text-2 hover:text-navy"}`}>
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function SectionHead({ id, eyebrow, title, description, right }: { id?: string; eyebrow: string; title: string; description?: string; right?: ReactNode }) {
  return (
    <div id={id} className="flex scroll-mt-24 flex-wrap items-end justify-between gap-3">
      <div>
        <Eyebrow>{eyebrow}</Eyebrow>
        <h2 className="mt-1 text-[22px] font-bold text-navy">{title}</h2>
        {description && <p className="mt-1 max-w-[70ch] text-small text-text-2">{description}</p>}
      </div>
      {right}
    </div>
  );
}
