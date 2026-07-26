import html2canvas from "html2canvas";

export interface ScreenshotOptions {
  filename?: string;
  scale?: number;
  width?: number;
  height?: number;
}

/**
 * Captures an HTML string as a PNG screenshot and triggers a download.
 * Renders the HTML in a temporary off-screen div, uses html2canvas to capture it.
 */
export async function captureHtmlScreenshot(
  htmlContent: string,
  options: ScreenshotOptions = {}
): Promise<void> {
  const { filename = "website-screenshot.png", scale = 1.5, width = 1280, height = 900 } = options;

  // Create a temporary container rendered off-screen
  const container = document.createElement("div");
  container.style.cssText = `
    position: fixed;
    left: -${width * 2}px;
    top: 0;
    width: ${width}px;
    height: ${height}px;
    overflow: hidden;
    z-index: -1;
    pointer-events: none;
  `;

  // Write the full HTML document into a shadow-root div
  const inner = document.createElement("div");
  inner.style.cssText = `width: ${width}px; height: ${height}px; overflow: hidden; position: relative;`;

  // Parse and inject stylesheets + body content
  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlContent, "text/html");

  // Copy all <style> tags
  const styleContent = Array.from(doc.querySelectorAll("style"))
    .map((s) => s.textContent ?? "")
    .join("\n");

  const styleTag = document.createElement("style");
  styleTag.textContent = styleContent;
  inner.appendChild(styleTag);

  // Copy body content
  inner.innerHTML += doc.body.innerHTML;
  container.appendChild(inner);
  document.body.appendChild(container);

  try {
    const canvas = await html2canvas(inner, {
      scale,
      useCORS: true,
      allowTaint: true,
      width,
      height,
      backgroundColor: "#ffffff",
      logging: false,
      ignoreElements: (el) => el.tagName === "SCRIPT",
    });

    // Convert to blob and download
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    }, "image/png", 1.0);
  } finally {
    document.body.removeChild(container);
  }
}

/**
 * Captures a DOM element as a PNG screenshot.
 */
export async function captureElementScreenshot(
  element: HTMLElement,
  options: ScreenshotOptions = {}
): Promise<void> {
  const { filename = "screenshot.png", scale = 2 } = options;

  const canvas = await html2canvas(element, {
    scale,
    useCORS: true,
    allowTaint: true,
    backgroundColor: null,
    logging: false,
  });

  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }, "image/png", 1.0);
}
