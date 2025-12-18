
import React from 'react';
import { PromptRequest, PromptFormat, Tone, ThinkingLevel } from '../types';
import { Sparkles, UserCircle2, MessageSquareHeart, Send, Palette, Feather } from 'lucide-react';

interface InputFormProps {
  request: PromptRequest;
  onChange: (field: keyof PromptRequest, value: string) => void;
  onSubmit: () => void;
  isGenerating: boolean;
}

export const InputForm: React.FC<InputFormProps> = ({ request, onChange, onSubmit, isGenerating }) => {
  
  // Bento Card Component for consistent styling
  const BentoCard = ({ 
    title, 
    icon: Icon, 
    className, 
    children,
    colorClass = "text-slate-600"
  }: { 
    title: string; 
    icon: any; 
    className?: string; 
    children?: React.ReactNode;
    colorClass?: string;
  }) => (
    <div className={`bg-slate-800/50 backdrop-blur-sm border border-slate-700 p-4 rounded-2xl flex flex-col gap-3 transition-all hover:border-slate-500 hover:bg-slate-800/80 ${className}`}>
      <div className={`flex items-center gap-2 text-xs font-bold uppercase tracking-wider ${colorClass}`}>
        <Icon className="w-4 h-4" />
        <span>{title}</span>
      </div>
      <div className="flex-1 flex flex-col">
        {children}
      </div>
    </div>
  );

  return (
    <div className="h-full flex flex-col gap-6">
      {/* Header */}
      <div className="text-left">
        <h2 className="text-2xl font-serif text-white mb-2 flex items-center gap-2">
          <span className="w-2 h-8 bg-neon-pink rounded-full inline-block"></span>
          居民留言板
        </h2>
        <p className="text-slate-400 text-sm pl-4">写下你的故事，AI 将为你重构这段正在消失的记忆。</p>
      </div>

      {/* BENTO GRID LAYOUT */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 flex-1">
        
        {/* 1. ROLE (Identity) - Top Left - spans 4 cols */}
        <BentoCard title="你的身份 (Identity)" icon={UserCircle2} className="md:col-span-4" colorClass="text-blue-400">
          <textarea
            className="w-full h-full bg-transparent resize-none outline-none text-slate-200 text-sm placeholder:text-slate-600"
            placeholder="你是谁？(例如：2015年的租客、卖牛杂的阿叔、刚毕业的学生...)"
            value={request.role}
            onChange={(e) => onChange('role', e.target.value)}
          />
        </BentoCard>

        {/* 2. TASK (Memory) - Top Right - spans 8 cols */}
        <BentoCard title="独家记忆 (Memory)" icon={MessageSquareHeart} className="md:col-span-8 bg-slate-800/80 border-pink-500/30" colorClass="text-pink-400">
          <textarea
            className="w-full h-24 md:h-full bg-transparent resize-none outline-none text-white text-base leading-relaxed placeholder:text-slate-600"
            placeholder="这里发生过什么？(例如：那个暴雨的夜晚房东帮忙通下水道；楼下炒粉店的香味飘进了窗户；握手楼之间的一线天...)"
            value={request.task}
            onChange={(e) => onChange('task', e.target.value)}
          />
        </BentoCard>

        {/* 3. CONTEXT (Wish/Detail) - Middle - spans 12 cols (full width) */}
        <BentoCard title="未尽之言 (Echo)" icon={Send} className="md:col-span-12" colorClass="text-yellow-400">
           <textarea
            className="w-full h-20 bg-transparent resize-none outline-none text-slate-300 text-sm placeholder:text-slate-600"
            placeholder="还有什么想说的？或者希望这段记忆以什么形式被记住？(例如：希望这里永远保留烟火气...)"
            value={request.context}
            onChange={(e) => onChange('context', e.target.value)}
          />
        </BentoCard>

        {/* 4. TONE (Mood) - Bottom Left - spans 4 cols */}
        <BentoCard title="情感基调 (Mood)" icon={Palette} className="md:col-span-4" colorClass="text-purple-400">
          <select
            value={request.tone}
            onChange={(e) => onChange('tone', e.target.value)}
            className="w-full bg-slate-900/50 border border-slate-700 rounded-lg p-2 text-sm text-slate-300 outline-none focus:border-purple-500"
          >
            {Object.values(Tone).map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </BentoCard>

        {/* 5. FORMAT - Bottom Middle - spans 4 cols */}
        <BentoCard title="记录形式 (Format)" icon={Feather} className="md:col-span-4" colorClass="text-green-400">
           <select
            value={request.format}
            onChange={(e) => onChange('format', e.target.value)}
            className="w-full bg-slate-900/50 border border-slate-700 rounded-lg p-2 text-sm text-slate-300 outline-none focus:border-green-500"
          >
            {Object.values(PromptFormat).map((fmt) => (
              <option key={fmt} value={fmt}>{fmt}</option>
            ))}
          </select>
        </BentoCard>

        {/* 6. THINKING - Bottom Right - spans 4 cols */}
        <BentoCard title="记忆深度 (Depth)" icon={Sparkles} className="md:col-span-4" colorClass="text-orange-400">
           <select
            value={request.thinkingLevel}
            onChange={(e) => onChange('thinkingLevel', e.target.value)}
            className="w-full bg-slate-900/50 border border-slate-700 rounded-lg p-2 text-sm text-slate-300 outline-none focus:border-orange-500"
          >
            {Object.values(ThinkingLevel).map((lvl) => (
              <option key={lvl} value={lvl}>{lvl}</option>
            ))}
          </select>
        </BentoCard>

      </div>

      {/* Generate Button */}
      <button
        onClick={onSubmit}
        disabled={!request.task || isGenerating}
        className={`mt-2 w-full flex items-center justify-center gap-3 py-4 rounded-xl font-mono font-bold text-slate-900 transition-all transform active:scale-[0.99] shadow-[0_0_20px_rgba(255,105,180,0.2)] ${
          !request.task || isGenerating
            ? 'bg-slate-700 text-slate-500 cursor-not-allowed shadow-none'
            : 'bg-neon-pink hover:bg-rose-400 hover:shadow-[0_0_30px_rgba(255,105,180,0.4)]'
        }`}
      >
        {isGenerating ? (
          <>
            <div className="w-5 h-5 border-2 border-slate-900 border-t-transparent rounded-full animate-spin"></div>
            ARCHIVING MEMORY...
          </>
        ) : (
          <>
            <Sparkles className="w-5 h-5" />
            生成记忆回响
          </>
        )}
      </button>
    </div>
  );
};
