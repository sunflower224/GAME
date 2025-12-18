import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GamePhase, WindowNode, Particle, PromptRequest, PromptFormat, Tone, ThinkingLevel, NodeType } from './types';
import { Zap, X, ChevronUp, Construction, RotateCcw, Sparkles, MessageSquare, Monitor, Sliders, Play, Microscope, Video, Film, Key, stickyNote, FileText, AlertTriangle, Eye, PenTool } from 'lucide-react';
import { InputForm } from './components/InputForm';
import { OutputDisplay } from './components/OutputDisplay';
import { InfoCards } from './components/InfoCards';
import { AmbientSound } from './components/AmbientSound';
import { generateStructuredPrompt, generateVideoMemory } from './services/geminiService';

// --- Constants ---
const WORLD_HEIGHT_VH = 350;
const VIEWPORT_HEIGHT_VH = 100;
const SCROLL_SPEED = 0.5;
const BOSS_TRIGGER_Y_VH = 220;
const BEAST_MAX_HP = 20;

// Asset URLs
const ASSETS = {
  VIDEO_BEAST: "https://github.com/sunflower224/game-/raw/refs/heads/main/%E5%B9%B4%E5%85%BD%20(1).mp4",
  IMG_FUTURE: "https://github.com/sunflower224/game-/blob/main/ad4695d7793281d4b076f98e6c783d01.png?raw=true",
  IMG_PAST: "https://github.com/sunflower224/game-/blob/main/jimeng-2025-12-18-8337-%E8%BF%88%E5%85%8B%E5%B0%94%C2%B7%E6%B2%83%E5%B0%94%E5%A4%AB%E9%AB%98%E5%AF%86%E5%BA%93%E5%BB%BA%E7%AD%91%E6%91%84%E5%BD%B1%E7%9A%84%E7%B2%89%E7%BB%BF%E7%B4%AB%E8%89%B2%E8%B0%83%E6%8B%BC%E8%B4%B4%E7%94%BB%E9%A3%8E%E6%A0%BC%EF%BC%8CA%20layered%20coll....png?raw=true"
};

// --- Scene Configuration ---

