/** Canva Design Button integration */

const CANVA_API_KEY_STORAGE = "promptos_canva_api_key";

export function getCanvaApiKey(): string | null {
  try { return localStorage.getItem(CANVA_API_KEY_STORAGE); } catch { return null; }
}

export function setCanvaApiKey(key: string): void {
  try { localStorage.setItem(CANVA_API_KEY_STORAGE, key); } catch {}
}

export function clearCanvaApiKey(): void {
  try { localStorage.removeItem(CANVA_API_KEY_STORAGE); } catch {}
}

type CanvaSDK = {
  DesignButton: {
    initialize: (cfg: { apiKey: string }) => Promise<{
      createDesign: (opts: {
        design: { type: "Presentation" | "Logo" | "Flyer" | "Website" };
        editor: { publishLabel?: string };
        onDesignOpen?: (d: { designId: string }) => void;
        onDesignPublish?: (d: { exportUrl: string }) => void;
        onDesignClose?: () => void;
      }) => void;
    }>;
  };
};

declare global {
  interface Window { Canva?: CanvaSDK; }
}

let canvaInstance: Awaited<ReturnType<CanvaSDK["DesignButton"]["initialize"]>> | null = null;
let canvaInitializing = false;

/** Loads the Canva SDK script if not already loaded */
export function loadCanvaSDK(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.getElementById("canva-sdk")) { resolve(); return; }
    const script = document.createElement("script");
    script.id = "canva-sdk";
    script.src = "https://sdk.canva.com/designbutton/v2/api.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Canva SDK"));
    document.head.appendChild(script);
  });
}

/** Initialize the Canva API with the stored key */
export async function initCanva(apiKey: string): Promise<typeof canvaInstance> {
  if (canvaInstance) return canvaInstance;
  if (canvaInitializing) return null;
  canvaInitializing = true;
  try {
    await loadCanvaSDK();
    if (!window.Canva?.DesignButton) throw new Error("Canva SDK not available");
    canvaInstance = await window.Canva.DesignButton.initialize({ apiKey });
    return canvaInstance;
  } catch (e) {
    canvaInitializing = false;
    throw e;
  }
}

/** Open Canva editor to create a new design */
export async function openCanvaEditor(opts?: {
  apiKey?: string;
  onPublish?: (exportUrl: string) => void;
}): Promise<void> {
  const key = opts?.apiKey ?? getCanvaApiKey();
  if (!key) throw new Error("NO_API_KEY");

  const api = await initCanva(key);
  if (!api) throw new Error("Canva initialization failed");

  api.createDesign({
    design: { type: "Website" },
    editor: { publishLabel: "Export to PromptOS" },
    onDesignPublish: (d) => opts?.onPublish?.(d.exportUrl),
  });
}
