import { useState, useRef, useEffect } from "react";
import { Check, Copy } from "lucide-react";
import { highlightHtml } from "@/lib/highlight";

interface SourcePanelProps {
  html: string;
}

export default function SourcePanel({ html }: SourcePanelProps) {
  const [copied, setCopied] = useState(false);
  const highlighted = highlightHtml(html);
  const lines = html.split("\n");
  const scrollRef = useRef<HTMLDivElement>(null);

  // Keep line numbers in sync with code scroll
  const lineNumRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const sync = () => {
      if (lineNumRef.current) lineNumRef.current.scrollTop = el.scrollTop;
    };
    el.addEventListener("scroll", sync);
    return () => el.removeEventListener("scroll", sync);
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(html);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
      const ta = document.createElement("textarea");
      ta.value = html;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      className="w-full rounded-xl border border-zinc-800 bg-zinc-950 shadow-2xl overflow-hidden flex flex-col"
      style={{ height: 540 }}
      data-testid="panel-source"
    >
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 h-10 bg-zinc-900 border-b border-zinc-800 shrink-0">
        <div className="flex items-center gap-2 text-xs font-mono text-zinc-500">
          <span className="text-zinc-600">//</span>
          <span>{lines.length} lines</span>
          <span className="text-zinc-700">·</span>
          <span>{(new Blob([html]).size / 1024).toFixed(1)} KB</span>
        </div>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1.5 text-xs font-mono px-3 py-1 rounded-md transition-all border"
          style={{
            color: copied ? "#00ff66" : "#a1a1aa",
            borderColor: copied ? "#00ff6640" : "#27272a",
            background: copied ? "#00ff6610" : "transparent",
          }}
          data-testid="button-copy-source"
        >
          {copied ? (
            <>
              <Check size={11} />
              Copied!
            </>
          ) : (
            <>
              <Copy size={11} />
              Copy code
            </>
          )}
        </button>
      </div>

      {/* Code area */}
      <div className="flex flex-1 overflow-hidden min-h-0">
        {/* Line numbers — scrolls with code but hidden from user scroll */}
        <div
          ref={lineNumRef}
          className="overflow-hidden shrink-0 select-none"
          style={{
            width: 48,
            background: "#0a0a0a",
            borderRight: "1px solid #1f1f1f",
            paddingTop: 16,
            paddingBottom: 16,
          }}
          aria-hidden
        >
          {lines.map((_, i) => (
            <div
              key={i}
              style={{
                height: 22,
                lineHeight: "22px",
                textAlign: "right",
                paddingRight: 12,
                fontSize: 12,
                fontFamily: "'Fira Code', 'Cascadia Code', 'JetBrains Mono', monospace",
                color: "#3f3f46",
              }}
            >
              {i + 1}
            </div>
          ))}
        </div>

        {/* Highlighted code */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-auto"
          style={{ paddingTop: 16, paddingBottom: 16 }}
        >
          <pre
            className="text-xs leading-[22px] pl-4 pr-8 whitespace-pre"
            style={{
              fontFamily: "'Fira Code', 'Cascadia Code', 'JetBrains Mono', monospace",
              margin: 0,
              minWidth: "max-content",
            }}
            dangerouslySetInnerHTML={{ __html: highlighted }}
          />
        </div>
      </div>
    </div>
  );
}