// Mapped to Vertical Stages: 
// 0-30%: Future (Stage 1) - High Rise
// 30-70%: Past (Stage 2) - Village
// 70-100%: Present (Stage 3) - Subway
const SCENE_NODES: WindowNode[] = [
  // --- STAGE 1: FUTURE (Top) ---
  { 
    id: 'img_future_01',
    type: 'IMAGE',
    x: 45, y: 8,
    src: ASSETS.IMG_FUTURE,
    label: "Holographic Ad",
    dialogues: ["【系统警告】\n访问被拒绝。数据已加密。\n\n该区域属于‘未来’层级（Z2）。此处没有记忆，只有效率与速度。该图像仅为视觉残留，无实际语义内容。"],
    isOpen: false
  },
  { 
    id: 'biopsy_01', 
    type: 'BIOPSY',
    x: 78, y: 15, 
    dialogues: ["【视觉病理诊断】\n样本显示纤维素结构发生光降解，表面附着高浓度城市颗粒物（PM2.5）。\n\n【记忆回溯】\n提取到一段关于“周日午后”的记忆波形。织物随风摆动的节奏与远处高架桥的低频震动同频。"], 
    isOpen: false 
  },
  { 
    id: 'biopsy_04', 
    type: 'BIOPSY',
    x: 25, y: 20, 
    dialogues: ["【视觉病理诊断】\n观察到聚丙烯薄膜的老化脆裂痕迹。\n\n【记忆回溯】\n这是关于“防御与恐惧”的残留。也许是一次台风过境前的紧急加固，或是对外界噪音的无力抵抗。"], 
    isOpen: false 
  },

  // --- STAGE 2: PAST (Middle) ---
  { 
    id: 'biopsy_02', 
    type: 'BIOPSY',
    x: 12, y: 42, 
    dialogues: ["【视觉病理诊断】\n检测到严重的叶绿素缺失症候群，伴随土壤板结化现象。\n\n【记忆回溯】\n回溯至一种“被遗忘的渴望”。居民曾试图在混凝土缝隙中构建微型森林。"], 
    isOpen: false 
  },
  {
    id: 'img_past_01',
    type: 'IMAGE',
    x: 35, y: 48,
    src: ASSETS.IMG_PAST,
    label: "Village Collage",
    dialogues: ["【记忆碎片】\n这是一幅关于城中村的拼贴画。高密度的建筑堆叠、色彩斑斓的遮阳棚、以及那种特有的、潮湿而温热的空气感。\n\n它不仅仅是图像，它是无数个重叠的梦境。"],
    isOpen: false
  },
  {
    id: 'note_01',
    type: 'NOTE',
    x: 65, y: 55,
    dialogues: ["Checking messages..."], // Placeholder, triggers modal
    label: "留言板",
    isOpen: false
  },
  { 
    id: 'biopsy_05', 
    type: 'BIOPSY',
    x: 85, y: 68, 
    dialogues: ["【视觉病理诊断】\n目标物体表面检测到聚酯纤维绒毛脱落。\n\n【记忆回溯】\n读取到一段关于“成长与抛弃”的模糊数据。这个曾经的安抚物现在被悬挂在公共视野中。"], 
    isOpen: false 
  },

  // --- STAGE 3: PRESENT (Bottom) ---
  { 
    id: 'biopsy_03', 
    type: 'BIOPSY',
    x: 60, y: 85, 
    dialogues: ["【视觉病理诊断】\n捕捉到高频短波蓝光辐射（450nm）。\n\n【记忆回溯】\n诊断为“数字逃避”。一个孤独的个体正沉浸在像素构建的虚幻叙事中。"], 
    isOpen: false 
  },
];

// --- Mock Messages for Note Feature ---
const RESIDENT_MESSAGES = [
  { id: 1, text: "房东说下个月要涨租了，不知道还能撑多久。", author: "402租客", date: "2023.11.02" },
  { id: 2, text: "楼下猪脚饭的味道，是我在深圳唯一的安慰。", author: "打工人小李", date: "2024.01.15" },
  { id: 3, text: "巷子里的猫好像又生了一窝小猫，有人想领养吗？", author: "便利店老板", date: "2024.03.20" },
  { id: 4, text: "无论搬去哪里，我都会记得这里的夕阳。", author: "过客", date: "2024.05.01" },
];

// --- Canvas Logic for Facade ---

interface FacadeWindow {
  id: number;
  row: number;
  col: number;
  color: string;
  // Distortion vectors
  noiseX: number;
  noiseY: number;
  noiseH: number; // Height stretch factor
  // Render state for hit detection
  lastRender: { x: number, y: number, w: number, h: number } | null;
}

const FACADE_PALETTE = ['#F4A6A6', '#FFD1D1', '#A8E6CF', '#DCEDC1', '#88C0A9', '#E08E9D', '#94a3b8'];

