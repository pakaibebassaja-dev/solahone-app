"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Camera,
  Check,
  Copy,
  Download,
  Image as ImageIcon,
  Loader2,
  Share2,
  Sparkles,
  X,
} from "lucide-react";
import { BusinessSegmentMeta, Service, Staff, Store } from "@/types/barberpulse";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

type LightPreset = "clean_bright" | "moody_luxury" | "glossy_shine";

interface PhotoSlot {
  label: string;
  file: File | null;
  preview: string | null;
}

interface SocialMediaStudioProps {
  store: Store;
  meta: BusinessSegmentMeta;
  selectedServices: Service[];
  serviceNote: string;
  staffMember: Staff | undefined;
  onClose: () => void;
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function getPhotoLabels(businessType: string): [string, string, string] {
  switch (businessType) {
    case "carwash":
      return ["Eksterior", "Interior", "Detail"];
    case "bengkel":
      return ["Before", "Part", "After"];
    default: // barbershop & salon
      return ["Tampak Depan", "Samping", "Belakang"];
  }
}

function buildHashtags(services: Service[], meta: BusinessSegmentMeta, storeName: string): string {
  const serviceHashtags = services
    .flatMap((s) =>
      s.name
        .split(/[\s&+/]+/)
        .filter((w) => w.length > 2)
        .map((w) => `#${w.replace(/\s/g, "")}`)
    )
    .slice(0, 6);

  const categoryHashtags: Record<string, string[]> = {
    barbershop: ["#GentlemanCut", "#SkinFade", "#Barbershop", "#Grooming"],
    salon: ["#SalonCantik", "#Perawatan", "#BeautyTime", "#Salon"],
    carwash: ["#CuciMobil", "#Carwash", "#AutoDetailing", "#KendaraanBersih"],
    bengkel: ["#ServisBerkala", "#Bengkel", "#GantiOli", "#PerawatanKendaraan"],
  };

  const baseHashtags = categoryHashtags[meta.type] ?? ["#Layanan"];
  const storeHashtag = `#${storeName.replace(/\s+/g, "")}`;

  const combined = [...serviceHashtags, ...baseHashtags, storeHashtag, "#SolahOne"];
  const seen = new Set<string>();
  const all = combined.filter((h) => { if (seen.has(h)) return false; seen.add(h); return true; });
  return all.join(" ");
}

function buildCaption(
  services: Service[],
  serviceNote: string,
  staffMember: Staff | undefined,
  store: Store,
  meta: BusinessSegmentMeta,
  hashtags: string
): string {
  const serviceList = services.map((s) => `✦ ${s.name}`).join("\n");
  const staffLine = staffMember
    ? `👤 Dikerjakan oleh: ${staffMember.nickname || staffMember.full_name} (${meta.staffLabel})`
    : "";
  const noteLine = serviceNote.trim() ? `📋 Catatan: ${serviceNote.trim()}` : "";

  return [
    `✨ Fresh from ${store.name}!`,
    ``,
    `Layanan yang diambil:`,
    serviceList,
    noteLine,
    staffLine,
    `📍 ${store.name}${store.address ? ` — ${store.address}` : ""}`,
    ``,
    hashtags,
  ]
    .filter(Boolean)
    .join("\n");
}

// Compress image to max 1080px wide, ~200KB
async function compressImage(file: File): Promise<HTMLCanvasElement> {
  return new Promise((resolve) => {
    const img = new window.Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const MAX = 1080;
      let { width, height } = img;
      if (width > MAX) {
        height = Math.round((height * MAX) / width);
        width = MAX;
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(img, 0, 0, width, height);
      URL.revokeObjectURL(url);
      resolve(canvas);
    };
    img.src = url;
  });
}

function applyPreset(ctx: CanvasRenderingContext2D, preset: LightPreset, w: number, h: number) {
  if (preset === "clean_bright") {
    // Bright overlay subtle
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
  } else if (preset === "moody_luxury") {
    // Dark vignette
    const radial = ctx.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, h * 0.9);
    radial.addColorStop(0, "rgba(0,0,0,0)");
    radial.addColorStop(1, "rgba(0,0,0,0.5)");
    ctx.globalAlpha = 1;
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, w, h);
  } else if (preset === "glossy_shine") {
    // Golden diagonal highlight
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "rgba(255,215,0,0)");
    grad.addColorStop(0.4, "rgba(255,215,0,0.12)");
    grad.addColorStop(0.6, "rgba(255,215,0,0.06)");
    grad.addColorStop(1, "rgba(255,215,0,0)");
    ctx.globalAlpha = 1;
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Component
// ─────────────────────────────────────────────────────────────────────────────

