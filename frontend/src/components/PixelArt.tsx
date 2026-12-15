import React, { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";

export function PixelWorldBackdrop({ children }: { children: React.ReactNode }) {
  const reduceMotion = useReducedMotion();
  const spotlightRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (reduceMotion) return;
    let rafId = 0;
    let latestX = 0;
    let latestY = 0;
    const onMove = (e: MouseEvent) => {
      latestX = e.clientX;
      latestY = e.clientY;
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        if (spotlightRef.current) {
          spotlightRef.current.style.background = `radial-gradient(420px circle at ${latestX}px ${latestY}px, rgba(247, 201, 72, 0.09), rgba(167, 139, 250, 0.05) 45%, transparent 75%)`;
        }
      });
    };
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => {
      window.removeEventListener("mousemove", onMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [reduceMotion]);

  return (
    <div className="min-h-screen relative overflow-x-hidden bg-[#2A1B3D] flex flex-col">
      {/* Original 16-bit twilight garden scenery inspired by the retro game world */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        style={{ willChange: "transform" }}
      >
        {/* Twilight plum-to-indigo sky */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, #2A1B3D 0%, #3E2859 48%, #4F356E 74%, #2B2144 100%)",
          }}
        />

        {/* Subtle interactive mouse spotlight (GPU-friendly, zero React re-renders) */}
        {!reduceMotion && (
          <div ref={spotlightRef} className="absolute inset-0" />
        )}

        {/* Perspective pixel horizon grid */}
        <div
          className="absolute inset-x-0 bottom-0 h-64 opacity-35"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(192,132,252,0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(192,132,252,0.45) 1px, transparent 1px)",
            backgroundSize: "40px 26px",
            transform: "perspective(320px) rotateX(52deg)",
            transformOrigin: "bottom",
          }}
        />

        {/* Top-left Pixel Full Moon */}
        <svg
          className="absolute top-6 left-6 sm:left-16 w-20 h-20 opacity-95 hidden sm:block"
          viewBox="0 0 16 16"
          shapeRendering="crispEdges"
        >
          <rect x="5" y="1" width="6" height="14" fill="#FDE68A" />
          <rect x="3" y="3" width="10" height="10" fill="#FDE68A" />
          <rect x="1" y="5" width="14" height="6" fill="#FDE68A" />
          <rect x="2" y="4" width="12" height="8" fill="#FEF08A" />
          <rect x="5" y="4" width="2" height="2" fill="#F59E0B" opacity="0.35" />
          <rect x="9" y="8" width="3" height="2" fill="#F59E0B" opacity="0.35" />
          <rect x="6" y="10" width="2" height="2" fill="#F59E0B" opacity="0.25" />
        </svg>

        {/* Top-right Pixel Twilight Cloud & Sparkles */}
        <svg
          className="absolute top-8 right-8 sm:right-20 w-36 h-20 opacity-90 hidden md:block"
          viewBox="0 0 36 20"
          shapeRendering="crispEdges"
        >
          <rect x="8" y="8" width="18" height="5" fill="#6D5CAE" />
          <rect x="11" y="5" width="11" height="4" fill="#8B7AD8" />
          <rect x="14" y="10" width="14" height="3" fill="#F472B6" opacity="0.45" />
          <rect x="3" y="4" width="2" height="2" fill="#FDE68A" />
          <rect x="30" y="3" width="2" height="2" fill="#F9A8D4" />
          <rect x="28" y="14" width="2" height="2" fill="#FFFFFF" />
        </svg>

        {/* Mid-left Pixel Sparkles */}
        <svg
          className="absolute top-1/3 left-4 w-12 h-16 opacity-80 hidden lg:block"
          viewBox="0 0 12 16"
          shapeRendering="crispEdges"
        >
          <rect x="5" y="2" width="2" height="6" fill="#F9A8D4" />
          <rect x="3" y="4" width="6" height="2" fill="#F9A8D4" />
          <rect x="8" y="12" width="2" height="2" fill="#FDE68A" />
        </svg>

        {/* Bottom-left Pixel Oak Tree & Sunflowers */}
        <svg
          className="absolute bottom-4 left-2 sm:left-8 w-44 h-40 opacity-95 hidden md:block"
          viewBox="0 0 44 40"
          shapeRendering="crispEdges"
        >
          {/* Tree trunk */}
          <rect x="9" y="24" width="4" height="14" fill="#78350F" />
          <rect x="10" y="24" width="2" height="14" fill="#92400E" />
          {/* Tree canopy */}
          <rect x="4" y="10" width="14" height="14" fill="#15803D" />
          <rect x="2" y="13" width="18" height="9" fill="#16A34A" />
          <rect x="6" y="7" width="10" height="5" fill="#22C55E" />
          <rect x="8" y="11" width="4" height="3" fill="#4ADE80" />
          <rect x="14" y="15" width="3" height="2" fill="#4ADE80" />
          {/* Two Sunflowers */}
          <rect x="27" y="26" width="2" height="12" fill="#16A34A" />
          <rect x="25" y="21" width="6" height="6" fill="#FACC15" />
          <rect x="27" y="23" width="2" height="2" fill="#78350F" />
          <rect x="36" y="28" width="2" height="10" fill="#16A34A" />
          <rect x="34" y="23" width="6" height="6" fill="#FACC15" />
          <rect x="36" y="25" width="2" height="2" fill="#78350F" />
        </svg>

        {/* Bottom-right Cozy Pixel Lantern Tower & Chest */}
        <svg
          className="absolute bottom-4 right-2 sm:right-8 w-40 h-44 opacity-95 hidden md:block"
          viewBox="0 0 40 44"
          shapeRendering="crispEdges"
        >
          {/* Warm lantern flame */}
          <rect x="26" y="4" width="4" height="5" fill="#F97316" />
          <rect x="27" y="3" width="2" height="4" fill="#FDE047" />
          {/* Stone tower */}
          <rect x="22" y="10" width="12" height="32" fill="#6B7280" />
          <rect x="20" y="10" width="3" height="3" fill="#9CA3AF" />
          <rect x="26" y="10" width="4" height="3" fill="#9CA3AF" />
          <rect x="33" y="10" width="3" height="3" fill="#9CA3AF" />
          <rect x="24" y="15" width="3" height="4" fill="#1F2937" />
          <rect x="29" y="22" width="3" height="4" fill="#FDE68A" opacity="0.8" />
          <rect x="26" y="32" width="4" height="10" fill="#4B5563" />
          {/* Golden chest */}
          <rect x="6" y="34" width="10" height="7" fill="#B45309" />
          <rect x="6" y="34" width="10" height="2" fill="#FBBF24" />
          <rect x="10" y="36" width="2" height="2" fill="#FEF08A" />
        </svg>

        {/* Pixel Garden Grass Foreground Strip */}
        <div
          className="absolute inset-x-0 bottom-0 h-5 border-t-4 border-[#22C55E]"
          style={{
            background: "linear-gradient(90deg, #14532D 0%, #166534 50%, #14532D 100%)",
          }}
        />
      </div>

      <div className="relative z-10 flex-1 flex flex-col">{children}</div>
    </div>
  );
}