const FacadeCanvas = ({ 
  distortion, 
  onWindowClick, 
  className 
}: { 
  distortion: number; 
  onWindowClick: (msg: string) => void;
  className?: string;
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>(0);
  const windowsRef = useRef<FacadeWindow[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  
  // Initialize data
  useEffect(() => {
    const cols = 15;
    const rows = 12;
    const wins: FacadeWindow[] = [];
    
    for(let r = 0; r < rows; r++) {
      for(let c = 0; c < cols; c++) {
        wins.push({
          id: r * cols + c,
          row: r,
          col: c,
          color: FACADE_PALETTE[Math.floor(Math.random() * FACADE_PALETTE.length)],
          noiseX: (Math.random() - 0.5) * 200, // Horizontal scatter
          noiseY: (Math.random() - 0.5) * 200, // Vertical scatter
          noiseH: Math.random() * 150, // Vertical stretch glitch
          lastRender: null
        });
      }
    }
    windowsRef.current = wins;

    // Initialize Particles
    const parts: Particle[] = [];
    for(let i=0; i<50; i++) {
      parts.push({
        id: i,
        x: Math.random() * 100,
        y: Math.random() * 100,
        color: Math.random() > 0.5 ? '#FFD1D1' : '#DCEDC1',
        size: Math.random() * 3,
        speedX: (Math.random() - 0.5) * 0.2,
        speedY: (Math.random() - 0.5) * 0.2,
        life: Math.random()
      });
    }
    particlesRef.current = parts;

  }, []);

  // Animation Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      // 1. Setup Canvas
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // 2. Draw Particles (Dust/Memories)
      particlesRef.current.forEach(p => {
        p.x += p.speedX + (Math.random() - 0.5) * 0.1 * distortion;
        p.y += p.speedY + (Math.random() - 0.5) * 0.1 * distortion;
        if (p.x < 0) p.x = 100; if (p.x > 100) p.x = 0;
        if (p.y < 0) p.y = 100; if (p.y > 100) p.y = 0;

        const px = (p.x / 100) * w;
        const py = (p.y / 100) * h;
        
        ctx.beginPath();
        ctx.arc(px, py, p.size * (1 + distortion * 2), 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = 0.4 + (Math.random() * 0.3 * distortion); // Flicker if distorted
        ctx.fill();
      });

      // 3. Draw Windows (The Facade)
      const cols = 15;
      const rows = 12;
      const padding = 4;
      // Calculate grid metrics
      const gridW = Math.min(w * 0.9, 800);
      const gridH = gridW * 0.8; // Aspect ratio
      const startX = (w - gridW) / 2;
      const startY = (h - gridH) / 2;
      const cellW = gridW / cols;
      const cellH = gridH / rows;

      ctx.globalAlpha = 1.0;

      windowsRef.current.forEach(win => {
        // Base position (Clean)
        const baseX = startX + win.col * cellW;
        const baseY = startY + win.row * cellH;
        
        // Distortion Calculation
        // Linear Interpolation between Base and (Base + Noise) based on 'distortion' prop
        const dX = win.noiseX * distortion;
        const dY = win.noiseY * distortion;
        
        // Vertical Glitch Stretch
        // When distortion is high, height increases significantly for "glitch flow" look
        const dH = win.noiseH * distortion * distortion * 3; 

        const currentX = baseX + dX;
        const currentY = baseY + dY;
        const currentW = cellW - padding;
        const currentH = (cellH - padding) + dH;

        // Draw
        ctx.fillStyle = win.color;
        
        // Glitch effect: Random opacity flickering when highly distorted
        if (distortion > 0.8 && Math.random() > 0.9) {
             ctx.fillStyle = '#fff'; // Flash white
        }
        
        ctx.fillRect(currentX, currentY, currentW, currentH);
        
        // Inner shadow detail (only visible when stabilized or slightly distorted)
        if (distortion < 0.5) {
            ctx.fillStyle = 'rgba(0,0,0,0.1)';
            ctx.fillRect(currentX, currentY, currentW * 0.1, currentH);
            ctx.fillRect(currentX, currentY, currentW, currentH * 0.1);
        }

        // Save render rect for hit detection
        win.lastRender = { x: currentX, y: currentY, w: currentW, h: currentH };
      });

      animationRef.current = requestAnimationFrame(render);
    };

    const handleResize = () => {
      // Handle high DPI displays
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.scale(dpr, dpr);
    };
    
    // Initial size setup (using window inner dimensions for full screen canvas logic in render)
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    window.addEventListener('resize', () => {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    });
    
    render();
    return () => cancelAnimationFrame(animationRef.current);
  }, [distortion]);

  const handleClick = (e: React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Reverse iterate to find top-most window if they overlap due to distortion
    for (let i = windowsRef.current.length - 1; i >= 0; i--) {
      const win = windowsRef.current[i];
      if (win.lastRender) {
        if (
          x >= win.lastRender.x &&
          x <= win.lastRender.x + win.lastRender.w &&
          y >= win.lastRender.y &&
          y <= win.lastRender.y + win.lastRender.h
        ) {
          const msg = "Facade Structure: Stable"; 
          onWindowClick(msg);
          return; 
        }
      }
    }
  };

  return (
    <canvas 
      ref={canvasRef}
      onClick={handleClick}
      className={`absolute inset-0 z-0 touch-none ${className}`}
    />
  );
};

