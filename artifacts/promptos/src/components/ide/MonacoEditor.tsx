import { useRef, useCallback, useEffect } from "react";
import Editor, { type Monaco, type OnMount } from "@monaco-editor/react";
import { X, Circle } from "lucide-react";

export interface EditorTab {
  path: string;
  content: string;
  language: string;
  dirty: boolean;
}

function detectLanguage(path: string): string {
  const ext = path.split(".").pop()?.toLowerCase() ?? "";
  const map: Record<string, string> = {
    ts: "typescript", tsx: "typescript", js: "javascript", jsx: "javascript",
    html: "html", css: "css", scss: "css", json: "json", md: "markdown",
    py: "python", sh: "shell", bash: "shell", yml: "yaml", yaml: "yaml",
    xml: "xml", sql: "sql", rs: "rust", go: "go", java: "java", cpp: "cpp",
    c: "c", cs: "csharp", php: "php", rb: "ruby", kt: "kotlin", swift: "swift",
  };
  return map[ext] ?? "plaintext";
}

interface Props {
  tabs: EditorTab[];
  activeTab: string | null;
  onTabChange: (path: string) => void;
  onTabClose: (path: string) => void;
  onChange: (path: string, content: string) => void;
  onSave: (path: string, content: string) => void;
}

export default function MonacoEditor({ tabs, activeTab, onTabChange, onTabClose, onChange, onSave }: Props) {
  const editorRef = useRef<Parameters<OnMount>[0] | null>(null);
  const monacoRef = useRef<Monaco | null>(null);
  const saveTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const active = tabs.find((t) => t.path === activeTab);

  const handleMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;

    // Configure Monaco theme
    monaco.editor.defineTheme("promptos-dark", {
      base: "vs-dark",
      inherit: true,
      rules: [
        { token: "comment", foreground: "555555", fontStyle: "italic" },
        { token: "keyword", foreground: "00ff66" },
        { token: "string", foreground: "98c379" },
        { token: "number", foreground: "d19a66" },
        { token: "type", foreground: "61afef" },
      ],
      colors: {
        "editor.background": "#000000",
        "editor.foreground": "#e0e0e0",
        "editor.lineHighlightBackground": "#0a0a0a",
        "editor.selectionBackground": "#00ff6630",
        "editor.findMatchBackground": "#00ff6640",
        "editor.findMatchHighlightBackground": "#00ff6620",
        "editorCursor.foreground": "#00ff66",
        "editorLineNumber.foreground": "#333333",
        "editorLineNumber.activeForeground": "#00ff66",
        "editor.inactiveSelectionBackground": "#00ff6615",
        "scrollbar.shadow": "#00000000",
        "scrollbarSlider.background": "#ffffff10",
        "scrollbarSlider.hoverBackground": "#00ff6630",
        "editorWidget.background": "#0a0a0a",
        "editorWidget.border": "#00ff6640",
        "input.background": "#111111",
        "input.foreground": "#e0e0e0",
        "input.border": "#333333",
      },
    });
    monaco.editor.setTheme("promptos-dark");

    // TypeScript config
    monaco.languages.typescript.typescriptDefaults.setCompilerOptions({
      target: monaco.languages.typescript.ScriptTarget.ESNext,
      allowNonTsExtensions: true,
      moduleResolution: monaco.languages.typescript.ModuleResolutionKind.NodeJs,
      module: monaco.languages.typescript.ModuleKind.CommonJS,
      jsx: monaco.languages.typescript.JsxEmit.React,
      allowJs: true,
    });

    // Ctrl+S save
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
      const tab = tabs.find((t) => t.path === activeTab);
      if (tab) onSave(tab.path, editor.getValue());
    });

    // Format with Ctrl+Shift+F
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.KeyF, () => {
      editor.getAction("editor.action.formatDocument")?.run();
    });
  };

  const handleChange = useCallback((value: string | undefined) => {
    if (!activeTab || value === undefined) return;
    onChange(activeTab, value);
    // Auto-save after 800ms debounce
    const existing = saveTimers.current.get(activeTab);
    if (existing) clearTimeout(existing);
    const timer = setTimeout(() => { onSave(activeTab, value); }, 800);
    saveTimers.current.set(activeTab, timer);
  }, [activeTab, onChange, onSave]);

  useEffect(() => () => { saveTimers.current.forEach(clearTimeout); }, []);

  return (
    <div className="flex flex-col h-full bg-black overflow-hidden">
      {/* Tabs */}
      <div className="flex items-end overflow-x-auto shrink-0 border-b border-white/5" style={{ minHeight: 36 }}>
        {tabs.map((tab) => (
          <div key={tab.path}
            className={`group flex items-center gap-1.5 px-3 py-1.5 border-r border-white/5 cursor-pointer shrink-0 text-xs font-mono transition-colors ${tab.path === activeTab ? "bg-black text-white border-t-2 border-t-[#00ff66]" : "bg-[#060606] text-gray-500 hover:text-gray-300"}`}
            style={{ maxWidth: 180 }}
            onClick={() => onTabChange(tab.path)}
          >
            <span className="truncate">{tab.path.split("/").pop()}</span>
            <button
              onClick={(e) => { e.stopPropagation(); onTabClose(tab.path); }}
              className={`shrink-0 rounded p-0.5 transition-opacity ${tab.dirty ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}
            >
              {tab.dirty ? <Circle size={8} className="text-[#00ff66] fill-[#00ff66]" /> : <X size={10} />}
            </button>
          </div>
        ))}
        {tabs.length === 0 && (
          <div className="px-4 py-2 text-xs text-gray-600 font-mono">No files open — click a file to edit</div>
        )}
      </div>

      {/* Editor */}
      <div className="flex-1 overflow-hidden">
        {active ? (
          <Editor
            key={active.path}
            height="100%"
            language={detectLanguage(active.path)}
            value={active.content}
            onMount={handleMount}
            onChange={handleChange}
            options={{
              fontSize: 13,
              fontFamily: '"JetBrains Mono", "Fira Code", "Cascadia Code", monospace',
              fontLigatures: true,
              lineNumbers: "on",
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              wordWrap: "on",
              tabSize: 2,
              renderWhitespace: "selection",
              smoothScrolling: true,
              cursorSmoothCaretAnimation: "on",
              cursorBlinking: "phase",
              bracketPairColorization: { enabled: true },
              guides: { bracketPairs: true, indentation: true },
              suggest: { showKeywords: true, showSnippets: true },
              quickSuggestions: { other: true, comments: true, strings: true },
              inlineSuggest: { enabled: true },
              formatOnPaste: true,
              renderLineHighlight: "line",
              padding: { top: 12, bottom: 12 },
              overviewRulerBorder: false,
              contextmenu: true,
            }}
          />
        ) : (
          <div className="h-full flex flex-col items-center justify-center gap-3 text-gray-600">
            <div className="text-4xl">⌨️</div>
            <p className="text-sm font-mono">Select a file from the explorer</p>
            <p className="text-xs text-gray-700 font-mono">or create a new file with the + button</p>
          </div>
        )}
      </div>

      {/* Status bar */}
      {active && (
        <div className="flex items-center justify-between px-3 py-0.5 border-t border-white/5 shrink-0 bg-[#020202]">
          <span className="text-[10px] font-mono text-gray-600 truncate">{active.path}</span>
          <div className="flex items-center gap-3 shrink-0">
            <span className="text-[10px] font-mono text-gray-700">{detectLanguage(active.path)}</span>
            {active.dirty && <span className="text-[10px] font-mono text-[#00ff66]">● unsaved</span>}
          </div>
        </div>
      )}
    </div>
  );
}