export function PixelAvatar({ id, size = 40 }: { id: string; size?: number }) {
  const paletteMap: Record<string, { bg: string; accent: string; hair: string }> = {
    avatar_1: { bg: "#DCE8DD", accent: "#24483F", hair: "#4A3728" },
    avatar_2: { bg: "#FDE68A", accent: "#92400E", hair: "#E5E7EB" },
    avatar_3: { bg: "#BFDBFE", accent: "#1E3A8A", hair: "#D1D5DB" },
    avatar_4: { bg: "#FBCFE8", accent: "#831843", hair: "#3B2F2F" },
    avatar_5: { bg: "#FED7AA", accent: "#7C2D12", hair: "#1F2937" },
    avatar_6: { bg: "#C7D2FE", accent: "#312E81", hair: "#6B7280" },
  };
  const pal = paletteMap[id] || paletteMap.avatar_1;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className="rounded-xl border-2 border-[#1F1833] shrink-0"
      style={{ backgroundColor: pal.bg }}
    >
      <rect x="4" y="2" width="8" height="3" fill={pal.hair} />
      <rect x="3" y="4" width="2" height="3" fill={pal.hair} />
      <rect x="11" y="4" width="2" height="3" fill={pal.hair} />
      <rect x="5" y="4" width="6" height="6" fill="#FCD5B5" />
      <rect x="6" y="6" width="1" height="1" fill="#1F1833" />
      <rect x="9" y="6" width="1" height="1" fill="#1F1833" />
      <rect x="7" y="8" width="2" height="1" fill="#9A3412" />
      <rect x="3" y="11" width="10" height="4" fill={pal.accent} />
      <rect x="6" y="11" width="4" height="2" fill="#FFFFFF" opacity="0.4" />
    </svg>
  );
}