export function SocialMediaStudio({
  store,
  meta,
  selectedServices,
  serviceNote,
  staffMember,
  onClose,
}: SocialMediaStudioProps) {
  const [photoSlots, setPhotoSlots] = useState<PhotoSlot[]>(() => {
    const labels = getPhotoLabels(store.business_type);
    return labels.map((label) => ({ label, file: null, preview: null }));
  });

  const [preset, setPreset] = useState<LightPreset>("clean_bright");
  const [captionText, setCaptionText] = useState("");
  const [captionCopied, setCaptionCopied] = useState(false);
  const [colageDataUrl, setColageDataUrl] = useState<string | null>(null);
  const [generatingColage, setGeneratingColage] = useState(false);
  const [sharing, setSharing] = useState(false);

  const fileRefs = [useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null)];

  const hashtags = useMemo(
    () => buildHashtags(selectedServices, meta, store.name),
    [selectedServices, meta, store.name]
  );

  // Auto-generate caption when services or note change
  useEffect(() => {
    const caption = buildCaption(selectedServices, serviceNote, staffMember, store, meta, hashtags);
    setCaptionText(caption);
  }, [selectedServices, serviceNote, staffMember, store, meta, hashtags]);

  const handleFileChange = useCallback(
    (index: number) => (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const preview = URL.createObjectURL(file);
      setPhotoSlots((prev) => {
        const next = [...prev];
        next[index] = { ...next[index], file, preview };
        return next;
      });
      setColageDataUrl(null); // reset collage on new photo
    },
    []
  );

  const removePhoto = useCallback((index: number) => {
    setPhotoSlots((prev) => {
      const next = [...prev];
      if (next[index].preview) URL.revokeObjectURL(next[index].preview!);
      next[index] = { ...next[index], file: null, preview: null };
      return next;
    });
    setColageDataUrl(null);
  }, []);

  const generateCollage = useCallback(async () => {
    const filled = photoSlots.filter((s) => s.file);
    if (filled.length === 0) return;

    setGeneratingColage(true);
    try {
      // Compress all photos
      const canvases = await Promise.all(
        filled.map((s) => compressImage(s.file!))
      );

      // Layout: 1080 wide, stacked horizontally
      const cols = canvases.length;
      const cellW = Math.floor(1080 / cols);
      const cellH = Math.min(...canvases.map((c) => Math.round(c.height * (cellW / c.width))));
      const totalH = cellH + 160; // bottom bar

      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = totalH;
      const ctx = canvas.getContext("2d")!;

      // Dark gold background
      ctx.fillStyle = "#0B0D10";
      ctx.fillRect(0, 0, 1080, totalH);

      // Draw each photo
      canvases.forEach((src, i) => {
        const x = i * cellW;
        ctx.drawImage(src, x, 0, cellW, cellH);
        // Apply light preset per photo
        applyPreset(ctx, preset, cellW, cellH);
        // Reset transform for next
      });

      // Bottom gold bar
      const barGrad = ctx.createLinearGradient(0, cellH, 1080, totalH);
      barGrad.addColorStop(0, "#1a1200");
      barGrad.addColorStop(1, "#0B0D10");
      ctx.fillStyle = barGrad;
      ctx.fillRect(0, cellH, 1080, 160);

      // Gold separator line
      const lineGrad = ctx.createLinearGradient(0, 0, 1080, 0);
      lineGrad.addColorStop(0, "transparent");
      lineGrad.addColorStop(0.3, "#D97706");
      lineGrad.addColorStop(0.7, "#F59E0B");
      lineGrad.addColorStop(1, "transparent");
      ctx.strokeStyle = lineGrad;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, cellH);
      ctx.lineTo(1080, cellH);
      ctx.stroke();

      // Store name
      ctx.font = "bold 36px serif";
      ctx.fillStyle = "#F59E0B";
      ctx.textAlign = "left";
      ctx.fillText(store.name, 32, cellH + 52);

      // Service list
      const serviceText = filled.length > 0
        ? selectedServices.map((s) => s.name).join("  •  ")
        : meta.serviceLabel;
      ctx.font = "500 22px sans-serif";
      ctx.fillStyle = "#D4D4D8";
      ctx.fillText(serviceText.length > 60 ? serviceText.slice(0, 57) + "…" : serviceText, 32, cellH + 86);

      // Staff name
      if (staffMember) {
        ctx.font = "400 18px sans-serif";
        ctx.fillStyle = "#71717A";
        ctx.fillText(
          `${meta.staffLabel}: ${staffMember.nickname || staffMember.full_name}`,
          32,
          cellH + 114
        );
      }

      // Watermark SolahOne (right)
      ctx.font = "600 20px sans-serif";
      ctx.fillStyle = "rgba(245,158,11,0.4)";
      ctx.textAlign = "right";
      ctx.fillText("SolahOne", 1048, cellH + 148);

      setColageDataUrl(canvas.toDataURL("image/jpeg", 0.82));
    } finally {
      setGeneratingColage(false);
    }
  }, [photoSlots, preset, store, selectedServices, meta, staffMember]);

  const copyCaption = useCallback(async () => {
    await navigator.clipboard.writeText(captionText);
    setCaptionCopied(true);
    setTimeout(() => setCaptionCopied(false), 2500);
  }, [captionText]);

  const handleShare = useCallback(async () => {
    setSharing(true);
    try {
      await navigator.clipboard.writeText(captionText);

      if (navigator.share && colageDataUrl) {
        const blob = await fetch(colageDataUrl).then((r) => r.blob());
        const file = new File([blob], `${store.name.replace(/\s+/g, "-")}-konten.jpg`, {
          type: "image/jpeg",
        });
        await navigator.share({ files: [file], title: store.name, text: captionText });
      } else if (navigator.share) {
        await navigator.share({ title: store.name, text: captionText });
      } else {
        alert("Caption telah disalin! Buka Instagram/TikTok lalu tempel caption.");
      }
    } catch {
      // user cancelled or not supported
    } finally {
      setSharing(false);
    }
  }, [captionText, colageDataUrl, store.name]);

  const handleDownload = useCallback(() => {
    if (!colageDataUrl) return;
    const a = document.createElement("a");
    a.href = colageDataUrl;
    a.download = `${store.name.replace(/\s+/g, "-")}-konten.jpg`;
    a.click();
  }, [colageDataUrl, store.name]);

  const presets: { id: LightPreset; label: string; desc: string }[] = [
    { id: "clean_bright", label: "☀️ Clean Bright", desc: "Terang & Bersih" },
    { id: "moody_luxury", label: "🌑 Moody Luxury", desc: "Gelap Elegan" },
    { id: "glossy_shine", label: "✨ Glossy Shine", desc: "Kilau Emas" },
  ];

  const hasPhotos = photoSlots.some((s) => s.file);

  return (
    <div className="mt-4 rounded-2xl border border-amber-500/30 bg-zinc-900/80 p-4 backdrop-blur-sm sm:p-5">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-zinc-700/60 pb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-amber-400" />
          <h3 className="text-sm font-bold text-amber-300">Studio Konten Media Sosial</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1 text-zinc-400 transition hover:bg-zinc-700 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Photo Slots */}
      <div className="mt-4">
        <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400">
          📸 Upload Foto ({photoSlots.map((s) => s.label).join(" / ")})
        </label>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {photoSlots.map((slot, i) => (
            <div key={slot.label} className="relative">
              <input
                ref={fileRefs[i]}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileChange(i)}
                className="hidden"
              />
              {slot.preview ? (
                <div className="relative aspect-square overflow-hidden rounded-xl border border-amber-500/40">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={slot.preview}
                    alt={slot.label}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removePhoto(i)}
                    className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white hover:bg-red-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                  <span className="absolute bottom-1 left-0 right-0 text-center text-[10px] font-bold text-white drop-shadow-md">
                    {slot.label}
                  </span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileRefs[i].current?.click()}
                  className="flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-zinc-600 bg-zinc-800/60 text-zinc-400 transition hover:border-amber-500/60 hover:text-amber-400"
                >
                  <Camera className="h-5 w-5" />
                  <span className="text-[10px] font-bold">{slot.label}</span>
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Light Presets */}
      <div className="mt-4">
        <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400">
          🎨 Preset Cahaya
        </label>
        <div className="mt-2 flex gap-2">
          {presets.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => { setPreset(p.id); setColageDataUrl(null); }}
              className={`flex-1 rounded-xl border py-2 text-center text-[11px] font-bold transition ${
                preset === p.id
                  ? "border-amber-500 bg-amber-500/20 text-amber-300"
                  : "border-zinc-700 bg-zinc-800/60 text-zinc-400 hover:border-zinc-600"
              }`}
            >
              <div>{p.label}</div>
              <div className="text-[10px] font-normal opacity-70">{p.desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Generate Collage Button */}
      {hasPhotos && (
        <button
          type="button"
          onClick={generateCollage}
          disabled={generatingColage}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-amber-500/50 bg-gradient-to-r from-amber-700/40 to-amber-600/40 py-2.5 text-sm font-bold text-amber-300 transition hover:from-amber-700/60 hover:to-amber-600/60 disabled:opacity-60"
        >
          {generatingColage ? (
            <><Loader2 className="h-4 w-4 animate-spin" /> Membuat Kolase...</>
          ) : (
            <><ImageIcon className="h-4 w-4" /> Buat Kolase Mewah</>
          )}
        </button>
      )}

      {/* Collage Preview */}
      {colageDataUrl && (
        <div className="mt-3 overflow-hidden rounded-xl border border-amber-500/30">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={colageDataUrl} alt="Kolase Konten" className="w-full" />
          <div className="flex gap-2 bg-zinc-900/80 p-2">
            <button
              type="button"
              onClick={handleDownload}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-zinc-700 py-2 text-xs font-bold text-white transition hover:bg-zinc-600"
            >
              <Download className="h-3.5 w-3.5" /> Unduh
            </button>
            <button
              type="button"
              onClick={handleShare}
              disabled={sharing}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-pink-600 to-purple-600 py-2 text-xs font-bold text-white transition hover:from-pink-700 hover:to-purple-700 disabled:opacity-60"
            >
              {sharing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Share2 className="h-3.5 w-3.5" />}
              Bagikan IG/TikTok
            </button>
          </div>
        </div>
      )}

      {/* Caption Preview */}
      <div className="mt-4">
        <div className="flex items-center justify-between">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400">
            ✍️ Caption & Hashtag Otomatis
          </label>
          <button
            type="button"
            onClick={copyCaption}
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
              captionCopied
                ? "bg-emerald-600/30 text-emerald-400"
                : "bg-zinc-700 text-zinc-300 hover:bg-zinc-600 hover:text-white"
            }`}
          >
            {captionCopied ? (
              <><Check className="h-3.5 w-3.5" /> Tersalin!</>
            ) : (
              <><Copy className="h-3.5 w-3.5" /> Salin Caption</>
            )}
          </button>
        </div>
        <textarea
          rows={8}
          value={captionText}
          onChange={(e) => setCaptionText(e.target.value)}
          className="mt-2 w-full resize-none rounded-xl border border-zinc-700 bg-zinc-800/60 p-3 text-xs font-medium text-zinc-200 outline-none transition placeholder:text-zinc-600 focus:border-amber-500/60"
        />
        <p className="mt-1 text-[10px] text-zinc-500">
          Anda dapat mengedit caption sebelum menyalin atau membagikannya.
        </p>
      </div>

      {/* Share Button (without photo) */}
      {!hasPhotos && (
        <button
          type="button"
          onClick={handleShare}
          disabled={sharing}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-pink-700/60 to-purple-700/60 py-2.5 text-sm font-bold text-white transition hover:from-pink-700/80 hover:to-purple-700/80 disabled:opacity-60"
        >
          {sharing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Share2 className="h-4 w-4" />}
          Bagikan ke Instagram / TikTok
        </button>
      )}
    </div>
  );
}