// --- Sub-components ---

const IntroScreen = ({ onStart }: { onStart: () => void }) => (
  <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-900 text-white p-6 text-center">
    <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-neon-pink via-transparent to-transparent"></div>
    <h1 className="text-4xl md:text-6xl font-serif font-bold mb-4 tracking-tighter glitch-text">关于“消失的故事”</h1>
    <p className="text-lg md:text-xl text-slate-300 mb-8 max-w-lg font-light leading-relaxed">
      城中村作为巨大的未写成的小说。<br/>
      <span className="text-sm opacity-60 mt-2 block">下滑滚轮，逆流而上。</span>
    </p>
    <button 
      onClick={onStart}
      className="group relative px-8 py-3 bg-transparent border border-neon-green text-neon-green font-mono rounded hover:bg-neon-green hover:text-slate-900 transition-all duration-300"
    >
      <span className="absolute inset-0 w-full h-full bg-neon-green/20 blur-lg group-hover:blur-xl transition-all opacity-0 group-hover:opacity-100"></span>
      <span className="relative flex items-center gap-2">START <ChevronUp className="w-4 h-4 animate-bounce"/></span>
    </button>
  </div>
);

const DialoguePopup = ({ text, onClose, isError = false }: { text: string; onClose: () => void; isError?: boolean }) => {
  const [isExiting, setIsExiting] = useState(false);

  const handleClose = () => {
    setIsExiting(true);
    setTimeout(() => {
      onClose();
    }, 300);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
       <div className="absolute inset-0 bg-black/20 backdrop-blur-sm" onClick={handleClose}></div>
       <div 
         className={`
           pointer-events-auto bg-white/95 backdrop-blur-md text-slate-900 p-6 rounded-r-xl shadow-2xl border-l-4 w-full max-w-md relative
           transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]
           ${isError ? 'border-red-500' : 'border-neon-pink'}
           ${isExiting 
             ? 'opacity-0 scale-95 translate-y-4' 
             : 'opacity-100 scale-100 translate-y-0 animate-in fade-in zoom-in-95 slide-in-from-bottom-2'}
         `}
       >
        <button onClick={handleClose} className="absolute top-2 right-2 text-slate-400 hover:text-red-500 transition-colors"><X size={18}/></button>
        <div className="flex items-start gap-4">
            <div className={`mt-1 p-2 rounded-full shrink-0 ${isError ? 'bg-red-500/10' : 'bg-neon-pink/10'}`}>
               {isError ? <AlertTriangle className="w-6 h-6 text-red-500" /> : <Microscope className="w-6 h-6 text-neon-pink" />}
            </div>
            <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                    <span className={`text-xs font-mono font-bold uppercase tracking-widest px-2 py-0.5 rounded ${isError ? 'text-red-600 bg-red-100' : 'text-neon-pink bg-neon-pink/5'}`}>
                      {isError ? 'System Alert' : 'Pathology Report'}
                    </span>
                    <div className="h-px flex-1 bg-slate-200"></div>
                </div>
                <p className="font-serif text-sm md:text-base leading-relaxed text-slate-700 whitespace-pre-wrap">
                  {text}
                </p>
            </div>
        </div>
      </div>
    </div>
  );
};

