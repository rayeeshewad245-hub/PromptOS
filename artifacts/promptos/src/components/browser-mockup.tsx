import React from "react";
import { Maximize2, RotateCcw, X, Minus } from "lucide-react";

interface BrowserMockupProps {
  children?: React.ReactNode;
  srcDoc?: string;
  url?: string;
  title?: string;
}

export default function BrowserMockup({ children, srcDoc, url = "localhost:3000", title = "Preview" }: BrowserMockupProps) {
  return (
    <div className="w-full rounded-xl shadow-2xl overflow-hidden flex flex-col"
      style={{ border: "1px solid var(--pg-border)", background: "var(--pg-surface)" }}>

      {/* Chrome Header */}
      <div className="h-12 flex items-center px-4 gap-4 relative select-none"
        style={{ background: "var(--pg-surface-2)", borderBottom: "1px solid var(--pg-border)" }}>

        {/* Window Controls */}
        <div className="flex items-center gap-1.5 z-10">
          <div className="w-3 h-3 rounded-full transition-colors cursor-pointer flex items-center justify-center group"
            style={{ background: "var(--pg-border-strong)" }}
            onMouseEnter={(e) => { e.currentTarget.style.background = "#ef4444"; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "var(--pg-border-strong)"; }}>
            <X size={8} className="text-black opacity-0 group-hover:opacity-80" />
          </div>
          <div className="w-3 h-3 rounded-full transition-colors cursor-pointer flex items-center justify-center group"
            style={{ background: "var(--pg-border-strong)" }}
            onMouseEnter={(e) => { e.currentTarget.style.background = "#eab308"; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "var(--pg-border-strong)"; }}>
            <Minus size={8} className="text-black opacity-0 group-hover:opacity-80" />
          </div>
          <div className="w-3 h-3 rounded-full transition-colors cursor-pointer flex items-center justify-center group"
            style={{ background: "var(--pg-border-strong)" }}
            onMouseEnter={(e) => { e.currentTarget.style.background = "#22c55e"; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "var(--pg-border-strong)"; }}>
            <Maximize2 size={8} className="text-black opacity-0 group-hover:opacity-80" />
          </div>
        </div>

        {/* Address Bar */}
        <div className="flex-1 flex justify-center z-10">
          <div className="flex items-center gap-2 rounded-md px-3 py-1.5 w-full max-w-md text-xs font-mono"
            style={{ background: "var(--pg-bg)", border: "1px solid var(--pg-border)", color: "var(--pg-text-3)" }}>
            <RotateCcw size={12} style={{ color: "var(--pg-text-4)" }} />
            <span className="truncate flex-1 text-center">{url}</span>
          </div>
        </div>

        {/* Spacer for symmetry */}
        <div className="w-[52px] z-10" />
      </div>

      {/* Browser Content */}
      <div className="w-full relative min-h-[420px] md:min-h-[540px] bg-white">
        {srcDoc ? (
          <iframe srcDoc={srcDoc} title={title} className="w-full h-full absolute inset-0 border-none"
            style={{ minHeight: "inherit", height: "540px" }}
            sandbox="allow-same-origin allow-scripts" />
        ) : (
          children
        )}
      </div>
    </div>
  );
}