export function PixelGameIllustration({ game }: { game: string }) {
  if (game === "Sequence Safari") {
    return (
      <svg width="56" height="56" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="1" y="1" width="14" height="14" rx="2" fill="#EFE7DB" />
        <rect x="2" y="10" width="3" height="3" fill="#39766D" />
        <rect x="6" y="7" width="3" height="3" fill="#F7C948" />
        <rect x="10" y="4" width="3" height="3" fill="#5E8BF4" />
        <rect x="3" y="11" width="1" height="1" fill="#FFFFFF" />
        <rect x="7" y="8" width="1" height="1" fill="#FFFFFF" />
        <rect x="11" y="5" width="1" height="1" fill="#FFFFFF" />
      </svg>
    );
  }
  if (game === "Focus Finder") {
    return (
      <svg width="56" height="56" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="1" y="1" width="14" height="14" rx="2" fill="#DCE8DD" />
        <rect x="4" y="3" width="6" height="1" fill="#24483F" />
        <rect x="3" y="4" width="1" height="5" fill="#24483F" />
        <rect x="10" y="4" width="1" height="5" fill="#24483F" />
        <rect x="4" y="9" width="6" height="1" fill="#24483F" />
        <rect x="4" y="4" width="6" height="5" fill="#93C5FD" />
        <rect x="5" y="5" width="2" height="2" fill="#FFFFFF" />
        <rect x="10" y="10" width="3" height="3" fill="#92400E" />
      </svg>
    );
  }
  if (game === "Number Navigator") {
    return (
      <svg width="56" height="56" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="1" y="1" width="14" height="14" rx="2" fill="#E0E7FF" />
        <rect x="3" y="3" width="4" height="4" fill="#5E8BF4" />
        <rect x="9" y="3" width="4" height="4" fill="#F7C948" />
        <rect x="3" y="9" width="4" height="4" fill="#39766D" />
        <rect x="9" y="9" width="4" height="4" fill="#24483F" />
        <rect x="4" y="4" width="2" height="2" fill="#FFFFFF" />
        <rect x="10" y="4" width="2" height="2" fill="#1F1833" />
      </svg>
    );
  }
  if (game === "Word Connections") {
    return (
      <svg width="56" height="56" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="1" y="1" width="14" height="14" rx="2" fill="#FEF3C7" />
        <rect x="2" y="4" width="5" height="8" fill="#FFFFFF" />
        <rect x="9" y="4" width="5" height="8" fill="#FFFFFF" />
        <rect x="7" y="4" width="2" height="8" fill="#92400E" />
        <rect x="3" y="6" width="3" height="1" fill="#24483F" />
        <rect x="3" y="8" width="3" height="1" fill="#39766D" />
        <rect x="10" y="6" width="3" height="1" fill="#24483F" />
        <rect x="10" y="8" width="3" height="1" fill="#39766D" />
      </svg>
    );
  }
  return (
    <svg width="56" height="56" viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="1" y="1" width="14" height="14" rx="2" fill="#FCE7F3" />
      <rect x="3" y="3" width="10" height="10" fill="#FFFFFF" />
      <rect x="3" y="3" width="10" height="3" fill="#24483F" />
      <rect x="5" y="7" width="2" height="2" fill="#F7C948" />
      <rect x="9" y="7" width="2" height="2" fill="#5E8BF4" />
      <rect x="5" y="10" width="2" height="2" fill="#39766D" />
      <rect x="9" y="10" width="2" height="2" fill="#39766D" />
    </svg>
  );
}