const MessageBoardModal = ({ onClose, children }: { onClose: () => void; children?: React.ReactNode }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose}></div>
      <div className="relative bg-slate-100 w-full max-w-lg rounded-sm shadow-2xl p-6 rotate-1 border-t-8 border-yellow-200">
        <button onClick={onClose} className="absolute top-4 right-4 text-slate-400 hover:text-slate-800"><X size={24}/></button>
        
        <h3 className="font-serif text-2xl font-bold text-slate-800 mb-6 flex items-center gap-2 border-b border-slate-300 pb-2">
          <FileText className="w-6 h-6 text-yellow-600"/>
          居民留言板
        </h3>

        <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
          {RESIDENT_MESSAGES.map((msg) => (
            <div key={msg.id} className="bg-yellow-50 p-4 border border-yellow-100 shadow-sm relative group hover:-rotate-1 transition-transform duration-300">
               <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-red-400/30 blur-[1px]"></div>
               <p className="font-serif text-slate-700 mb-3 leading-relaxed">"{msg.text}"</p>
               <div className="flex justify-between items-center text-xs font-mono text-slate-400 border-t border-yellow-100 pt-2">
                  <span>{msg.author}</span>
                  <span>{msg.date}</span>
               </div>
            </div>
          ))}
          {children}
        </div>
        <div className="mt-6 text-center text-xs text-slate-400 italic">
           -- 所有的声音终将消失，但在此刻它们震耳欲聋 --
        </div>
      </div>
    </div>
  );
};

const InputModal = ({ onClose, children }: { onClose: () => void, children: React.ReactNode }) => (
  <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-in fade-in" onClick={onClose}></div>
    <div className="relative bg-slate-900 w-full max-w-4xl h-[85vh] rounded-2xl border border-slate-700 shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
      <div className="flex justify-between items-center p-4 border-b border-slate-800 bg-slate-950/50">
         <h3 className="font-serif text-xl text-white flex items-center gap-2">
           <Sparkles className="w-5 h-5 text-neon-pink" /> 编写记忆
         </h3>
         <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
           <X size={24} />
         </button>
      </div>
      <div className="flex-1 overflow-y-auto p-6 custom-scrollbar bg-slate-900">
        {children}
      </div>
    </div>
  </div>
);

const ParticleSystem = ({ active }: { active: boolean }) => {
  const [particles, setParticles] = useState<Particle[]>([]);
  useEffect(() => {
    if (!active) return;
    const interval = setInterval(() => {
      if (Math.random() > 0.3) return;
      const newParticle: Particle = {
        id: Date.now() + Math.random(),
        x: Math.random() * 100,
        y: Math.random() * 100,
        color: Math.random() > 0.5 ? '#FF69B4' : '#00CED1',
        size: Math.random() * 4 + 2,
        speedX: (Math.random() - 0.5) * 0.5,
        speedY: (Math.random() - 0.5) * 0.5,
        life: 1.0
      };
      setParticles(prev => [...prev.slice(-20), newParticle]);
    }, 100);
    return () => clearInterval(interval);
  }, [active]);

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {particles.map(p => (
        <div key={p.id} className="absolute rounded-full opacity-60 mix-blend-screen animate-pulse"
             style={{ left: `${p.x}%`, top: `${p.y}%`, width: `${p.size}px`, height: `${p.size}px`, backgroundColor: p.color, transition: 'all 1s linear' }}
        />
      ))}
    </div>
  );
};

