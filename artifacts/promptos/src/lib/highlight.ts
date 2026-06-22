/**
 * Lightweight token-based HTML/CSS syntax highlighter.
 * Works by scanning the escaped source left-to-right and emitting
 * colored <span> elements — no regex re-entry, no overlapping.
 */

type Token =
  | { kind: "comment"; text: string }
  | { kind: "doctype"; text: string }
  | { kind: "tag-open"; name: string; selfClose: boolean; attrs: Attr[] }
  | { kind: "tag-close"; name: string }
  | { kind: "text"; text: string };

interface Attr {
  name: string;
  value: string | null; // null = boolean attr
}

function escHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// ── Colours ────────────────────────────────────────────────
const C = {
  bracket:  "#71717a",
  tag:      "#818cf8",
  attrName: "#86efac",
  attrVal:  "#fde68a",
  comment:  "#4b5563",
  doctype:  "#52525b",
  text:     "#d4d4d8",
  // CSS-specific (inside <style> blocks)
  cssProp:  "#67e8f9",
  cssVal:   "#fde68a",
  cssAt:    "#c084fc",
  cssSel:   "#f9a8d4",
  cssNum:   "#fb923c",
  cssPunct: "#71717a",
};

function span(color: string, content: string) {
  return `<span style="color:${color}">${content}</span>`;
}

