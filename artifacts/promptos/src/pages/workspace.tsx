import { useState, useEffect, useCallback, useRef } from "react";
import { useParams, useLocation } from "wouter";
import { PanelGroup, Panel, PanelResizeHandle } from "react-resizable-panels";
import { Files, GitBranch, Rocket, Sparkles, Search, Settings, ArrowLeft, Terminal as TerminalIcon, Eye, EyeOff, Loader2, Save } from "lucide-react";
import FileTree from "@/components/ide/FileTree";
import MonacoEditor, { type EditorTab } from "@/components/ide/MonacoEditor";
import Terminal from "@/components/ide/Terminal";
import LivePreview from "@/components/ide/LivePreview";
import GitPanel from "@/components/ide/GitPanel";
import AIAssistant from "@/components/ide/AIAssistant";
import DeployPanel from "@/components/ide/DeployPanel";
import { filesApi, projectsApi, type FileNode, type Project } from "@/lib/ide-api";

type SidePanel = "files" | "git" | "deploy" | "search";

export default function WorkspacePage() {
  const { id: projectId } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();

  // Project
  const [project, setProject] = useState<Project | null>(null);
  const [tree, setTree] = useState<FileNode[]>([]);
  const [loadingTree, setLoadingTree] = useState(true);

  // Editor
  const [tabs, setTabs] = useState<EditorTab[]>([]);
  const [activeTab, setActiveTab] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Panels
  const [sidePanel, setSidePanel] = useState<SidePanel>("files");
  const [showPreview, setShowPreview] = useState(true);
  const [showTerminal, setShowTerminal] = useState(true);
  const [showAI, setShowAI] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Load project info
  useEffect(() => {
    if (!projectId) return;
    projectsApi.get(projectId).then((r) => setProject(r.project)).catch(() => setLocation("/projects"));
  }, [projectId]);

  // Load file tree
  const refreshTree = useCallback(async () => {
    if (!projectId) return;
    setLoadingTree(true);
    try {
      const { tree: t } = await filesApi.list(projectId);
      setTree(t);
    } catch {}
    finally { setLoadingTree(false); }
  }, [projectId]);

  useEffect(() => { refreshTree(); }, [refreshTree]);

  // Open a file in the editor
  const openFile = useCallback(async (path: string) => {
    if (!projectId) return;
    // If already open, just activate it
    const existing = tabs.find((t) => t.path === path);
    if (existing) { setActiveTab(path); return; }
    try {
      const { content } = await filesApi.get(projectId, path);
      const ext = path.split(".").pop()?.toLowerCase() ?? "";
      const langMap: Record<string, string> = { ts: "typescript", tsx: "typescript", js: "javascript", jsx: "javascript", html: "html", css: "css", json: "json", md: "markdown", py: "python", sh: "shell", yml: "yaml", yaml: "yaml" };
      const language = langMap[ext] ?? "plaintext";
      setTabs((prev) => [...prev, { path, content, language, dirty: false }]);
      setActiveTab(path);
    } catch {}
  }, [projectId, tabs]);

  // Track editor changes
  const handleEditorChange = useCallback((path: string, content: string) => {
    setTabs((prev) => prev.map((t) => t.path === path ? { ...t, content, dirty: true } : t));
  }, []);

  // Save file
  const handleSave = useCallback(async (path: string, content: string) => {
    if (!projectId) return;
    setSaving(true);
    try {
      await filesApi.update(projectId, path, content);
      setTabs((prev) => prev.map((t) => t.path === path ? { ...t, dirty: false } : t));
    } catch {}
    finally { setSaving(false); }
  }, [projectId]);

  // Close tab
  const closeTab = useCallback((path: string) => {
    setTabs((prev) => {
      const next = prev.filter((t) => t.path !== path);
      if (activeTab === path) setActiveTab(next[next.length - 1]?.path ?? null);
      return next;
    });
  }, [activeTab]);

  // Create file/folder
  const handleCreate = useCallback(async (path: string, type: "file" | "directory") => {
    if (!projectId) return;
    await filesApi.create(projectId, { path, type });
    await refreshTree();
    if (type === "file") openFile(path);
  }, [projectId, refreshTree, openFile]);

  // Rename
  const handleRename = useCallback(async (oldPath: string, newPath: string) => {
    if (!projectId) return;
    await filesApi.rename(projectId, oldPath, newPath);
    setTabs((prev) => prev.map((t) => t.path === oldPath ? { ...t, path: newPath } : t));
    if (activeTab === oldPath) setActiveTab(newPath);
    await refreshTree();
  }, [projectId, refreshTree, activeTab]);

  // Delete
  const handleDelete = useCallback(async (path: string) => {
    if (!projectId) return;
    await filesApi.delete(projectId, path);
    closeTab(path);
    await refreshTree();
  }, [projectId, refreshTree, closeTab]);

  // AI apply
  const handleAIApply = useCallback((code: string) => {
    if (!activeTab) return;
    setTabs((prev) => prev.map((t) => t.path === activeTab ? { ...t, content: code, dirty: true } : t));
  }, [activeTab]);

  const activeTabData = tabs.find((t) => t.path === activeTab);

  const SIDE_ICONS: { id: SidePanel; icon: React.ReactNode; label: string }[] = [
    { id: "files",  icon: <Files size={16} />,     label: "Explorer" },
    { id: "git",    icon: <GitBranch size={16} />, label: "Git" },
    { id: "deploy", icon: <Rocket size={16} />,    label: "Deploy" },
    { id: "search", icon: <Search size={16} />,    label: "Search" },
  ];

  if (!project) {
    return (
      <div className="h-screen flex items-center justify-center bg-black">
        <Loader2 size={20} className="animate-spin text-[#00ff66]" />
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-black overflow-hidden" style={{ fontFamily: '"JetBrains Mono", monospace' }}>
      {/* ── Top Header ── */}
      <header className="flex items-center gap-2 px-3 h-10 border-b border-white/5 bg-[#020202] shrink-0 z-10">
        <button onClick={() => setLocation("/projects")} className="flex items-center gap-1 text-gray-500 hover:text-[#00ff66] transition-colors">
          <ArrowLeft size={13} />
        </button>
        <div className="w-px h-4 bg-white/10" />
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] font-bold text-[#00ff66]">⬡</span>
          <span className="text-xs font-bold text-white">{project.name}</span>
          <span className="text-[10px] text-gray-600 font-mono px-1.5 py-0.5 bg-white/5 rounded">{project.framework}</span>
        </div>
        {saving && (
          <div className="flex items-center gap-1 text-[10px] text-gray-500 font-mono">
            <Save size={9} /> saving...
          </div>
        )}
        <div className="flex-1" />
        <button onClick={() => setShowAI((v) => !v)}
          className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] font-mono transition-all ${showAI ? "bg-[#00ff66]/15 text-[#00ff66] border border-[#00ff66]/30" : "text-gray-500 hover:text-gray-300"}`}>
          <Sparkles size={11} /> AI
        </button>
        <button onClick={() => setShowTerminal((v) => !v)}
          className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] font-mono transition-all ${showTerminal ? "bg-white/10 text-white" : "text-gray-500 hover:text-gray-300"}`}>
          <TerminalIcon size={11} /> Terminal
        </button>
        <button onClick={() => setShowPreview((v) => !v)}
          className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] font-mono transition-all ${showPreview ? "bg-white/10 text-white" : "text-gray-500 hover:text-gray-300"}`}>
          {showPreview ? <EyeOff size={11} /> : <Eye size={11} />} Preview
        </button>
        <button onClick={() => setLocation("/settings")} className="p-1 text-gray-500 hover:text-gray-300 rounded">
          <Settings size={13} />
        </button>
      </header>

      {/* ── Main layout ── */}
      <div className="flex flex-1 overflow-hidden">
        {/* Activity bar */}
        <div className="flex flex-col items-center gap-1 w-10 border-r border-white/5 bg-[#020202] py-2 shrink-0">
          {SIDE_ICONS.map(({ id, icon, label }) => (
            <button key={id} title={label} onClick={() => setSidePanel(id)}
              className={`flex items-center justify-center w-8 h-8 rounded transition-all ${sidePanel === id ? "text-[#00ff66] bg-[#00ff66]/10" : "text-gray-600 hover:text-gray-300"}`}>
              {icon}
            </button>
          ))}
        </div>

        {/* Side panel */}
        <div className="w-56 border-r border-white/5 bg-[#020202] overflow-hidden shrink-0 flex flex-col">
          {sidePanel === "search" && (
            <div className="p-2 border-b border-white/5">
              <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search files..."
                className="w-full bg-[#0a0a0a] border border-white/10 rounded px-2 py-1 text-xs text-gray-300 font-mono outline-none focus:border-[#00ff66]/40" />
            </div>
          )}
          <div className="flex-1 overflow-hidden">
            {(sidePanel === "files" || sidePanel === "search") && (
              <FileTree tree={tree} activeFile={activeTab} onOpen={openFile} onCreate={handleCreate}
                onRename={handleRename} onDelete={handleDelete} onRefresh={refreshTree}
                projectId={projectId!} search={sidePanel === "search" ? searchQuery : ""} />
            )}
            {sidePanel === "git" && <GitPanel projectId={projectId!} />}
            {sidePanel === "deploy" && <DeployPanel projectId={projectId!} />}
          </div>
        </div>

        {/* Editor + Terminal + Preview */}
        <div className="flex-1 overflow-hidden flex">
          <PanelGroup direction="horizontal" className="flex-1">
            {/* Left: Editor + Terminal stacked */}
            <Panel defaultSize={showPreview ? 60 : 100} minSize={30}>
              <PanelGroup direction="vertical">
                {/* Editor */}
                <Panel defaultSize={showTerminal ? 65 : 100} minSize={20}>
                  <div className="flex h-full overflow-hidden">
                    <div className="flex-1 overflow-hidden">
                      <MonacoEditor
                        tabs={tabs}
                        activeTab={activeTab}
                        onTabChange={setActiveTab}
                        onTabClose={closeTab}
                        onChange={handleEditorChange}
                        onSave={handleSave}
                      />
                    </div>
                    {showAI && activeTabData && (
                      <div className="w-72 overflow-hidden border-l border-[#00ff66]/10">
                        <AIAssistant
                          code={activeTabData.content}
                          language={activeTabData.language}
                          onApply={handleAIApply}
                          onClose={() => setShowAI(false)}
                        />
                      </div>
                    )}
                  </div>
                </Panel>

                {/* Terminal */}
                {showTerminal && (
                  <>
                    <PanelResizeHandle className="h-1 bg-white/5 hover:bg-[#00ff66]/20 transition-colors cursor-row-resize" />
                    <Panel defaultSize={35} minSize={15}>
                      <Terminal projectId={projectId!} />
                    </Panel>
                  </>
                )}
              </PanelGroup>
            </Panel>

            {/* Right: Live preview */}
            {showPreview && (
              <>
                <PanelResizeHandle className="w-1 bg-white/5 hover:bg-[#00ff66]/20 transition-colors cursor-col-resize" />
                <Panel defaultSize={40} minSize={20}>
                  <LivePreview projectId={projectId!} />
                </Panel>
              </>
            )}
          </PanelGroup>
        </div>
      </div>
    </div>
  );
}
