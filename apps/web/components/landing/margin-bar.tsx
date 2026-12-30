"use client";

import { m } from "motion/react";
import { ease } from "./motion";

export function MarginBar({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex h-[50px] items-center justify-between overflow-hidden rounded-card bg-black/35 pe-4 text-base font-medium text-white shadow-2xl shadow-black/20 backdrop-blur-[20px]">
      <m.div
        className="flex h-full items-center justify-between rounded-e-card bg-white/25 ps-4 pe-2"
        initial={{ width: "0%" }}
        whileInView={{ width: `${value}%` }}
        viewport={{ once: true }}
        transition={{ duration: 1.1, delay: 0.2, ease }}
      >
        <span className="whitespace-nowrap">{label}</span>
        <span aria-hidden className="h-[18px] w-0.5 shrink-0 rounded-full bg-white" />
      </m.div>
      <span className="tabular-nums">{value}%</span>
    </div>
  );
}
