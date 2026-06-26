import { useState, useRef, useEffect, useMemo } from "react";
import { Check, Copy } from "lucide-react";
import { highlightHtml } from "@/lib/highlight";

interface SourcePanelProps {
  html: string;
}

export default function SourcePanel({ html }: SourcePanelProps) {
  const [copied, setCopied] = useState(false);
  const highlighted = useMemo(() => highlightHtml(html), [html]);
  const lines = html.split("\n");
  const scrollRef = useRef<HTMLDivElement>(null);
  const lineNumRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const sync = () => { if (lineNumRef.current) lineNumRef.current.scrollTop = el.scrollTop; };
    el.addEventListener("scroll", sync);
    return () => el.removeEventListener("scroll", sync);
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(html);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = html;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="w-full rounded-xl shadow-2xl overflow-hidden flex flex-col"
      style={{ height: 540, border: "1px solid var(--pg-border)", background: "var(--pg-surface)" }}
      data-testid="panel-source">

      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 h-10 shrink-0"
        style={{ background: "var(--pg-surface-2)", borderBottom: "1px solid var(--pg-border)" }}>
        <div className="flex items-center gap-2 text-xs font-mono" style={{ color: "var(--pg-text-4)" }}>
          <span style={{ color: "var(--pg-text-4)" }}>//</span>
          <span>{lines.length} lines</span>
          <span style={{ color: "var(--pg-text-4)" }}>·</span>
          <span>{(new Blob([html]).size / 1024).toFixed(1)} KB</span>
        </div>
        <button onClick={handleCopy}
          className="flex items-center gap-1.5 text-xs font-mono px-3 py-1 rounded-md transition-all border"
          style={{
            color: copied ? "var(--pg-accent)" : "var(--pg-text-2)",
            borderColor: copied ? "var(--pg-accent-border)" : "var(--pg-border-strong)",
            background: copied ? "var(--pg-accent-dim)" : "transparent",
          }}
          data-testid="button-copy-source">
          {copied ? <><Check size={11} />Copied!</> : <><Copy size={11} />Copy code</>}
        </button>
      </div>

      {/* Code area */}
      <div className="flex flex-1 overflow-hidden min-h-0">
        {/* Line numbers */}
        <div ref={lineNumRef} className="overflow-hidden shrink-0 select-none" aria-hidden
          style={{ width: 48, background: "var(--pg-bg)", borderRight: "1px solid var(--pg-border)", paddingTop: 16, paddingBottom: 16 }}>
          {lines.map((_, i) => (
            <div key={i} style={{
              height: 22, lineHeight: "22px", textAlign: "right", paddingRight: 12,
              fontSize: 12, fontFamily: "'Fira Code', 'Cascadia Code', 'JetBrains Mono', monospace",
              color: "var(--pg-text-4)",
            }}>
              {i + 1}
            </div>
          ))}
        </div>

        {/* Highlighted code */}
        <div ref={scrollRef} className="flex-1 overflow-auto" style={{ paddingTop: 16, paddingBottom: 16 }}>
          <pre className="text-xs leading-[22px] pl-4 pr-8 whitespace-pre"
            style={{ fontFamily: "'Fira Code', 'Cascadia Code', 'JetBrains Mono', monospace", margin: 0, minWidth: "max-content" }}
            dangerouslySetInnerHTML={{ __html: highlighted }} />
        </div>
      </div>
    </div>
  );
}
