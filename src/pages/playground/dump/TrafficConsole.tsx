import React from 'react';

export interface LogEntry {
  id: string;
  time: string;
  type: 'info' | 'success' | 'error';
  message: string;
}

interface TrafficConsoleProps {
  logs: LogEntry[];
  onClearLogs: () => void;
}

export function TrafficConsole({
  logs,
  onClearLogs
}: TrafficConsoleProps) {
  return (
    <footer className="mt-6 bg-slate-900 rounded-2xl border border-slate-800 shadow-2xl p-5 overflow-hidden">
      <div className="flex justify-between items-center mb-3 pb-2.5 border-b border-slate-800 select-none">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
          <h3 className="text-xs font-black text-slate-200 tracking-wider">이관 데이터 및 API 통신 모니터 (최대 50개)</h3>
        </div>
        <button
          onClick={onClearLogs}
          className="text-[10px] font-bold text-slate-500 hover:text-slate-300 transition-colors uppercase tracking-wider"
        >
          Clear Console
        </button>
      </div>
      <div className="h-28 overflow-y-auto font-mono text-[10px] leading-relaxed space-y-1 pr-1 custom-scrollbar text-left">
        {logs.length === 0 ? (
          <div className="text-slate-600 italic py-8 text-center select-none">No api traffic captured yet. Interact with the sandbox.</div>
        ) : (
          logs.map(log => (
            <div key={log.id} className="flex gap-2.5 border-b border-slate-800/40 pb-1 last:border-0">
              <span className="text-slate-500 select-none">{log.time}</span>
              <span className={`font-bold select-none uppercase tracking-wider ${
                log.type === 'success' ? 'text-emerald-400' :
                log.type === 'error' ? 'text-rose-400' : 'text-sky-400'
              }`}>[{log.type}]</span>
              <span className={
                log.type === 'success' ? 'text-emerald-300/90' :
                log.type === 'error' ? 'text-rose-300/90' : 'text-slate-300/90'
              }>{log.message}</span>
            </div>
          ))
        )}
      </div>
    </footer>
  );
}
