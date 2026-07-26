import React, { forwardRef } from "react";
import { Maximize2, RotateCcw, X, Minus, Globe, Lock } from "lucide-react";

interface BrowserMockupProps {
  children?: React.ReactNode;
  srcDoc?: string;
  url?: string;
  title?: string;
  height?: number;
}

const BrowserMockup = forwardRef<HTMLDivElement, BrowserMockupProps>(
  function BrowserMockup(
    { children, srcDoc, url = "generated-site.html", title = "Preview", height = 560 },
    ref
  ) {
    return (
      <div
        ref={ref}
        className="w-full rounded-2xl shadow-2xl overflow-hidden flex flex-col"
        style={{
          border: "1px solid var(--pg-border)",
          background: "var(--pg-surface)",
          boxShadow: "0 24px 80px rgba(0,0,0,0.35), 0 4px 16px rgba(0,0,0,0.2)",
        }}>

        {/* Chrome Header */}
        <div
          className="h-11 flex items-center px-4 gap-3 relative select-none shrink-0"
          style={{ background: "var(--pg-surface-2)", borderBottom: "1px solid var(--pg-border)" }}>

          {/* Traffic-light controls */}
          <div className="flex items-center gap-1.5 z-10 shrink-0">
            {[
              { hover: "#ef4444", icon: X },
              { hover: "#eab308", icon: Minus },
              { hover: "#22c55e", icon: Maximize2 },
            ].map(({ hover, icon: Icon }, idx) => (
              <div
                key={idx}
                className="w-3 h-3 rounded-full transition-all cursor-pointer flex items-center justify-center group"
                style={{ background: "var(--pg-border-strong)" }}
                onMouseEnter={(e) => { e.currentTarget.style.background = hover; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = "var(--pg-border-strong)"; }}>
                <Icon size={6} className="text-black opacity-0 group-hover:opacity-80" />
              </div>
            ))}
          </div>

          {/* Address bar */}
          <div className="flex-1 flex justify-center z-10">
            <div
              className="flex items-center gap-2 rounded-lg px-3 py-1 w-full max-w-sm text-[11px] font-mono"
              style={{
                background: "var(--pg-bg)",
                border: "1px solid var(--pg-border)",
                color: "var(--pg-text-3)",
              }}>
              <Lock size={9} style={{ color: "var(--pg-accent)", flexShrink: 0 }} />
              <span className="truncate flex-1 text-center">{url}</span>
              <Globe size={9} style={{ color: "var(--pg-text-4)", flexShrink: 0 }} />
            </div>
          </div>

          {/* Right spacer */}
          <div className="w-[52px] shrink-0" />

          {/* Tab bar hint */}
          <div
            className="absolute bottom-0 left-16 right-16 h-px"
            style={{ background: "var(--pg-border)" }}
          />
        </div>

        {/* Tab row */}
        <div
          className="h-8 flex items-end px-4 gap-0 shrink-0"
          style={{ background: "var(--pg-surface-2)", borderBottom: "1px solid var(--pg-border)" }}>
          <div
            className="flex items-center gap-2 px-4 pb-0 rounded-t-lg text-[10px] font-mono"
            style={{
              height: 28,
              background: "var(--pg-surface)",
              borderTop: "1px solid var(--pg-border)",
              borderLeft: "1px solid var(--pg-border)",
              borderRight: "1px solid var(--pg-border)",
              color: "var(--pg-text-3)",
              position: "relative",
              zIndex: 1,
            }}>
            <div
              className="w-3 h-3 rounded-sm flex items-center justify-center"
              style={{ background: "var(--pg-accent-dim)", border: "1px solid var(--pg-accent-border)" }}>
              <Globe size={7} style={{ color: "var(--pg-accent)" }} />
            </div>
            <span className="max-w-[120px] truncate">{title}</span>
            <X size={9} style={{ color: "var(--pg-text-4)", cursor: "pointer" }} />
          </div>
        </div>

        {/* Browser Content */}
        <div className="w-full relative overflow-hidden" style={{ background: "#ffffff", height }}>
          {srcDoc ? (
            <iframe
              srcDoc={srcDoc}
              title={title}
              className="w-full h-full absolute inset-0 border-none"
              style={{ height }}
              sandbox="allow-scripts"
              data-output-iframe="true"
            />
          ) : (
            children
          )}
        </div>
      </div>
    );
  }
);

export default BrowserMockup;