// ── CSS highlighter (used inside <style> blocks) ────────────
function highlightCss(css: string): string {
  let out = "";
  let i = 0;
  const len = css.length;

  while (i < len) {
    // Comment
    if (css[i] === "/" && css[i + 1] === "*") {
      const end = css.indexOf("*/", i + 2);
      const slice = end === -1 ? css.slice(i) : css.slice(i, end + 2);
      out += span(C.comment, escHtml(slice));
      i += slice.length;
      continue;
    }
    // @-rule keyword
    if (css[i] === "@") {
      const m = css.slice(i).match(/^@[\w-]+/);
      if (m) { out += span(C.cssAt, escHtml(m[0])); i += m[0].length; continue; }
    }
    // Property: value; inside a rule block — look for "word:" not preceded by {
    if (/[a-z-]/i.test(css[i])) {
      // Peek ahead — property name is an ident followed by ":"
      const m = css.slice(i).match(/^([\w-]+)(\s*:\s*)/);
      if (m) {
        // Check previous non-whitespace to guess we're inside a block
        const before = css.slice(0, i).trimEnd();
        const last = before[before.length - 1];
        if (last === "{" || last === ";" || last === undefined) {
          out += span(C.cssProp, escHtml(m[1])) + span(C.cssPunct, escHtml(m[2]));
          i += m[0].length;
          // Capture value up to ; or }
          const valMatch = css.slice(i).match(/^([^;{}]+)/);
          if (valMatch) {
            out += span(C.cssVal, escHtml(valMatch[1]));
            i += valMatch[1].length;
          }
          continue;
        }
      }
      // Selector token
      const sel = css.slice(i).match(/^[^{};,/\n"']+/);
      if (sel) { out += span(C.cssSel, escHtml(sel[0])); i += sel[0].length; continue; }
    }
    // Numbers with units
    const numM = css.slice(i).match(/^-?\d+(\.\d+)?(px|em|rem|vh|vw|%|s|ms|pt|ex|ch)?/);
    if (numM && numM[0].length > 0 && /\d/.test(numM[0][0])) {
      out += span(C.cssNum, escHtml(numM[0])); i += numM[0].length; continue;
    }
    // Quoted string
    if (css[i] === '"' || css[i] === "'") {
      const q = css[i];
      let j = i + 1;
      while (j < len && css[j] !== q) { if (css[j] === "\\") j++; j++; }
      const slice = css.slice(i, j + 1);
      out += span(C.attrVal, escHtml(slice));
      i = j + 1;
      continue;
    }
    // Punctuation { } ; ,
    if ("{}[];,()".includes(css[i])) {
      out += span(C.cssPunct, escHtml(css[i])); i++; continue;
    }
    out += escHtml(css[i]); i++;
  }
  return out;
}

// ── Attribute string tokeniser ──────────────────────────────
function renderAttrs(attrs: Attr[]): string {
  return attrs.map(({ name, value }) => {
    const n = span(C.attrName, escHtml(name));
    if (value === null) return " " + n;
    return " " + n + span(C.bracket, "=") + span(C.attrVal, `&quot;${escHtml(value)}&quot;`);
  }).join("");
}

// ── Main export ─────────────────────────────────────────────
export function highlightHtml(source: string): string {
  const lines = source.split("\n");
  const outputLines: string[] = [];

  let inStyle = false;
  let styleBuffer = "";

  for (const rawLine of lines) {
    let line = rawLine;
    let out = "";

    // Detect <style> / </style> transitions
    if (/<style[\s>]/i.test(line)) { inStyle = true; }

    if (inStyle) {
      // Pass through until we find the closing tag
      const closeMatch = line.match(/^([\s\S]*?)(<\/style>)([\s\S]*)$/i);
      if (closeMatch) {
        inStyle = false;
        styleBuffer += closeMatch[1];
        out += highlightCss(styleBuffer);
        styleBuffer = "";
        out +=
          span(C.bracket, "&lt;/") +
          span(C.tag, "style") +
          span(C.bracket, "&gt;") +
          escHtml(closeMatch[3]);
        outputLines.push(out);
        continue;
      }
      styleBuffer += line + "\n";
      outputLines.push(""); // placeholder — flushed when </style> is found
      continue;
    }

    let i = 0;
    const len = line.length;

    while (i < len) {
      if (line[i] !== "<") {
        // Text node — accumulate until next <
        let j = i;
        while (j < len && line[j] !== "<") j++;
        out += span(C.text, escHtml(line.slice(i, j)));
        i = j;
        continue;
      }

      // Comment
      if (line.slice(i, i + 4) === "<!--") {
        const end = line.indexOf("-->", i + 4);
        const slice = end === -1 ? line.slice(i) : line.slice(i, end + 3);
        out += span(C.comment, escHtml(slice));
        i += slice.length;
        continue;
      }

      // DOCTYPE
      if (/^<!DOCTYPE/i.test(line.slice(i))) {
        const end = line.indexOf(">", i);
        const slice = end === -1 ? line.slice(i) : line.slice(i, end + 1);
        out += span(C.doctype, escHtml(slice));
        i += slice.length;
        continue;
      }

      // Closing tag </name>
      const closeM = line.slice(i).match(/^<\/([\w-]+)\s*>/);
      if (closeM) {
        out +=
          span(C.bracket, "&lt;/") +
          span(C.tag, escHtml(closeM[1])) +
          span(C.bracket, "&gt;");
        i += closeM[0].length;
        continue;
      }

      // Opening tag — scan to closing >
      const openStart = line.slice(i).match(/^<([\w-]+)/);
      if (openStart) {
        const tagName = openStart[1];
        let j = i + openStart[0].length;

        const attrs: Attr[] = [];

        // Parse attributes
        while (j < len) {
          // Skip whitespace
          while (j < len && /\s/.test(line[j])) j++;
          if (j >= len) break;
          if (line[j] === ">" || line.slice(j, j + 2) === "/>") break;

          // Attr name
          const attrNameM = line.slice(j).match(/^[\w-:.@]+/);
          if (!attrNameM) { j++; continue; }
          const attrName = attrNameM[0];
          j += attrName.length;

          if (line[j] !== "=") {
            attrs.push({ name: attrName, value: null });
            continue;
          }
          j++; // skip =

          // Attr value
          if (line[j] === '"' || line[j] === "'") {
            const q = line[j]; j++;
            let vStart = j;
            while (j < len && line[j] !== q) j++;
            attrs.push({ name: attrName, value: line.slice(vStart, j) });
            j++; // closing quote
          } else {
            const unquotedM = line.slice(j).match(/^[^\s>]*/);
            attrs.push({ name: attrName, value: unquotedM ? unquotedM[0] : "" });
            j += unquotedM ? unquotedM[0].length : 0;
          }
        }

        const selfClose = line.slice(j, j + 2) === "/>";
        const closeStr = selfClose ? " />" : ">";
        j += selfClose ? 2 : 1;

        out +=
          span(C.bracket, "&lt;") +
          span(C.tag, escHtml(tagName)) +
          renderAttrs(attrs) +
          span(C.bracket, escHtml(closeStr));

        // If this is an opening <style> tag, clear buffer
        if (tagName.toLowerCase() === "style") styleBuffer = "";

        i = j;
        continue;
      }

      // Fallback — emit escaped char
      out += escHtml(line[i]); i++;
    }

    outputLines.push(out);
  }

  return outputLines.join("\n");
}
