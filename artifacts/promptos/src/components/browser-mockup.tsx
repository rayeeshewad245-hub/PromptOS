import React from "react";
import { Maximize2, RotateCcw, X, Minus } from "lucide-react";

interface BrowserMockupProps {
  children?: React.ReactNode;
  srcDoc?: string;
  url?: string;
  title?: string;
}

export default function BrowserMockup({
  children,
  srcDoc,
  url = "localhost:3000",
  title = "Preview",
}: BrowserMockupProps) {
  return (
    <div className="w-full rounded-xl border border-zinc-800 bg-zinc-950 shadow-2xl overflow-hidden flex flex-col">
      {/* Chrome Header */}
      <div className="h-12 bg-zinc-900 border-b border-zinc-800 flex items-center px-4 gap-4 relative select-none">
        {/* Window Controls */}
        <div className="flex items-center gap-1.5 z-10">
          <div className="w-3 h-3 rounded-full bg-zinc-700 hover:bg-red-500 transition-colors cursor-pointer flex items-center justify-center group">
            <X size={8} className="text-black opacity-0 group-hover:opacity-100" />
          </div>
          <div className="w-3 h-3 rounded-full bg-zinc-700 hover:bg-yellow-500 transition-colors cursor-pointer flex items-center justify-center group">
            <Minus size={8} className="text-black opacity-0 group-hover:opacity-100" />
          </div>
          <div className="w-3 h-3 rounded-full bg-zinc-700 hover:bg-green-500 transition-colors cursor-pointer flex items-center justify-center group">
            <Maximize2 size={8} className="text-black opacity-0 group-hover:opacity-100" />
          </div>
        </div>

        {/* Address Bar */}
        <div className="flex-1 flex justify-center z-10">
          <div className="flex items-center gap-2 bg-zinc-950 border border-zinc-800 rounded-md px-3 py-1.5 w-full max-w-md text-xs font-mono text-zinc-400">
            <RotateCcw size={12} className="text-zinc-600 hover:text-zinc-300 cursor-pointer transition-colors" />
            <span className="truncate flex-1 text-center">{url}</span>
          </div>
        </div>

        {/* Spacer for symmetry */}
        <div className="w-[52px] z-10"></div>

        {/* Title */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-0">
          <span className="text-xs font-medium text-zinc-500">{title}</span>
        </div>
      </div>

      {/* Browser Content */}
      <div className="w-full relative min-h-[420px] md:min-h-[540px] bg-white">
        {srcDoc ? (
          <iframe
            srcDoc={srcDoc}
            title={title}
            className="w-full h-full absolute inset-0 border-none"
            style={{ minHeight: "inherit", height: "540px" }}
            sandbox="allow-same-origin allow-scripts"
          />
        ) : (
          children
        )}
      </div>
    </div>
  );
}
