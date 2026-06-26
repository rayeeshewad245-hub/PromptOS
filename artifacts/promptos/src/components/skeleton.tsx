import { CSSProperties } from "react";

interface SkeletonProps {
  className?: string;
  style?: CSSProperties;
  width?: string | number;
  height?: string | number;
  rounded?: boolean;
}

function shimmerStyle(): CSSProperties {
  return {
    background: "linear-gradient(90deg, var(--pg-surface-2) 25%, var(--pg-border) 50%, var(--pg-surface-2) 75%)",
    backgroundSize: "400% 100%",
    animation: "pg-shimmer 1.8s linear infinite",
  };
}

export function SkeletonBlock({ className = "", style = {}, width, height, rounded = false }: SkeletonProps) {
  return (
    <div
      className={`${rounded ? "rounded-full" : "rounded-lg"} ${className}`}
      style={{ ...shimmerStyle(), width, height, ...style }}
    />
  );
}

export function SkeletonText({ lines = 3, className = "" }: { lines?: number; className?: string }) {
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={i}
          className="rounded"
          style={{ ...shimmerStyle(), height: "12px", width: i === lines - 1 ? "60%" : "100%" }}
        />
      ))}
    </div>
  );
}

export function SkeletonCard({ className = "" }: { className?: string }) {
  return (
    <div
      className={`rounded-2xl p-4 flex flex-col gap-3 ${className}`}
      style={{ background: "var(--pg-surface)", border: "1px solid var(--pg-border)" }}
    >
      <div className="rounded-xl" style={{ ...shimmerStyle(), height: "168px" }} />
      <div className="flex flex-col gap-2">
        <div className="rounded" style={{ ...shimmerStyle(), height: "14px", width: "70%" }} />
        <div className="rounded" style={{ ...shimmerStyle(), height: "12px", width: "45%" }} />
      </div>
      <div className="rounded-lg" style={{ ...shimmerStyle(), height: "36px" }} />
    </div>
  );
}

export function SkeletonRow({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div className="rounded-xl shrink-0" style={{ ...shimmerStyle(), width: 40, height: 40 }} />
      <div className="flex-1 flex flex-col gap-1.5">
        <div className="rounded" style={{ ...shimmerStyle(), height: "13px", width: "55%" }} />
        <div className="rounded" style={{ ...shimmerStyle(), height: "11px", width: "35%" }} />
      </div>
    </div>
  );
}
