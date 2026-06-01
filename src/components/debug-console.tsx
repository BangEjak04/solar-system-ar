"use client";

import { useState, useEffect, useRef } from "react";

// Global logs accumulator to share logs between different mounted instances (2D view vs AR DOM Overlay)
const globalLogs: string[] = [];
const globalListeners = new Set<(logs: string[]) => void>();

const addGlobalLog = (type: string, args: unknown[]) => {
  const msg = `[${type}] ${args
    .map((a) => (typeof a === "object" && a !== null ? JSON.stringify(a) : String(a)))
    .join(" ")}`;
  globalLogs.push(msg);
  if (globalLogs.length > 150) {
    globalLogs.shift();
  }
  globalListeners.forEach((listener) => listener([...globalLogs]));
};

interface CustomWindow extends Window {
  __consoleOverridden?: boolean;
}

// Hook to capture console outputs globally in development only
if (typeof window !== "undefined" && !import.meta.env.PROD && !(window as unknown as CustomWindow).__consoleOverridden) {
  (window as unknown as CustomWindow).__consoleOverridden = true;
  
  const originalLog = console.log;
  const originalError = console.error;
  const originalWarn = console.warn;

  console.log = (...args) => {
    originalLog(...args);
    addGlobalLog("LOG", args);
  };
  console.error = (...args) => {
    originalError(...args);
    addGlobalLog("ERROR", args);
  };
  console.warn = (...args) => {
    originalWarn(...args);
    addGlobalLog("WARN", args);
  };

  window.addEventListener("error", (event) => {
    addGlobalLog("UNHANDLED ERROR", [
      event.message,
      `at ${event.filename}:${event.lineno}:${event.colno}`,
    ]);
  });

  window.addEventListener("unhandledrejection", (event) => {
    addGlobalLog("UNHANDLED REJECTION", [event.reason]);
  });
}

export function DebugConsole() {
  const [logs, setLogs] = useState<string[]>(globalLogs);
  const [isOpen, setIsOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const listener = (newLogs: string[]) => {
      setLogs(newLogs);
    };
    globalListeners.add(listener);
    
    return () => {
      globalListeners.delete(listener);
    };
  }, []);

  // Auto scroll to bottom when new logs arrive
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs, isOpen]);

  if (import.meta.env.PROD) return null;

  if (!isOpen) {
    return (
      <button
        onClick={(e) => {
          e.stopPropagation();
          setIsOpen(true);
        }}
        className="fixed bottom-2 left-2 z-50 px-2.5 py-1 bg-black/90 hover:bg-black text-cyan-400 border border-cyan-500/20 hover:border-cyan-500/40 rounded-md text-[9px] font-mono shadow-xl pointer-events-auto transition-all active:scale-95 flex items-center gap-1.5"
      >
        <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-pulse" />
        DEBUG LOGS ({logs.length})
      </button>
    );
  }

  return (
    <div
      className="fixed bottom-2 left-2 right-2 max-h-[35vh] z-50 bg-slate-950/95 backdrop-blur-md text-slate-100 border border-slate-800 rounded-xl p-3.5 flex flex-col pointer-events-auto font-mono text-[9px] shadow-2xl overflow-hidden select-text animate-in slide-in-from-bottom duration-200"
      onPointerDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
    >
      {/* Header */}
      <div className="flex justify-between items-center border-b border-slate-800 pb-2 mb-2 shrink-0">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 bg-emerald-400 rounded-full animate-ping" />
          <span className="font-bold text-cyan-400 tracking-wider">CONSOLE LOGS</span>
        </div>
        <div className="flex gap-3">
          <button
            onClick={(e) => {
              e.stopPropagation();
              globalLogs.length = 0;
              setLogs([]);
            }}
            className="text-slate-400 hover:text-slate-200 transition-colors uppercase font-bold"
          >
            Clear
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsOpen(false);
            }}
            className="text-slate-400 hover:text-slate-200 transition-colors uppercase font-bold"
          >
            Close
          </button>
        </div>
      </div>

      {/* Logs Scroll container */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-1.5 no-scrollbar">
        {logs.map((log, i) => {
          const isError = log.includes("ERROR") || log.includes("UNHANDLED");
          const isWarn = log.includes("WARN");
          let textColor = "text-slate-300";
          if (isError) textColor = "text-red-400 font-semibold bg-red-950/20 px-1 py-0.5 rounded";
          else if (isWarn) textColor = "text-amber-400 bg-amber-950/10 px-1 py-0.5 rounded";

          return (
            <div key={i} className={`leading-normal break-all ${textColor}`}>
              {log}
            </div>
          );
        })}
        {logs.length === 0 && (
          <div className="text-slate-500 italic text-center py-4">No logs captured yet...</div>
        )}
      </div>
    </div>
  );
}
