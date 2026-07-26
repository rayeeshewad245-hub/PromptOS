import { useState, useEffect } from "react";
import { Rocket, Loader2, CheckCircle, AlertCircle, ExternalLink, Clock } from "lucide-react";
import { deployApi, type Deployment } from "@/lib/ide-api";

interface Props { projectId: string; }

export default function DeployPanel({ projectId }: Props) {
  const [deployments, setDeployments] = useState<Deployment[]>([]);
  const [deploying, setDeploying] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const [liveUrl, setLiveUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    deployApi.list(projectId).then((r) => setDeployments(r.deployments)).catch(() => {});
  }, [projectId]);

  const deploy = async () => {
    setDeploying(true);
    setLog([]);
    setLiveUrl(null);
    setError(null);

    try {
      const { deployment } = await deployApi.deploy(projectId);
      const url = deployApi.logUrl(projectId, deployment.id);
      const es = new EventSource(url, { withCredentials: true });

      es.onmessage = (e) => {
        try {
          const d = JSON.parse(e.data);
          if (d.type === "log") setLog((l) => [...l, d.line]);
          if (d.type === "done") {
            setLiveUrl(d.url);
            setDeploying(false);
            deployApi.list(projectId).then((r) => setDeployments(r.deployments)).catch(() => {});
            es.close();
          }
          if (d.type === "error") {
            setError(d.error ?? "Deployment failed");
            setDeploying(false);
            es.close();
          }
        } catch {}
      };
      es.onerror = () => {
        setError("Connection lost");
        setDeploying(false);
        es.close();
      };
    } catch (e) {
      setError(String(e));
      setDeploying(false);
    }
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="flex items-center gap-2 px-3 py-2 border-b border-white/5 shrink-0">
        <Rocket size={13} className="text-[#00ff66]" />
        <span className="text-xs font-mono font-bold text-gray-300">Deploy</span>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {/* Deploy button */}
        <button onClick={deploy} disabled={deploying}
          className="w-full flex items-center justify-center gap-2 py-3 bg-[#00ff66]/15 border border-[#00ff66]/30 text-[#00ff66] font-mono text-sm rounded-lg hover:bg-[#00ff66]/25 disabled:opacity-50 transition-all">
          {deploying ? <Loader2 size={14} className="animate-spin" /> : <Rocket size={14} />}
          {deploying ? "Deploying..." : "Deploy Project"}
        </button>

        {/* Log output */}
        {(log.length > 0 || deploying) && (
          <div className="bg-[#020202] border border-white/5 rounded p-2 space-y-0.5 font-mono text-[10px]">
            {log.map((line, i) => (
              <div key={i} className={`${line.includes("❌") ? "text-red-400" : line.includes("✅") || line.includes("🎉") ? "text-[#00ff66]" : "text-gray-400"}`}>
                {line}
              </div>
            ))}
            {deploying && <div className="flex items-center gap-1 text-gray-500"><Loader2 size={9} className="animate-spin" /> Running...</div>}
          </div>
        )}

        {/* Success */}
        {liveUrl && (
          <div className="flex items-center justify-between p-3 bg-[#00ff66]/8 border border-[#00ff66]/20 rounded">
            <div className="flex items-center gap-2">
              <CheckCircle size={14} className="text-[#00ff66]" />
              <span className="text-xs font-mono text-[#00ff66]">Live!</span>
            </div>
            <a href={liveUrl} target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1 text-xs font-mono text-[#00ff66] hover:underline">
              Open <ExternalLink size={10} />
            </a>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="flex items-center gap-2 p-3 bg-red-500/8 border border-red-500/20 rounded">
            <AlertCircle size={14} className="text-red-400" />
            <span className="text-xs font-mono text-red-400">{error}</span>
          </div>
        )}

        {/* Deployment history */}
        {deployments.length > 0 && (
          <div>
            <p className="text-[10px] font-mono text-gray-600 uppercase tracking-wider mb-2">History</p>
            <div className="space-y-1.5">
              {deployments.slice(0, 10).map((d) => (
                <div key={d.id} className="flex items-center justify-between px-2 py-1.5 bg-white/3 border border-white/5 rounded text-[10px] font-mono">
                  <div className="flex items-center gap-1.5">
                    {d.status === "live" ? <CheckCircle size={9} className="text-[#00ff66]" /> : d.status === "failed" ? <AlertCircle size={9} className="text-red-400" /> : <Clock size={9} className="text-yellow-400" />}
                    <span className={d.status === "live" ? "text-[#00ff66]" : d.status === "failed" ? "text-red-400" : "text-yellow-400"}>{d.status}</span>
                    <span className="text-gray-600">{new Date(d.createdAt).toLocaleString()}</span>
                  </div>
                  {d.url && d.status === "live" && (
                    <a href={d.url} target="_blank" rel="noopener noreferrer" className="text-gray-500 hover:text-[#00ff66]">
                      <ExternalLink size={9} />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
