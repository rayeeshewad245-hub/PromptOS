import { useEffect, useRef, useCallback } from "react";
import { Terminal as XTerm } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import { WebLinksAddon } from "@xterm/addon-web-links";
import { Trash2, Copy, WifiOff, Wifi } from "lucide-react";
import { terminalWsUrl } from "@/lib/ide-api";
import "@xterm/xterm/css/xterm.css";

interface Props {
  projectId: string;
  onReady?: () => void;
}

export default function Terminal({ projectId, onReady }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const termRef = useRef<XTerm | null>(null);
  const fitRef = useRef<FitAddon | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const connectedRef = useRef(false);

  const connect = useCallback(() => {
    if (!termRef.current) return;
    const term = termRef.current;

    term.writeln("\x1b[90m── Connecting to terminal...\x1b[0m");

    const ws = new WebSocket(terminalWsUrl(projectId));
    wsRef.current = ws;

    ws.onopen = () => {
      connectedRef.current = true;
      term.writeln("\x1b[32m── Connected ──\x1b[0m\r\n");
      onReady?.();
    };

    ws.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        if (msg.type === "output") term.write(msg.data);
        if (msg.type === "exit") term.writeln(`\r\n\x1b[90m── Process exited with code ${msg.code} ──\x1b[0m`);
      } catch {}
    };

    ws.onclose = () => {
      connectedRef.current = false;
      term.writeln("\r\n\x1b[90m── Connection closed. Press Enter to reconnect. ──\x1b[0m");
    };

    ws.onerror = () => {
      term.writeln("\r\n\x1b[31m── Connection error ──\x1b[0m");
    };

    term.onData((data) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: "input", data }));
      } else if (data === "\r") {
        connect();
      }
    });
  }, [projectId, onReady]);

  useEffect(() => {
    if (!containerRef.current) return;

    const term = new XTerm({
      theme: {
        background: "#000000",
        foreground: "#e0e0e0",
        cursor: "#00ff66",
        cursorAccent: "#000000",
        black: "#000000",
        red: "#ff5555",
        green: "#00ff66",
        yellow: "#f1fa8c",
        blue: "#61afef",
        magenta: "#c678dd",
        cyan: "#56b6c2",
        white: "#e0e0e0",
        brightBlack: "#555555",
        brightGreen: "#50fa7b",
      },
      fontFamily: '"JetBrains Mono", "Cascadia Code", "Fira Code", monospace',
      fontSize: 13,
      lineHeight: 1.4,
      cursorStyle: "block",
      cursorBlink: true,
      scrollback: 5000,
      allowProposedApi: true,
    });

    const fitAddon = new FitAddon();
    const webLinksAddon = new WebLinksAddon();
    term.loadAddon(fitAddon);
    term.loadAddon(webLinksAddon);

    term.open(containerRef.current);
    fitAddon.fit();

    termRef.current = term;
    fitRef.current = fitAddon;

    connect();

    // Resize observer
    const ro = new ResizeObserver(() => {
      try {
        fitAddon.fit();
        if (wsRef.current?.readyState === WebSocket.OPEN && term.cols && term.rows) {
          wsRef.current.send(JSON.stringify({ type: "resize", cols: term.cols, rows: term.rows }));
        }
      } catch {}
    });
    if (containerRef.current) ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      wsRef.current?.close();
      term.dispose();
    };
  }, [connect]);

  const clear = () => termRef.current?.clear();
  const copySelection = () => {
    const sel = termRef.current?.getSelection();
    if (sel) navigator.clipboard.writeText(sel);
  };
  const reconnect = () => {
    wsRef.current?.close();
    termRef.current?.writeln("\r\n\x1b[90m── Reconnecting... ──\x1b[0m");
    setTimeout(connect, 500);
  };

  return (
    <div className="flex flex-col h-full bg-black overflow-hidden">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-3 py-1 border-b border-white/5 shrink-0">
        <span className="text-[10px] font-mono font-bold text-gray-500 uppercase tracking-widest">Terminal</span>
        <div className="flex gap-1">
          <button title="Copy selection" onClick={copySelection} className="p-1 text-gray-500 hover:text-white rounded"><Copy size={11} /></button>
          <button title="Clear" onClick={clear} className="p-1 text-gray-500 hover:text-white rounded"><Trash2 size={11} /></button>
          <button title="Reconnect" onClick={reconnect} className="p-1 text-gray-500 hover:text-[#00ff66] rounded"><Wifi size={11} /></button>
        </div>
      </div>
      <div ref={containerRef} className="flex-1 overflow-hidden p-1" />
    </div>
  );
}