const YearBeast = ({ hp, onClick }: { hp: number; onClick: () => void }) => {
  const [shake, setShake] = useState(false);
  const handleClick = () => { setShake(true); onClick(); setTimeout(() => setShake(false), 500); };
  return (
    <div className={`relative w-64 h-64 md:w-96 md:h-96 cursor-crosshair transition-transform duration-100 ${shake ? 'animate-shake' : 'animate-float'}`} onClick={handleClick}>
      <div className="absolute inset-0 bg-slate-600 clip-polygon-beast shadow-2xl border-4 border-slate-500 flex items-center justify-center text-white font-black text-6xl tracking-tighter select-none overflow-hidden">
        <span className="z-10 relative">年</span>
        <div className="absolute inset-0 bg-red-500 mix-blend-overlay opacity-50 animate-pulse"></div>
        {/* HP Bar */}
        <div className="absolute bottom-0 left-0 h-2 bg-neon-green transition-all duration-300" style={{ width: `${(hp / BEAST_MAX_HP) * 100}%` }}></div>
      </div>
      <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-black/80 text-neon-pink px-4 py-1 rounded-full font-mono text-sm whitespace-nowrap border border-neon-pink/50">
        BEAST HP: {hp}/{BEAST_MAX_HP}
      </div>
    </div>
  );
};

