import { useState, useEffect } from "react";
import { GitBranch, GitCommit, RefreshCw, Upload, Download, Plus, Loader2, CheckCircle, AlertCircle } from "lucide-react";
import { gitApi, type GitStatus, type GitCommit as Commit } from "@/lib/ide-api";

interface Props { projectId: string; }

type State = "idle" | "loading" | "success" | "error";

export default function GitPanel({ projectId }: Props) {
  const [status, setStatus] = useState<GitStatus | null>(null);
  const [log, setLog] = useState<Commit[]>([]);
  const [branches, setBranches] = useState<string[]>([]);
  const [currentBranch, setCurrentBranch] = useState("main");
  const [newBranch, setNewBranch] = useState("");
  const [commitMsg, setCommitMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [state, setState] = useState<State>("idle");
  const [message, setMessage] = useState("");
  const [tab, setTab] = useState<"changes" | "log">("changes");
  const [initialized, setInitialized] = useState(true);

  const notify = (s: State, m: string) => { setState(s); setMessage(m); setTimeout(() => setState("idle"), 4000); };

  const load = async () => {
    setLoading(true);
    try {
      const [s, l, b] = await Promise.all([
        gitApi.status(projectId),
        gitApi.log(projectId),
        gitApi.branches(projectId),
      ]);
      setStatus(s.status);
      setLog(l.log);
      setBranches(b.branches);
      setCurrentBranch(b.current);
      setInitialized(true);
    } catch {
      setInitialized(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [projectId]);

  const initRepo = async () => {
    setLoading(true);
    try {
      await gitApi.init(projectId);
      await load();
      notify("success", "Git repository initialized");
    } catch (e) { notify("error", String(e)); }
    finally { setLoading(false); }
  };

  const commit = async () => {
    if (!commitMsg.trim()) return;
    setLoading(true);
    try {
      const r = await gitApi.commit(projectId, commitMsg.trim());
      setCommitMsg("");
      await load();
      notify("success", `Committed: ${r.commit}`);
    } catch (e) { notify("error", String(e)); }
    finally { setLoading(false); }
  };

  const push = async () => {
    setLoading(true);
    try { await gitApi.push(projectId); notify("success", "Pushed to remote"); }
    catch (e) { notify("error", String(e)); }
    finally { setLoading(false); }
  };

  const pull = async () => {
    setLoading(true);
    try { await gitApi.pull(projectId); notify("success", "Pulled from remote"); await load(); }
    catch (e) { notify("error", String(e)); }
    finally { setLoading(false); }
  };

  const checkout = async (branch: string, create = false) => {
    setLoading(true);
    try { await gitApi.checkout(projectId, branch, create); setCurrentBranch(branch); await load(); }
    catch (e) { notify("error", String(e)); }
    finally { setLoading(false); }
  };

  const allChanged = [
    ...(status?.modified ?? []),
    ...(status?.not_added ?? []),
    ...(status?.created ?? []),
    ...(status?.deleted ?? []),
  ];

  return (
    <div className="flex flex-col h-full overflow-hidden text-sm">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-white/5 shrink-0">
        <div className="flex items-center gap-1.5">
          <GitBranch size={13} className="text-[#00ff66]" />
          <span className="text-xs font-mono font-bold text-gray-300">{currentBranch}</span>
        </div>
        <button onClick={load} disabled={loading} className="p-1 text-gray-500 hover:text-[#00ff66] rounded">
          <RefreshCw size={11} className={loading ? "animate-spin" : ""} />
        </button>
      </div>

      {/* Feedback */}
      {state !== "idle" && (
        <div className={`flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-mono border-b border-white/5 ${state === "success" ? "text-[#00ff66]" : "text-red-400"}`}>
          {state === "success" ? <CheckCircle size={10} /> : <AlertCircle size={10} />}
          {message}
        </div>
      )}

      <div className="flex-1 overflow-y-auto">
        {!initialized ? (
          <div className="p-4 text-center">
            <p className="text-xs text-gray-500 mb-3 font-mono">Not a git repository</p>
            <button onClick={initRepo} className="px-3 py-1.5 bg-[#00ff66]/10 border border-[#00ff66]/30 text-[#00ff66] text-xs font-mono rounded hover:bg-[#00ff66]/20">
              Initialize Repository
            </button>
          </div>
        ) : (
          <>
            {/* Tabs */}
            <div className="flex border-b border-white/5 shrink-0">
              {(["changes", "log"] as const).map((t) => (
                <button key={t} onClick={() => setTab(t)}
                  className={`flex-1 py-1.5 text-[10px] font-mono font-bold uppercase tracking-widest transition-colors ${tab === t ? "text-[#00ff66] border-b border-[#00ff66]" : "text-gray-600 hover:text-gray-400"}`}>
                  {t === "changes" ? `Changes ${allChanged.length > 0 ? `(${allChanged.length})` : ""}` : "Log"}
                </button>
              ))}
            </div>

            {tab === "changes" ? (
              <div className="p-3 space-y-3">
                {/* Branch management */}
                <div className="space-y-1.5">
                  <p className="text-[10px] font-mono text-gray-600 uppercase tracking-wider">Branches</p>
                  <div className="flex gap-1.5">
                    <select value={currentBranch} onChange={(e) => checkout(e.target.value)}
                      className="flex-1 bg-[#0a0a0a] border border-white/10 rounded text-xs text-gray-300 px-2 py-1 font-mono">
                      {branches.map((b) => <option key={b} value={b}>{b}</option>)}
                    </select>
                  </div>
                  <div className="flex gap-1.5">
                    <input value={newBranch} onChange={(e) => setNewBranch(e.target.value)} placeholder="new-branch-name"
                      className="flex-1 bg-[#0a0a0a] border border-white/10 rounded text-xs text-gray-300 px-2 py-1 font-mono outline-none focus:border-[#00ff66]/40" />
                    <button onClick={() => { if (newBranch) { checkout(newBranch, true); setNewBranch(""); } }}
                      className="px-2 py-1 bg-[#00ff66]/10 border border-[#00ff66]/20 text-[#00ff66] text-xs rounded hover:bg-[#00ff66]/20 font-mono">
                      <Plus size={10} />
                    </button>
                  </div>
                </div>

                {/* Changed files */}
                <div className="space-y-1">
                  <p className="text-[10px] font-mono text-gray-600 uppercase tracking-wider">Changed Files</p>
                  {allChanged.length === 0 ? (
                    <p className="text-[10px] text-gray-600 font-mono py-2">No changes</p>
                  ) : (
                    <div className="space-y-0.5 max-h-32 overflow-y-auto">
                      {allChanged.map((f) => (
                        <div key={f} className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-white/3 text-[10px] font-mono">
                          <span className={`w-3 font-bold ${status?.modified.includes(f) ? "text-yellow-400" : status?.created.includes(f) ? "text-[#00ff66]" : status?.deleted.includes(f) ? "text-red-400" : "text-gray-400"}`}>
                            {status?.modified.includes(f) ? "M" : status?.created.includes(f) ? "A" : status?.deleted.includes(f) ? "D" : "?"}
                          </span>
                          <span className="text-gray-400 truncate">{f}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Commit */}
                <div className="space-y-1.5">
                  <textarea value={commitMsg} onChange={(e) => setCommitMsg(e.target.value)} placeholder="Commit message..."
                    className="w-full bg-[#0a0a0a] border border-white/10 rounded text-xs text-gray-300 px-2 py-1.5 font-mono outline-none focus:border-[#00ff66]/40 resize-none" rows={2} />
                  <button onClick={commit} disabled={!commitMsg.trim() || loading}
                    className="w-full py-1.5 bg-[#00ff66]/15 border border-[#00ff66]/30 text-[#00ff66] text-xs font-mono rounded hover:bg-[#00ff66]/25 disabled:opacity-40 flex items-center justify-center gap-1.5">
                    {loading ? <Loader2 size={10} className="animate-spin" /> : <GitCommit size={10} />}
                    Commit All Changes
                  </button>
                </div>

                {/* Push / Pull */}
                <div className="flex gap-1.5">
                  <button onClick={push} disabled={loading} className="flex-1 flex items-center justify-center gap-1 py-1.5 bg-white/5 border border-white/10 text-gray-300 text-xs font-mono rounded hover:border-[#00ff66]/30 hover:text-[#00ff66] disabled:opacity-40">
                    <Upload size={10} /> Push
                  </button>
                  <button onClick={pull} disabled={loading} className="flex-1 flex items-center justify-center gap-1 py-1.5 bg-white/5 border border-white/10 text-gray-300 text-xs font-mono rounded hover:border-[#00ff66]/30 hover:text-[#00ff66] disabled:opacity-40">
                    <Download size={10} /> Pull
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-2 space-y-0.5">
                {log.length === 0 ? (
                  <p className="text-[10px] text-gray-600 font-mono py-4 text-center">No commits yet</p>
                ) : (
                  log.map((c) => (
                    <div key={c.hash} className="px-2 py-1.5 rounded hover:bg-white/3 cursor-default">
                      <p className="text-[10px] text-gray-300 font-mono truncate">{c.message}</p>
                      <div className="flex gap-2 mt-0.5">
                        <span className="text-[9px] text-[#00ff66] font-mono">{c.hash.slice(0, 7)}</span>
                        <span className="text-[9px] text-gray-600 font-mono">{c.author_name}</span>
                        <span className="text-[9px] text-gray-700 font-mono">{new Date(c.date).toLocaleDateString()}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
