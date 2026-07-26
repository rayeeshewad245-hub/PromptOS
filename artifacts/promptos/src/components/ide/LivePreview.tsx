import { useState, useRef } from "react";
import { RefreshCw, Maximize2, Monitor, Tablet, Smartphone, ExternalLink } from "lucide-react";
import { previewUrl } from "@/lib/ide-api";

type Viewport = "desktop" | "tablet" | "mobile";

const VIEWPORT_SIZES: Record<Viewport, { width: number | string; label: string; icon: React.ReactNode }> = {
  desktop: { width: "100%", label: "Desktop", icon: <Monitor size={13} /> },
  tablet:  { width: 768,    label: "Tablet (768px)", icon: <Tablet size={13} /> },
  mobile:  { width: 390,    label: "Mobile (390px)", icon: <Smartphone size={13} /> },
};

interface Props {
  projectId: string;
  entryFile?: string;
}

export default function LivePreview({ projectId, entryFile = "index.html" }: Props) {
  const [viewport, setViewport] = useState<Viewport>("desktop");
  const [key, setKey] = useState(0);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const url = previewUrl(projectId, entryFile);
  const vp = VIEWPORT_SIZES[viewport];

  const refresh = () => setKey((k) => k + 1);
  const openExternal = () => window.open(url, "_blank");

  return (
    <div className="flex flex-col h-full bg-[#020202] overflow-hidden">
      {/* Toolbar */}
      <div className="flex items-center gap-2 px-2 py-1.5 border-b border-white/5 shrink-0">
        <span className="text-[10px] font-mono font-bold text-gray-500 uppercase tracking-widest shrink-0">Preview</span>

        {/* Viewport buttons */}
        <div className="flex gap-0.5 ml-1">
          {(["desktop", "tablet", "mobile"] as Viewport[]).map((v) => (
            <button key={v} title={VIEWPORT_SIZES[v].label} onClick={() => setViewport(v)}
              className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono transition-all ${viewport === v ? "bg-[#00ff66]/15 text-[#00ff66] border border-[#00ff66]/30" : "text-gray-500 hover:text-gray-300"}`}>
              {VIEWPORT_SIZES[v].icon}
            </button>
          ))}
        </div>

        <div className="flex-1" />

        <button title="Refresh" onClick={refresh} className="p-1 text-gray-500 hover:text-[#00ff66] rounded"><RefreshCw size={11} /></button>
        <button title="Open in new tab" onClick={openExternal} className="p-1 text-gray-500 hover:text-[#00ff66] rounded"><ExternalLink size={11} /></button>
      </div>

      {/* Preview frame */}
      <div className="flex-1 overflow-auto flex items-start justify-center bg-[#060606]" style={{ padding: viewport === "desktop" ? 0 : "12px 16px" }}>
        <div
          className="h-full bg-white shadow-xl transition-all duration-300 overflow-hidden"
          style={{
            width: typeof vp.width === "number" ? `${vp.width}px` : "100%",
            minHeight: "100%",
            flexShrink: 0,
          }}
        >
          <iframe
            key={key}
            ref={iframeRef}
            src={url}
            title="Live Preview"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
            className="w-full h-full border-0"
            style={{ minHeight: "100%", display: "block" }}
          />
        </div>
      </div>
    </div>
  );
}
