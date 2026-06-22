import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, Terminal, Code2, Play, Sparkles } from "lucide-react";
import BrowserMockup from "@/components/browser-mockup";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleGenerate = () => {
    if (!prompt.trim()) return;
    
    setIsGenerating(true);
    setShowPreview(false);
    
    // Simulate generation time
    setTimeout(() => {
      setIsGenerating(false);
      setShowPreview(true);
      
      // Scroll to preview smoothly
      setTimeout(() => {
        window.scrollTo({
          top: document.body.scrollHeight,
          behavior: "smooth"
        });
      }, 100);
    }, 1500);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleGenerate();
    }
  };

  // Auto-focus on mount
  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  return (
    <div className="min-h-[100dvh] w-full flex flex-col items-center bg-black text-white selection:bg-[#00ff66] selection:text-black font-sans pb-24">
      {/* Background ambient noise/glow could go here, keeping it pure black for maximum contrast as requested */}
      
      <div className="w-full max-w-3xl px-6 pt-12 md:pt-24 flex flex-col gap-12 relative z-10">
        
        {/* Header */}
        <header className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded bg-[#00ff66]/10 text-[#00ff66] border border-[#00ff66]/20">
            <Terminal size={20} strokeWidth={2.5} />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">PromptOS</h1>
        </header>

        {/* Hero Prompt Area */}
        <main className="flex flex-col gap-6 w-full">
          <div className="relative group">
            <div className="absolute -inset-0.5 bg-[#00ff66] opacity-0 group-focus-within:opacity-20 blur transition duration-500 rounded-lg"></div>
            <div className="relative bg-zinc-950 border border-zinc-800 rounded-lg overflow-hidden transition-colors group-focus-within:border-[#00ff66]/50 shadow-2xl">
              <Textarea
                ref={textareaRef}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Describe the website you want to generate..."
                className="min-h-[200px] w-full resize-none border-none bg-transparent p-6 text-lg md:text-xl font-mono text-zinc-100 placeholder:text-zinc-600 focus-visible:ring-0 rounded-none leading-relaxed"
                data-testid="input-prompt"
              />
              <div className="flex justify-between items-center px-4 py-3 bg-zinc-900/50 border-t border-zinc-800/50 text-xs font-mono text-zinc-500">
                <div className="flex items-center gap-2">
                  <Code2 size={14} />
                  <span>Natural Language Engine v2.0</span>
                </div>
                <div className="hidden sm:flex items-center gap-1">
                  <span>Press</span>
                  <kbd className="px-1.5 py-0.5 rounded-md bg-zinc-800 border border-zinc-700 font-sans">⌘</kbd>
                  <span>+</span>
                  <kbd className="px-1.5 py-0.5 rounded-md bg-zinc-800 border border-zinc-700 font-sans">Enter</kbd>
                  <span>to run</span>
                </div>
              </div>
            </div>
          </div>

          <Button
            onClick={handleGenerate}
            disabled={!prompt.trim() || isGenerating}
            className="w-full h-14 md:h-16 text-lg font-semibold bg-[#00ff66] hover:bg-[#00cc52] text-black transition-all hover:shadow-[0_0_20px_rgba(0,255,102,0.3)] disabled:opacity-50 disabled:hover:shadow-none relative overflow-hidden"
            data-testid="button-generate"
          >
            {isGenerating ? (
              <span className="flex items-center gap-2 font-mono">
                <Loader2 className="animate-spin" size={20} />
                COMPILING...
              </span>
            ) : (
              <span className="flex items-center gap-2 uppercase tracking-wider">
                <Sparkles size={20} />
                Generate Website
              </span>
            )}
            
            {/* Shimmer effect */}
            {!isGenerating && (
              <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/40 to-transparent hover:animate-[shimmer_1.5s_infinite]" />
            )}
          </Button>
        </main>

        {/* Preview Section */}
        <AnimatePresence>
          {showPreview && (
            <motion.section
              initial={{ opacity: 0, y: 40, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="mt-8"
              data-testid="section-preview"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="h-px bg-zinc-800 flex-1" />
                <span className="text-zinc-500 font-mono text-sm tracking-widest uppercase">Output</span>
                <div className="h-px bg-zinc-800 flex-1" />
              </div>
              
              <BrowserMockup url="localhost:3000" title="Generated App">
                {/* Mockup Landing Page */}
                <div className="w-full h-full bg-white text-zinc-900 font-sans flex flex-col overflow-hidden rounded-b-md">
                  <header className="px-6 py-4 flex justify-between items-center border-b border-zinc-200">
                    <div className="font-bold text-lg tracking-tight">AcmeCorp</div>
                    <nav className="hidden sm:flex gap-6 text-sm font-medium text-zinc-600">
                      <a href="#" className="hover:text-zinc-900">Features</a>
                      <a href="#" className="hover:text-zinc-900">Pricing</a>
                      <a href="#" className="hover:text-zinc-900">About</a>
                    </nav>
                    <div className="px-4 py-2 bg-zinc-900 text-white rounded text-sm font-medium">Get Started</div>
                  </header>
                  <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-zinc-50">
                    <div className="inline-flex items-center rounded-full border border-zinc-200 px-3 py-1 text-xs font-semibold text-zinc-600 mb-6 bg-white">
                      New Release v1.0
                    </div>
                    <h2 className="text-4xl md:text-5xl font-extrabold tracking-tight text-zinc-900 mb-4 max-w-2xl">
                      The fastest way to build anything.
                    </h2>
                    <p className="text-zinc-500 text-lg max-w-xl mb-8">
                      Stop writing boilerplate. Start building the features that actually matter to your users.
                    </p>
                    <div className="flex gap-4">
                      <div className="px-6 py-3 bg-zinc-900 text-white rounded-md font-medium shadow-sm">Start Free Trial</div>
                      <div className="px-6 py-3 bg-white border border-zinc-200 text-zinc-900 rounded-md font-medium shadow-sm">View Docs</div>
                    </div>
                  </div>
                </div>
              </BrowserMockup>
            </motion.section>
          )}
        </AnimatePresence>

      </div>
    </div>
  );
}