const App = () => {
  const [phase, setPhase] = useState<GamePhase>('INTRO');
  const [request, setRequest] = useState<PromptRequest>({
    task: '',
    role: '',
    context: '',
    format: PromptFormat.MARKDOWN,
    tone: Tone.CREATIVE,
    thinkingLevel: ThinkingLevel.BASIC
  });
  const [generatedContent, setGeneratedContent] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  
  // Modal States
  const [activeDialogue, setActiveDialogue] = useState<{text: string, isError: boolean} | null>(null);
  const [showMessageBoard, setShowMessageBoard] = useState(false);
  const [showInputModal, setShowInputModal] = useState(false);

  const [beastHp, setBeastHp] = useState(BEAST_MAX_HP);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

  const handleStart = () => setPhase('PLAYING');

  const handleScroll = () => {
    if (!containerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
    const progress = scrollTop / (scrollHeight - clientHeight);
    setScrollProgress(progress);

    // Boss Trigger Logic
    if (phase === 'PLAYING' && scrollTop > (window.innerHeight * (BOSS_TRIGGER_Y_VH / 100))) {
      setPhase('BOSS_FIGHT');
    }
  };

  const handleNodeClick = (node: WindowNode) => {
    if (node.type === 'NOTE') {
      setShowMessageBoard(true);
    } else if (node.type === 'IMAGE' && node.id === 'img_future_01') {
      // Future Image -> Access Denied
      setActiveDialogue({ text: node.dialogues[0], isError: true });
    } else {
      // Standard Biopsy or Past Image
      setActiveDialogue({ text: node.dialogues[0], isError: false });
    }
  };

  const handleBeastClick = () => {
    if (beastHp > 1) {
      setBeastHp(h => h - 1);
    } else {
      setBeastHp(0);
      setPhase('VICTORY');
    }
  };

  const handleSubmit = async () => {
    setIsGenerating(true);
    try {
      const result = await generateStructuredPrompt(request);
      setGeneratedContent(result);
      setShowInputModal(false); // Close modal on successful generation to show result
    } catch (e) {
      console.error(e);
      setGeneratedContent("Error: Memory signal lost.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateVideo = async () => {
    if (!request.task) return;
    setIsGenerating(true);
    try {
        const url = await generateVideoMemory(`A dreamy, nostalgic scene of: ${request.task}. Style: ${request.tone}`);
        setVideoUrl(url);
    } catch(e) {
        console.error(e);
    } finally {
        setIsGenerating(false);
    }
  };

  return (
    <div className="relative w-full h-screen bg-slate-900 overflow-hidden text-slate-200 font-sans selection:bg-pink-500 selection:text-white">
      <AmbientSound phase={phase} cameraY={scrollProgress * window.innerHeight * 3} />
      
      {/* Background Facade */}
      <FacadeCanvas distortion={scrollProgress * 2} onWindowClick={() => {}} className="pointer-events-none" />
      
      {/* Particles */}
      <ParticleSystem active={true} />

      {/* Main Game Loop */}
      {(phase === 'PLAYING' || phase === 'BOSS_FIGHT') && (
        <div ref={containerRef} onScroll={handleScroll} className="absolute inset-0 overflow-y-auto scroll-smooth">
          <div style={{ height: `${WORLD_HEIGHT_VH}vh` }} className="relative w-full">
            
            {/* Render Scene Nodes */}
            {SCENE_NODES.map(node => {
               if (node.type === 'IMAGE' && node.src) {
                 // Image Node
                 return (
                   <div 
                     key={node.id}
                     onClick={(e) => { e.stopPropagation(); handleNodeClick(node); }}
                     className="absolute cursor-pointer transition-transform hover:scale-105 group"
                     style={{ left: `${node.x}%`, top: `${node.y}%` }}
                   >
                     <img 
                       src={node.src} 
                       alt={node.label} 
                       className={`w-48 h-auto rounded-lg shadow-2xl border-2 ${node.id.includes('future') ? 'border-neon-green/50 opacity-80 mix-blend-luminosity hover:mix-blend-normal' : 'border-yellow-500/30 sepia hover:sepia-0'}`}
                     />
                     {node.label && (
                       <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 bg-black/70 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                         {node.label}
                       </div>
                     )}
                   </div>
                 );
               } else if (node.type === 'NOTE') {
                  // Note Node
                  return (
                    <button
                      key={node.id}
                      onClick={(e) => { e.stopPropagation(); handleNodeClick(node); }}
                      style={{ left: `${node.x}%`, top: `${node.y}%` }}
                      className="absolute group"
                    >
                      <div className="bg-yellow-200 text-yellow-800 p-2 rounded shadow-lg rotate-3 hover:rotate-0 transition-all duration-300 w-10 h-10 flex items-center justify-center border border-yellow-300">
                         <FileText size={20} />
                      </div>
                      <div className="absolute top-0 right-0 w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                    </button>
                  );
               } else {
                 // Standard Biopsy Node
                 return (
                   <button
                     key={node.id}
                     onClick={(e) => { e.stopPropagation(); handleNodeClick(node); }}
                     style={{ left: `${node.x}%`, top: `${node.y}%` }}
                     className="absolute w-12 h-12 bg-yellow-500/20 hover:bg-yellow-400/50 border border-yellow-300/30 animate-pulse transition-all duration-500 rounded-sm cursor-pointer flex items-center justify-center group"
                   >
                      <Eye className="w-5 h-5 text-yellow-200 opacity-50 group-hover:opacity-100 transition-opacity" />
                   </button>
                 );
               }
            })}
            
            {/* Guide Text */}
             <div className="absolute top-10 left-10 font-mono text-xs text-slate-500">
                SCROLL DEPTH: {(scrollProgress * 100).toFixed(0)}%
             </div>

            {/* Boss Layer */}
            {phase === 'BOSS_FIGHT' && (
               <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in">
                  <h2 className="text-4xl md:text-6xl font-black text-red-600 mb-8 glitch-text tracking-tighter">ANOMALY DETECTED</h2>
                  <YearBeast hp={beastHp} onClick={handleBeastClick} />
                  <p className="mt-4 text-slate-400 font-mono text-sm animate-pulse">CLICK THE BEAST TO EXORCISE</p>
               </div>
            )}
          </div>
        </div>
      )}

      {/* Intro */}
      {phase === 'INTRO' && <IntroScreen onStart={handleStart} />}

      {/* Victory / Archive UI */}
      {phase === 'VICTORY' && (
        <div className="absolute inset-0 z-50 bg-slate-950 flex flex-col overflow-hidden animate-in slide-in-from-bottom duration-1000">
           <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-slate-900/50 backdrop-blur">
              <h1 className="text-xl font-serif text-slate-200 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-pink-500"/> Memory Archive
              </h1>
              <button onClick={() => window.location.reload()} className="p-2 hover:bg-slate-800 rounded-full text-slate-400 flex items-center gap-2 text-xs">
                <RotateCcw className="w-4 h-4" /> REBOOT SYSTEM
              </button>
           </div>
           
           <div className="flex-1 overflow-y-auto custom-scrollbar pb-24">
             <div className="container mx-auto max-w-4xl p-4 flex flex-col gap-6">
                
                {/* Info Cards Row */}
                <InfoCards />

                {/* Permanent Artifact: Year Beast Video */}
                <div className="bg-slate-900 border border-red-900/30 rounded-xl p-4 shadow-lg">
                  <div className="flex justify-between items-center mb-3">
                      <h3 className="font-bold text-red-400 flex items-center gap-2 text-sm uppercase tracking-wider">
                        <Film className="w-4 h-4" /> 
                        Captured Anomaly: Year Beast
                      </h3>
                      <span className="text-[10px] font-mono bg-red-900/20 text-red-400 px-2 py-0.5 rounded border border-red-900/30">ARCHIVED</span>
                  </div>
                  <div className="relative aspect-video bg-black rounded-lg overflow-hidden border border-slate-800 group max-w-2xl mx-auto">
                      <video 
                        src={ASSETS.VIDEO_BEAST} 
                        controls 
                        className="w-full h-full object-contain" 
                      />
                  </div>
                </div>

                {/* Main Content Area: Text Output & Video Echo */}
                <div className="grid grid-cols-1 gap-6">
                   <OutputDisplay content={generatedContent} format={request.format} />
                   
                   {generatedContent && (
                      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
                         <div className="flex justify-between items-center mb-4">
                            <h3 className="font-bold text-slate-300 flex items-center gap-2 text-sm"><Video className="w-4 h-4" /> AI Visual Echo</h3>
                            {!videoUrl && (
                                <button 
                                  onClick={handleGenerateVideo} 
                                  disabled={isGenerating}
                                  className="text-xs bg-purple-900/50 text-purple-300 px-3 py-1 rounded border border-purple-500/30 hover:bg-purple-800/50 transition-colors"
                                >
                                   Generate Scene
                                </button>
                            )}
                         </div>
                         {videoUrl ? (
                             <video src={videoUrl} controls autoPlay loop className="w-full rounded-lg border border-slate-700" />
                         ) : (
                             <div className="h-48 bg-slate-950/50 rounded-lg flex items-center justify-center text-slate-600 text-xs border border-dashed border-slate-800">
                                Waiting for visual synthesis...
                             </div>
                         )}
                      </div>
                   )}
                </div>
             </div>
           </div>

           {/* FAB for Input */}
           <button 
              onClick={() => setShowInputModal(true)}
              className="absolute bottom-8 right-8 z-50 bg-neon-pink text-slate-900 font-bold p-4 rounded-full shadow-[0_0_20px_rgba(255,105,180,0.4)] hover:scale-110 transition-transform flex items-center gap-2 hover:bg-rose-400 group"
            >
              <PenTool className="w-6 h-6 group-hover:rotate-12 transition-transform" />
              <span className="hidden md:inline pr-2">记录新记忆</span>
           </button>
        </div>
      )}

      {/* Modals */}
      {activeDialogue && (
        <DialoguePopup 
          text={activeDialogue.text} 
          isError={activeDialogue.isError}
          onClose={() => setActiveDialogue(null)} 
        />
      )}
      
      {showMessageBoard && (
        <MessageBoardModal onClose={() => setShowMessageBoard(false)} />
      )}

      {/* Input Form Modal */}
      {showInputModal && (
        <InputModal onClose={() => setShowInputModal(false)}>
           <InputForm 
             request={request}
             onChange={(k, v) => setRequest(p => ({...p, [k]: v}))}
             onSubmit={handleSubmit}
             isGenerating={isGenerating}
           />
        </InputModal>
      )}

    </div>
  );
};

export default App;