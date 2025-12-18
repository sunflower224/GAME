
export type GamePhase = 'INTRO' | 'PLAYING' | 'BOSS_FIGHT' | 'VICTORY' | 'ENDING';

export type NodeType = 'BIOPSY' | 'IMAGE' | 'NOTE';

export interface Dialogue {
  id: string;
  text: string;
  speaker: string;
}

export interface WindowNode {
  id: string;
  type: NodeType;
  x: number; // Percentage 0-100
  y: number; // Percentage 0-100 relative to layer
  dialogues: string[];
  isOpen: boolean;
  src?: string; // For images
  label?: string; // For tooltips
}

export interface Particle {
  id: number;
  x: number;
  y: number;
  color: string;
  size: number;
  speedX: number;
  speedY: number;
  life: number;
}

// --- Prompt Generator Types ---

export enum PromptFormat {
  MARKDOWN = 'Markdown',
  XML = 'XML'
}

export enum Tone {
  PROFESSIONAL = '专业权威',
  CASUAL = '轻松幽默',
  ACADEMIC = '学术严谨',
  CREATIVE = '创意活泼'
}

export enum ThinkingLevel {
  BASIC = '基础分析',
  DEEP = '深度推理',
  CREATIVE = '发散思维'
}

export interface PromptRequest {
  task: string;
  role: string;
  context: string;
  format: string;
  tone: string;
  thinkingLevel: string;
}
