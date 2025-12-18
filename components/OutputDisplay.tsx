
import React, { useState } from 'react';
import { Copy, Check, Quote, BookOpen } from 'lucide-react';

interface OutputDisplayProps {
  content: string | null;
  format: string;
}

export const OutputDisplay: React.FC<OutputDisplayProps> = ({ content, format }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (content) {
      navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (!content) {
    return (
      <div className="bg-slate-100 rounded-2xl border border-slate-200 border-dashed p-10 h-full flex flex-col items-center justify-center text-slate-400 min-h-[400px]">
        <BookOpen className="w-16 h-16 mb-4 opacity-50" />
        <p className="text-lg font-medium">等待记忆回响...</p>
        <p className="text-sm mt-2 text-center max-w-xs">在左侧写下你的故事，让城中村的格灵为你永久存档。</p>
      </div>
    );
  }

  return (
    <div className="bg-slate-900 rounded-2xl shadow-xl overflow-hidden flex flex-col h-full min-h-[500px] border border-slate-700">
      <div className="flex items-center justify-between px-4 py-3 bg-slate-950 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <Quote className="w-4 h-4 text-pink-400" />
          <span className="text-slate-200 font-mono text-sm">memory_archive.txt</span>
        </div>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-pink-600/10 text-pink-400 hover:bg-pink-600/20 hover:text-pink-300 transition-colors text-sm font-medium"
        >
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          {copied ? '已收藏' : '收藏记忆'}
        </button>
      </div>
      <div className="flex-1 relative overflow-hidden group">
        <div className="absolute inset-0 p-8 overflow-auto">
           {/* Add a paper-like texture or just nice typography */}
           <div className="prose prose-invert prose-p:leading-relaxed prose-headings:font-serif max-w-none font-serif text-slate-300 whitespace-pre-wrap">
              {content}
           </div>
        </div>
      </div>
    </div>
  );
};
