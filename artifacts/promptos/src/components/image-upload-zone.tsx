import { useRef, useState, useCallback } from "react";
import { ImageIcon, X, Upload, Palette } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export interface UploadedImage {
  src: string;       // base64 data URL
  name: string;
  colors: string[];  // dominant colors from canvas sampling
}

interface ImageUploadZoneProps {
  onImageSelect: (image: UploadedImage | null) => void;
  currentImage: UploadedImage | null;
  compact?: boolean;
}

function extractDominantColors(img: HTMLImageElement, count = 6): string[] {
  const canvas = document.createElement("canvas");
  const size = 80;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return [];
  ctx.drawImage(img, 0, 0, size, size);
  const data = ctx.getImageData(0, 0, size, size).data;

  // Sample pixels in a grid pattern
  const sampled: string[] = [];
  const step = Math.max(4, Math.floor(data.length / (count * 4)) * 4);
  for (let i = 0; i < data.length && sampled.length < count * 3; i += step) {
    const r = data[i], g = data[i + 1], b = data[i + 2], a = data[i + 3];
    // Skip transparent, too-dark, or too-light pixels
    if (a < 128) continue;
    const brightness = r + g + b;
    if (brightness < 60 || brightness > 720) continue;
    const hex = `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
    sampled.push(hex);
  }
  // Deduplicate approx
  const unique: string[] = [];
  for (const c of sampled) {
    if (!unique.some((u) => colorDistance(c, u) < 40)) {
      unique.push(c);
    }
    if (unique.length >= count) break;
  }
  return unique;
}

function colorDistance(a: string, b: string): number {
  const parse = (h: string) => [
    parseInt(h.slice(1, 3), 16),
    parseInt(h.slice(3, 5), 16),
    parseInt(h.slice(5, 7), 16),
  ];
  const [r1, g1, b1] = parse(a);
  const [r2, g2, b2] = parse(b);
  return Math.sqrt((r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2);
}

export default function ImageUploadZone({ onImageSelect, currentImage, compact = false }: ImageUploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const processFile = useCallback((file: File) => {
    if (!file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const src = e.target?.result as string;
      const img = new Image();
      img.onload = () => {
        const colors = extractDominantColors(img);
        onImageSelect({ src, name: file.name, colors });
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  }, [onImageSelect]);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  }, [processFile]);

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    e.target.value = "";
  };

  if (currentImage) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-3 px-3 py-2 rounded-xl border"
        style={{ background: "var(--pg-accent-dim)", borderColor: "var(--pg-accent-border)" }}>
        {/* Thumbnail */}
        <div className="shrink-0 w-10 h-10 rounded-lg overflow-hidden" style={{ border: "1px solid var(--pg-accent-border)" }}>
          <img src={currentImage.src} alt="reference" className="w-full h-full object-cover" />
        </div>

        {/* Color palette */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-1">
            <Palette size={10} style={{ color: "var(--pg-accent)" }} />
            <span className="text-[10px] font-mono" style={{ color: "var(--pg-accent)" }}>Style reference active</span>
          </div>
          <div className="flex gap-1">
            {currentImage.colors.map((c) => (
              <div key={c} title={c} className="w-4 h-4 rounded-full border" style={{ background: c, borderColor: "rgba(255,255,255,0.15)" }} />
            ))}
          </div>
          <p className="text-[9px] font-mono mt-1 truncate" style={{ color: "var(--pg-text-4)" }}>
            {currentImage.name}
          </p>
        </div>

        {/* Remove */}
        <button
          onClick={() => onImageSelect(null)}
          className="shrink-0 flex items-center justify-center w-6 h-6 rounded-full transition-all"
          style={{ background: "rgba(255,255,255,0.05)", color: "var(--pg-text-4)" }}
          onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(239,68,68,0.15)"; e.currentTarget.style.color = "#ef4444"; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(255,255,255,0.05)"; e.currentTarget.style.color = "var(--pg-text-4)"; }}>
          <X size={12} />
        </button>
      </motion.div>
    );
  }

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      onClick={() => inputRef.current?.click()}
      className="relative flex items-center gap-3 px-3 py-2.5 rounded-xl border border-dashed cursor-pointer transition-all duration-200"
      style={{
        borderColor: dragging ? "var(--pg-accent)" : "var(--pg-border-strong)",
        background: dragging ? "var(--pg-accent-dim)" : "transparent",
      }}
      onMouseEnter={(e) => {
        if (!dragging) {
          e.currentTarget.style.borderColor = "var(--pg-accent-border)";
          e.currentTarget.style.background = "var(--pg-accent-dim)";
        }
      }}
      onMouseLeave={(e) => {
        if (!dragging) {
          e.currentTarget.style.borderColor = "var(--pg-border-strong)";
          e.currentTarget.style.background = "transparent";
        }
      }}>
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={onFileChange} />

      <AnimatePresence>
        {dragging ? (
          <motion.div key="drop" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
            className="flex items-center justify-center w-full gap-2" style={{ color: "var(--pg-accent)" }}>
            <Upload size={14} />
            <span className="text-xs font-mono font-semibold">Drop to use as style reference</span>
          </motion.div>
        ) : (
          <motion.div key="prompt" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="flex items-center gap-2.5 w-full">
            <div className="flex items-center justify-center w-7 h-7 rounded-lg shrink-0"
              style={{ background: "var(--pg-surface-2)", border: "1px solid var(--pg-border-strong)" }}>
              <ImageIcon size={12} style={{ color: "var(--pg-text-4)" }} />
            </div>
            <div>
              <p className="text-[11px] font-mono" style={{ color: "var(--pg-text-3)" }}>
                Upload reference image{" "}
                <span style={{ color: "var(--pg-text-4)" }}>— drag & drop or click</span>
              </p>
              <p className="text-[9px] font-mono mt-0.5" style={{ color: "var(--pg-text-4)" }}>
                AI analyzes style, palette & layout cues
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
