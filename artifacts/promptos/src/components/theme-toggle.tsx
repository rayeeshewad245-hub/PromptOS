import { Sun, Moon } from "lucide-react";
import { useTheme } from "@/lib/theme";

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggle } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      onClick={toggle}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className={className}
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: "32px",
        height: "32px",
        borderRadius: "8px",
        border: "1px solid var(--pg-border-strong)",
        background: "var(--pg-surface)",
        color: "var(--pg-text-2)",
        cursor: "pointer",
        transition: "all 0.15s ease",
        flexShrink: 0,
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLElement).style.color = "var(--pg-accent)";
        (e.currentTarget as HTMLElement).style.borderColor = "var(--pg-accent-border)";
        (e.currentTarget as HTMLElement).style.background = "var(--pg-accent-dim)";
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLElement).style.color = "var(--pg-text-2)";
        (e.currentTarget as HTMLElement).style.borderColor = "var(--pg-border-strong)";
        (e.currentTarget as HTMLElement).style.background = "var(--pg-surface)";
      }}
    >
      {isDark ? <Sun size={14} /> : <Moon size={14} />}
    </button>
  );
}
