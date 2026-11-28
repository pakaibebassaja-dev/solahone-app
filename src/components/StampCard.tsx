"use client";

import React from "react";
import { Award, Check, Scissors, Sparkles } from "lucide-react";

interface StampCardProps {
  customerName: string;
  shopName: string;
  stamps: number;
  stampTarget: number;
  rewardsClaimed?: number;
  compact?: boolean;
}

export function StampCard({
  customerName,
  shopName,
  stamps,
  stampTarget,
  rewardsClaimed = 0,
  compact = false,
}: StampCardProps) {
  const safeTarget = Math.max(1, stampTarget);
  const isFull = stamps >= safeTarget;
  const remaining = Math.max(0, safeTarget - stamps);
  const progressPct = Math.min(100, Math.round((stamps / safeTarget) * 100));

  const slots = Array.from({ length: safeTarget }, (_, idx) => idx + 1);

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border transition-all ${
        isFull
          ? "border-emerald-500/60 bg-gradient-to-br from-[#18181B] via-[#1F2421] to-[#112A22] text-white shadow-elevated"
          : "border-zinc-800 bg-gradient-to-br from-[#18181B] via-[#222227] to-[#2B241D] text-white shadow-card"
      } ${compact ? "p-4" : "p-5 sm:p-6"}`}
    >
      {/* Subtle decorative corner glow */}
      <div
        className={`pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full blur-2xl ${
          isFull ? "bg-emerald-500/25" : "bg-amber-600/20"
        }`}
      />

      <div className="relative flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-400">
            Kartu Stempel Digital • {shopName}
          </p>
          <h3 className="mt-1 font-serif text-xl font-bold tracking-tight text-white">
            {customerName}
          </h3>
        </div>

        <div className="flex flex-col items-end gap-1">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
              isFull
                ? "bg-emerald-500 text-zinc-950"
                : "bg-zinc-800 text-amber-300 ring-1 ring-amber-500/30"
            }`}
          >
            {isFull ? (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                Berhak Gratis Potong!
              </>
            ) : (
              <>
                <Scissors className="h-3.5 w-3.5" />
                {stamps}/{safeTarget} Stempel
              </>
            )}
          </span>
          {rewardsClaimed > 0 && (
            <span className="text-[11px] text-zinc-400">
              Sudah klaim {rewardsClaimed}x hadiah
            </span>
          )}
        </div>
      </div>

      {/* Stamp Grid */}
      <div
        className={`relative mt-5 grid gap-2.5 ${
          safeTarget <= 5
            ? "grid-cols-5"
            : safeTarget === 6
              ? "grid-cols-3 sm:grid-cols-6"
              : safeTarget <= 8
                ? "grid-cols-4"
                : "grid-cols-5"
        }`}
      >
        {slots.map((slotNum) => {
          const filled = slotNum <= stamps;
          const isRewardSlot = slotNum === safeTarget;

          return (
            <div
              key={slotNum}
              className={`flex flex-col items-center justify-center rounded-xl border transition-all ${
                compact ? "h-14" : "h-16 sm:h-[70px]"
              } ${
                filled
                  ? isFull
                    ? "border-emerald-400 bg-emerald-500/20 text-emerald-300 shadow-inner"
                    : "border-amber-500 bg-amber-600/25 text-amber-300"
                  : isRewardSlot
                    ? "border-dashed border-amber-400/60 bg-zinc-900/60 text-amber-400/80"
                    : "border-dashed border-zinc-700 bg-zinc-900/50 text-zinc-500"
              }`}
            >
              {filled ? (
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full ${
                    isFull ? "bg-emerald-500 text-zinc-950" : "bg-amber-600 text-white"
                  }`}
                >
                  {isRewardSlot ? (
                    <Award className="h-4 w-4" />
                  ) : (
                    <Check className="h-4 w-4 stroke-[2.75]" />
                  )}
                </div>
              ) : isRewardSlot ? (
                <>
                  <Award className="h-4 w-4" />
                  <span className="mt-1 text-[10px] font-bold uppercase tracking-wider">
                    Gratis
                  </span>
                </>
              ) : (
                <span className="text-xs font-semibold">#{slotNum}</span>
              )}
            </div>
          );
        })}
      </div>

      {/* Progress Footer */}
      <div className="relative mt-4 flex items-center justify-between gap-4">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-800">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isFull ? "bg-emerald-500" : "bg-amber-600"
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <p className="shrink-0 text-xs font-medium text-zinc-300">
          {isFull
            ? "Target tercapai! Tunjukkan ke kasir."
            : `${remaining} kunjungan lagi menuju potong gratis`}
        </p>
      </div>
    </div>
  );
}
