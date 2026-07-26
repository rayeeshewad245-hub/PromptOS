import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, FolderOpen, Trash2, Copy, Edit2, Loader2, Github, Sparkles, Code2, Globe, Terminal, X, Check, AlertCircle } from "lucide-react";
import { projectsApi, githubApi, aiApi, type Project, type GithubUser } from "@/lib/ide-api";
import { HamburgerButton } from "@/components/cyber-sidebar";

const FRAMEWORKS = [
  { id: "html",   label: "HTML / CSS / JS", icon: "🌐", desc: "Vanilla web project" },
  { id: "node",   label: "Node.js",          icon: "🟢", desc: "Server-side JavaScript" },
  { id: "react",  label: "React + Vite",     icon: "⚛️",  desc: "Modern frontend framework" },
];

type ModalTab = "blank" | "github" | "ai";

export default function ProjectsPage() {
  const [, setLocation] = useLocation();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [modalTab, setModalTab] = useState<ModalTab>("blank");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Blank project form
  const [name, setName] = useState("");
  const [framework, setFramework] = useState("html");
  const [description, setDescription] = useState("");

  // GitHub clone form
  const [ghUser, setGhUser] = useState<GithubUser | null>(null);
  const [ghRepos, setGhRepos] = useState<{ full_name: string; description: string; private: boolean; default_branch: string; html_url: string; id: number }[]>([]);
  const [repoUrl, setRepoUrl] = useState("");

  // AI generate form
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiFramework, setAiFramework] = useState("html");
  const [aiProgress, setAiProgress] = useState<string[]>([]);

  // Delete/rename state
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameVal, setRenameVal] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const { projects: p } = await projectsApi.list();
      setProjects(p.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()));
    } catch {}
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (modalTab === "github" && !ghUser) {
      githubApi.me().then((r) => {
        if (r.connected && r.githubUser) {
          setGhUser(r.githubUser);
          githubApi.repos().then((rr) => setGhRepos(rr.repos));
        }
      });
    }
  }, [modalTab, ghUser]);

  const createBlank = async () => {
    if (!name.trim()) return;
    setCreating(true); setError(null);
    try {
      const { project } = await projectsApi.create({ name: name.trim(), description, framework });
      setShowModal(false); setName(""); setDescription(""); setFramework("html");
      setLocation(`/workspace/${project.id}`);
    } catch (e) { setError(String(e)); }
    finally { setCreating(false); }
  };

  const cloneRepo = async (url: string, repoName?: string) => {
    setCreating(true); setError(null);
    try {
      const { project } = await githubApi.clone(url, repoName);
      setShowModal(false);
      setLocation(`/workspace/${project.id}`);
    } catch (e) { setError(String(e)); }
    finally { setCreating(false); }
  };

  const generateWithAI = async () => {
    if (!aiPrompt.trim()) return;
    setCreating(true); setError(null); setAiProgress([]);
    try {
      const r = await aiApi.generateProjectStream(aiPrompt.trim(), aiFramework as "html" | "node" | "react");
      if (!r.body) throw new Error("No response");
      const reader = r.body.getReader();
      const dec = new TextDecoder();
      let projectId = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        for (const line of dec.decode(value).split("\n")) {
          if (!line.startsWith("data: ")) continue;
          try {
            const d = JSON.parse(line.slice(6));
            if (d.type === "project") projectId = d.projectId;
            if (d.type === "file") setAiProgress((p) => [...p, `✅ ${d.path}`]);
            if (d.type === "done") { setShowModal(false); setLocation(`/workspace/${d.projectId}`); }
            if (d.type === "error") setError(d.error);
          } catch {}
        }
      }
    } catch (e) { setError(String(e)); }
    finally { setCreating(false); }
  };

  const deleteProject = async (id: string) => {
    await projectsApi.delete(id);
    setProjects((p) => p.filter((x) => x.id !== id));
    setDeletingId(null);
  };

  const duplicateProject = async (id: string) => {
    const { project } = await projectsApi.duplicate(id);
    setProjects((p) => [project, ...p]);
  };

  const renameProject = async (id: string) => {
    if (!renameVal.trim()) return;
    const { project } = await projectsApi.update(id, { name: renameVal.trim() });
    setProjects((p) => p.map((x) => x.id === id ? project : x));
    setRenamingId(null);
  };

  const timeAgo = (iso: string) => {
    const d = new Date(iso);
    const diff = Date.now() - d.getTime();
    if (diff < 60000) return "just now";
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return `${Math.floor(diff / 86400000)}d ago`;
  };

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Nav */}
      <nav className="sticky top-0 z-40 flex items-center gap-3 px-4 h-14 border-b border-white/5 bg-black/80 backdrop-blur-xl">
        <HamburgerButton />
        <span className="text-[10px] font-bold text-[#00ff66]">⬡</span>
        <span className="text-sm font-bold text-white font-mono">Projects</span>
        <div className="flex-1" />
        <button onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-[#00ff66] text-black text-sm font-bold font-mono rounded-lg hover:bg-[#00ff66]/90 transition-all">
          <Plus size={14} /> New Project
        </button>
      </nav>

      <div className="max-w-6xl mx-auto px-6 py-8">
        {loading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 size={20} className="animate-spin text-[#00ff66]" />
          </div>
        ) : projects.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <div className="w-20 h-20 rounded-3xl bg-[#00ff66]/10 border border-[#00ff66]/20 flex items-center justify-center">
              <Code2 size={32} className="text-[#00ff66]" />
            </div>
            <h2 className="text-xl font-bold text-white font-mono">No projects yet</h2>
            <p className="text-sm text-gray-500 font-mono">Create your first project to get started</p>
            <button onClick={() => setShowModal(true)}
              className="flex items-center gap-2 px-6 py-3 bg-[#00ff66]/15 border border-[#00ff66]/30 text-[#00ff66] font-mono font-bold rounded-xl hover:bg-[#00ff66]/25 transition-all">
              <Plus size={16} /> Create Project
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {/* New project card */}
            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
              onClick={() => setShowModal(true)}
              className="aspect-[4/3] flex flex-col items-center justify-center gap-2 border-2 border-dashed border-white/10 rounded-xl hover:border-[#00ff66]/40 hover:bg-[#00ff66]/5 transition-all text-gray-600 hover:text-[#00ff66]">
              <Plus size={24} />
              <span className="text-xs font-mono font-bold">New Project</span>
            </motion.button>

            {projects.map((project) => (
              <motion.div key={project.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                className="group relative aspect-[4/3] flex flex-col rounded-xl border border-white/8 bg-[#020202] hover:border-[#00ff66]/30 hover:bg-[#00ff66]/3 transition-all overflow-hidden cursor-pointer"
                onClick={() => setLocation(`/workspace/${project.id}`)}>

                {/* Project preview area */}
                <div className="flex-1 flex items-center justify-center bg-[#060606] relative">
                  <div className="text-3xl opacity-40">
                    {project.framework === "react" ? "⚛️" : project.framework === "node" ? "🟢" : "🌐"}
                  </div>
                  {/* Framework badge */}
                  <span className="absolute top-2 right-2 text-[9px] font-mono text-gray-600 bg-black/50 px-1.5 py-0.5 rounded">
                    {project.framework}
                  </span>
                </div>

                {/* Info */}
                <div className="p-3 border-t border-white/5">
                  {renamingId === project.id ? (
                    <input autoFocus value={renameVal} onChange={(e) => setRenameVal(e.target.value)}
                      onBlur={() => renameProject(project.id)}
                      onKeyDown={(e) => { if (e.key === "Enter") renameProject(project.id); if (e.key === "Escape") setRenamingId(null); }}
                      onClick={(e) => e.stopPropagation()}
                      className="w-full bg-transparent border-b border-[#00ff66]/40 text-sm font-bold text-white font-mono outline-none" />
                  ) : (
                    <p className="text-sm font-bold text-white font-mono truncate">{project.name}</p>
                  )}
                  <p className="text-[10px] text-gray-600 font-mono mt-0.5">{timeAgo(project.updatedAt)}</p>
                </div>

                {/* Action buttons (on hover) */}
                <div className="absolute top-2 left-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
                  <button title="Rename" onClick={() => { setRenamingId(project.id); setRenameVal(project.name); }}
                    className="p-1 bg-black/70 rounded hover:text-[#00ff66] text-gray-400"><Edit2 size={10} /></button>
                  <button title="Duplicate" onClick={() => duplicateProject(project.id)}
                    className="p-1 bg-black/70 rounded hover:text-[#00ff66] text-gray-400"><Copy size={10} /></button>
                  <button title="Delete" onClick={() => setDeletingId(project.id)}
                    className="p-1 bg-black/70 rounded hover:text-red-400 text-gray-400"><Trash2 size={10} /></button>
                </div>

                {/* Delete confirm overlay */}
                {deletingId === project.id && (
                  <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center gap-2" onClick={(e) => e.stopPropagation()}>
                    <p className="text-xs font-mono text-white">Delete "{project.name}"?</p>
                    <div className="flex gap-2">
                      <button onClick={() => setDeletingId(null)} className="px-3 py-1 bg-white/10 rounded text-xs font-mono text-gray-300 hover:bg-white/20">Cancel</button>
                      <button onClick={() => deleteProject(project.id)} className="px-3 py-1 bg-red-500/20 border border-red-500/40 rounded text-xs font-mono text-red-400 hover:bg-red-500/30">Delete</button>
                    </div>
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* ── Create Modal ── */}
      <AnimatePresence>
        {showModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ background: "rgba(0,0,0,0.85)", backdropFilter: "blur(12px)" }}
            onClick={() => !creating && setShowModal(false)}>
            <motion.div initial={{ opacity: 0, scale: 0.92, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-lg bg-[#020202] border border-white/10 rounded-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}>
              {/* Modal tabs */}
              <div className="flex border-b border-white/5">
                <button onClick={() => setModalTab("blank")}
                  className={`flex items-center gap-1.5 px-4 py-3 text-xs font-mono font-bold transition-colors ${modalTab === "blank" ? "text-[#00ff66] border-b-2 border-[#00ff66]" : "text-gray-500 hover:text-gray-300"}`}>
                  <Code2 size={13} /> Blank
                </button>
                <button onClick={() => setModalTab("github")}
                  className={`flex items-center gap-1.5 px-4 py-3 text-xs font-mono font-bold transition-colors ${modalTab === "github" ? "text-[#00ff66] border-b-2 border-[#00ff66]" : "text-gray-500 hover:text-gray-300"}`}>
                  <Github size={13} /> GitHub
                </button>
                <button onClick={() => setModalTab("ai")}
                  className={`flex items-center gap-1.5 px-4 py-3 text-xs font-mono font-bold transition-colors ${modalTab === "ai" ? "text-[#00ff66] border-b-2 border-[#00ff66]" : "text-gray-500 hover:text-gray-300"}`}>
                  <Sparkles size={13} /> AI Generate
                </button>
                <div className="flex-1" />
                <button onClick={() => setShowModal(false)} className="px-3 text-gray-600 hover:text-gray-300"><X size={14} /></button>
              </div>

              <div className="p-6 space-y-4">
                {error && (
                  <div className="flex items-center gap-2 px-3 py-2 bg-red-500/10 border border-red-500/20 rounded text-xs font-mono text-red-400">
                    <AlertCircle size={12} /> {error}
                  </div>
                )}

                {/* Blank project */}
                {modalTab === "blank" && (
                  <>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-mono text-gray-500 uppercase tracking-wider">Project Name</label>
                      <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="my-awesome-project"
                        onKeyDown={(e) => { if (e.key === "Enter") createBlank(); }}
                        className="w-full bg-[#0a0a0a] border border-white/10 rounded-lg px-3 py-2 text-sm text-white font-mono outline-none focus:border-[#00ff66]/40" />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-mono text-gray-500 uppercase tracking-wider">Framework</label>
                      <div className="grid grid-cols-3 gap-2">
                        {FRAMEWORKS.map((f) => (
                          <button key={f.id} onClick={() => setFramework(f.id)}
                            className={`flex flex-col items-center gap-1 p-3 rounded-lg border text-xs font-mono transition-all ${framework === f.id ? "border-[#00ff66]/40 bg-[#00ff66]/8 text-[#00ff66]" : "border-white/8 text-gray-500 hover:border-white/20 hover:text-gray-300"}`}>
                            <span className="text-lg">{f.icon}</span>
                            <span className="font-bold">{f.label}</span>
                            <span className="text-[9px] text-gray-600">{f.desc}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-mono text-gray-500 uppercase tracking-wider">Description (optional)</label>
                      <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What are you building?"
                        className="w-full bg-[#0a0a0a] border border-white/10 rounded-lg px-3 py-2 text-sm text-white font-mono outline-none focus:border-[#00ff66]/40" />
                    </div>
                    <button onClick={createBlank} disabled={!name.trim() || creating}
                      className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#00ff66] text-black font-bold font-mono text-sm rounded-lg hover:bg-[#00ff66]/90 disabled:opacity-50 transition-all">
                      {creating ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                      Create Project
                    </button>
                  </>
                )}

                {/* GitHub */}
                {modalTab === "github" && (
                  <>
                    {!ghUser ? (
                      <div className="text-center py-4 space-y-3">
                        <p className="text-sm text-gray-500 font-mono">Connect GitHub in Settings → GitHub to import repositories</p>
                        <button onClick={() => setLocation("/settings")} className="px-4 py-2 border border-[#00ff66]/30 text-[#00ff66] text-xs font-mono rounded-lg hover:bg-[#00ff66]/10">
                          Go to Settings
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-2 px-3 py-2 bg-[#00ff66]/8 border border-[#00ff66]/20 rounded text-xs font-mono text-[#00ff66]">
                          <Check size={11} /> Connected as {ghUser.login}
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-mono text-gray-500 uppercase tracking-wider">Repo URL</label>
                          <input value={repoUrl} onChange={(e) => setRepoUrl(e.target.value)} placeholder="https://github.com/user/repo"
                            className="w-full bg-[#0a0a0a] border border-white/10 rounded-lg px-3 py-2 text-sm text-white font-mono outline-none focus:border-[#00ff66]/40" />
                        </div>
                        {ghRepos.length > 0 && (
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-mono text-gray-500 uppercase tracking-wider">Or pick a repo</label>
                            <div className="max-h-48 overflow-y-auto space-y-1 border border-white/5 rounded-lg p-1">
                              {ghRepos.map((repo) => (
                                <button key={repo.id} onClick={() => cloneRepo(repo.html_url)}
                                  className="w-full flex items-center gap-2 px-2 py-1.5 rounded text-left hover:bg-white/5 transition-colors">
                                  <Github size={11} className="text-gray-500 shrink-0" />
                                  <span className="text-xs font-mono text-gray-300 truncate">{repo.full_name}</span>
                                  {repo.private && <span className="text-[9px] font-mono text-gray-600 ml-auto shrink-0">private</span>}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                        <button onClick={() => cloneRepo(repoUrl)} disabled={!repoUrl.trim() || creating}
                          className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#00ff66] text-black font-bold font-mono text-sm rounded-lg hover:bg-[#00ff66]/90 disabled:opacity-50 transition-all">
                          {creating ? <Loader2 size={14} className="animate-spin" /> : <Github size={14} />}
                          Clone Repository
                        </button>
                      </>
                    )}
                  </>
                )}

                {/* AI Generate */}
                {modalTab === "ai" && (
                  <>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-mono text-gray-500 uppercase tracking-wider">Describe your project</label>
                      <textarea value={aiPrompt} onChange={(e) => setAiPrompt(e.target.value)} placeholder="A landing page for a SaaS productivity tool with a dark theme, hero section, features grid, and pricing table..."
                        rows={4} className="w-full bg-[#0a0a0a] border border-white/10 rounded-lg px-3 py-2 text-sm text-white font-mono outline-none focus:border-[#00ff66]/40 resize-none" />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-mono text-gray-500 uppercase tracking-wider">Framework</label>
                      <div className="flex gap-2">
                        {FRAMEWORKS.slice(0, 2).map((f) => (
                          <button key={f.id} onClick={() => setAiFramework(f.id)}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded border text-xs font-mono transition-all ${aiFramework === f.id ? "border-[#00ff66]/40 bg-[#00ff66]/8 text-[#00ff66]" : "border-white/8 text-gray-500 hover:border-white/20"}`}>
                            {f.icon} {f.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    {aiProgress.length > 0 && (
                      <div className="bg-[#020202] border border-white/5 rounded-lg p-2 font-mono text-[10px] space-y-0.5 max-h-32 overflow-y-auto">
                        {aiProgress.map((l, i) => <div key={i} className="text-[#00ff66]">{l}</div>)}
                        {creating && <div className="flex items-center gap-1 text-gray-500"><Loader2 size={8} className="animate-spin" /> Generating...</div>}
                      </div>
                    )}
                    <button onClick={generateWithAI} disabled={!aiPrompt.trim() || creating}
                      className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#00ff66] text-black font-bold font-mono text-sm rounded-lg hover:bg-[#00ff66]/90 disabled:opacity-50 transition-all">
                      {creating ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                      Generate with AI
                    </button>
                  </>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
