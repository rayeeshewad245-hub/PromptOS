import { useState, useRef } from "react";
import { Sparkles, Send, Copy, Check, ChevronDown, Loader2, X } from "lucide-react";
import { aiApi } from "@/lib/ide-api";

type Action = "explain" | "fix" | "refactor" | "optimize" | "improve-ui" | "complete";

const ACTIONS: { id: Action; label: string; icon: string; desc: string }[] = [
  { id: "explain",    label: "Explain",    icon: "💡", desc: "Explain what this code does" },
  { id: "fix",        label: "Fix Bug",    icon: "🔧", desc: "Find and fix bugs" },
  { id: "refactor",   label: "Refactor",   icon: "🔄", desc: "Improve code quality" },
  { id: "optimize",   label: "Optimize",   icon: "⚡", desc: "Improve performance" },
  { id: "improve-ui", label: "Improve UI", icon: "🎨", desc: "Enhance the UI/UX" },
  { id: "complete",   label: "Complete",   icon: "✨", desc: "Complete the code" },
];

interface Message {
  role: "user" | "assistant";
  content: string;
  action?: Action;
}

interface Props {
  code: string;
  language: string;
  onApply: (code: string) => void;
  onClose: () => void;
}

export default function AIAssistant({ code, language, onApply, onClose }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [action, setAction] = useState<Action>("explain");
  const [instruction, setInstruction] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const send = async () => {
    if (!code.trim() || loading) return;
    const userMsg: Message = { role: "user", content: `Action: ${action}\n${instruction ? `\nInstruction: ${instruction}` : ""}`, action };
    setMessages((m) => [...m, userMsg]);
    setInstruction("");
    setLoading(true);

    let fullContent = "";
    const assistantMsg: Message = { role: "assistant", content: "" };
    setMessages((m) => [...m, assistantMsg]);

    try {
      const r = await aiApi.assistStream({ action, code, language, instruction: instruction || undefined });
      if (!r.body) throw new Error("No response body");
      const reader = r.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const text = decoder.decode(value);
        for (const line of text.split("\n")) {
          if (!line.startsWith("data: ")) continue;
          try {
            const d = JSON.parse(line.slice(6));
            if (d.content) {
              fullContent += d.content;
              setMessages((m) => m.map((msg, i) => i === m.length - 1 ? { ...msg, content: fullContent } : msg));
              bottomRef.current?.scrollIntoView({ behavior: "smooth" });
            }
          } catch {}
        }
      }
    } catch (e) {
      setMessages((m) => m.map((msg, i) => i === m.length - 1 ? { ...msg, content: `Error: ${String(e)}` } : msg));
    } finally {
      setLoading(false);
    }
  };

  const extractCode = (content: string): string | null => {
    const match = content.match(/```[\w]*\n([\s\S]*?)\n```/);
    return match ? match[1] : null;
  };

  const copy = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col h-full bg-black border-l border-[#00ff66]/15 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-white/5 shrink-0">
        <div className="flex items-center gap-1.5">
          <Sparkles size={13} className="text-[#00ff66]" />
          <span className="text-xs font-mono font-bold text-[#00ff66]">AI Assistant</span>
        </div>
        <button onClick={onClose} className="p-1 text-gray-500 hover:text-white rounded"><X size={13} /></button>
      </div>

      {/* Action selector */}
      <div className="grid grid-cols-3 gap-1 p-2 border-b border-white/5 shrink-0">
        {ACTIONS.map((a) => (
          <button key={a.id} onClick={() => setAction(a.id)}
            className={`flex flex-col items-center gap-0.5 p-1.5 rounded text-[10px] font-mono transition-all ${action === a.id ? "bg-[#00ff66]/15 border border-[#00ff66]/30 text-[#00ff66]" : "text-gray-500 hover:bg-white/5 hover:text-gray-300"}`}>
            <span>{a.icon}</span>
            <span>{a.label}</span>
          </button>
        ))}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {messages.length === 0 && (
          <div className="text-center py-6">
            <div className="text-3xl mb-2">🤖</div>
            <p className="text-[11px] text-gray-600 font-mono">Select an action and click Run</p>
            <p className="text-[10px] text-gray-700 font-mono mt-1">AI will analyze your current file</p>
          </div>
        )}
        {messages.map((msg, i) => (
          <div key={i} className={`${msg.role === "user" ? "text-right" : ""}`}>
            {msg.role === "user" ? (
              <span className="inline-block px-2 py-1 bg-[#00ff66]/10 border border-[#00ff66]/20 rounded text-[10px] font-mono text-[#00ff66]">
                {msg.content}
              </span>
            ) : (
              <div className="bg-[#0a0a0a] border border-white/5 rounded p-2">
                {msg.content ? (
                  <>
                    <pre className="text-[11px] text-gray-300 font-mono whitespace-pre-wrap break-words leading-relaxed">
                      {msg.content}
                    </pre>
                    <div className="flex gap-1.5 mt-2 pt-2 border-t border-white/5">
                      <button onClick={() => copy(msg.content)}
                        className="flex items-center gap-1 px-2 py-0.5 bg-white/5 rounded text-[10px] text-gray-400 hover:text-white font-mono">
                        {copied ? <Check size={9} /> : <Copy size={9} />} Copy
                      </button>
                      {extractCode(msg.content) && (
                        <button onClick={() => { const c = extractCode(msg.content); if (c) onApply(c); }}
                          className="flex items-center gap-1 px-2 py-0.5 bg-[#00ff66]/15 border border-[#00ff66]/30 rounded text-[10px] text-[#00ff66] hover:bg-[#00ff66]/25 font-mono">
                          ✓ Apply to editor
                        </button>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="flex items-center gap-1.5 text-[10px] text-gray-500 font-mono">
                    <Loader2 size={10} className="animate-spin" /> Generating...
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="p-2 border-t border-white/5 shrink-0 space-y-1.5">
        <input value={instruction} onChange={(e) => setInstruction(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
          placeholder="Optional instruction (e.g. 'use TypeScript')"
          className="w-full bg-[#0a0a0a] border border-white/10 rounded px-2.5 py-1.5 text-xs text-gray-300 font-mono outline-none focus:border-[#00ff66]/40 placeholder:text-gray-700" />
        <button onClick={send} disabled={loading || !code.trim()}
          className="w-full flex items-center justify-center gap-1.5 py-1.5 bg-[#00ff66]/15 border border-[#00ff66]/30 text-[#00ff66] text-xs font-mono rounded hover:bg-[#00ff66]/25 disabled:opacity-40 transition-all">
          {loading ? <Loader2 size={11} className="animate-spin" /> : <Sparkles size={11} />}
          {loading ? "Thinking..." : `Run: ${ACTIONS.find((a) => a.id === action)?.label}`}
        </button>
      </div>
    </div>
  );
}
