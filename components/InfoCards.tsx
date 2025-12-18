
import React from 'react';
import { User, MessageCircle, Heart, Feather } from 'lucide-react';

export const InfoCards: React.FC = () => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
      {/* 1 */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col gap-2">
        <div className="flex items-center gap-2 text-indigo-600 mb-1">
          <User className="w-5 h-5" />
          <h3 className="font-bold text-sm uppercase tracking-wide">关于身份</h3>
        </div>
        <p className="text-slate-600 text-sm">
          无论是租客、房东还是过客，这里的每个人都是这部宏大叙事的主角。
        </p>
      </div>

      {/* 2 */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col gap-2">
        <div className="flex items-center gap-2 text-indigo-600 mb-1">
          <MessageCircle className="w-5 h-5" />
          <h3 className="font-bold text-sm uppercase tracking-wide">关于记忆</h3>
        </div>
        <p className="text-slate-600 text-sm">
          琐碎的日常最珍贵。那碗猪脚饭的味道，那个漏水的屋顶，都是时代的标本。
        </p>
      </div>

      {/* 3 */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col gap-2">
        <div className="flex items-center gap-2 text-indigo-600 mb-1">
          <Heart className="w-5 h-5" />
          <h3 className="font-bold text-sm uppercase tracking-wide">关于情感</h3>
        </div>
        <p className="text-slate-600 text-sm">
          焦虑、希望、迷茫或温暖，在这里，所有的情绪都值得被记录和安放。
        </p>
      </div>

       {/* 4 */}
       <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col gap-2">
        <div className="flex items-center gap-2 text-indigo-600 mb-1">
          <Feather className="w-5 h-5" />
          <h3 className="font-bold text-sm uppercase tracking-wide">记忆回响</h3>
        </div>
        <p className="text-slate-600 text-sm">
          AI 将作为时代的速记员，为你重构这份记忆，使其在数字世界中永存。
        </p>
      </div>
    </div>
  );
};
