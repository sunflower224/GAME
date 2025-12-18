
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Volume2, VolumeX, Volume1, SlidersHorizontal, Activity } from 'lucide-react';
import { GamePhase } from '../types';

interface AmbientSoundProps {
  phase: GamePhase;
  cameraY: number;
}

// Music Configuration
const TEMPO = 125;
const LOOKAHEAD = 25.0; // ms
const SCHEDULE_AHEAD_TIME = 0.1; // seconds

export const AmbientSound: React.FC<AmbientSoundProps> = ({ phase, cameraY }) => {
  const [volume, setVolume] = useState(0.5);
  const [isMuted, setIsMuted] = useState(false);
  const [showSlider, setShowSlider] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  // Audio Context & Scheduling Refs
  const audioCtxRef = useRef<AudioContext | null>(null);
  const nextNoteTimeRef = useRef(0.0);
  const current16thNoteRef = useRef(0);
  const timerIDRef = useRef<number | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);

  // State Refs for Audio Scheduler (to access fresh values inside closure)
  const paramsRef = useRef({ phase, cameraY, volume, isMuted });

  useEffect(() => {
    paramsRef.current = { phase, cameraY, volume, isMuted };
  }, [phase, cameraY, volume, isMuted]);

  // --- Sound Synthesis Functions ---

  const playKick = (ctx: AudioContext, time: number, intensity: number) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(masterGainRef.current!);

    osc.frequency.setValueAtTime(150, time);
    osc.frequency.exponentialRampToValueAtTime(0.01, time + 0.5);

    gain.gain.setValueAtTime(0.8 * intensity, time);
    gain.gain.exponentialRampToValueAtTime(0.01, time + 0.5);

    osc.start(time);
    osc.stop(time + 0.5);
  };

  const playHiHat = (ctx: AudioContext, time: number, intensity: number) => {
    const bufferSize = ctx.sampleRate * 0.1; // Short noise burst
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 5000;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.3 * intensity, time);
    gain.gain.exponentialRampToValueAtTime(0.01, time + 0.05);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(masterGainRef.current!);

    noise.start(time);
  };

  const playBass = (ctx: AudioContext, time: number, noteFreq: number, intensity: number, cutoff: number) => {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(noteFreq, time);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 5;
    // Dynamic cutoff based on intensity/scroll
    filter.frequency.setValueAtTime(cutoff, time);
    filter.frequency.linearRampToValueAtTime(cutoff * 0.5, time + 0.1);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.4 * intensity, time);
    gain.gain.linearRampToValueAtTime(0, time + 0.2);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(masterGainRef.current!);

    osc.start(time);
    osc.stop(time + 0.2);
  };

  const playArp = (ctx: AudioContext, time: number, noteFreq: number, intensity: number) => {
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(noteFreq, time);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 2;
    filter.frequency.setValueAtTime(2000 * intensity, time);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.15 * intensity, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.1);

    const pan = ctx.createStereoPanner();
    pan.pan.value = Math.sin(time * 2); // Auto pan

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(pan);
    pan.connect(masterGainRef.current!);

    osc.start(time);
    osc.stop(time + 0.1);
  };

  // --- Scheduler Logic ---

  const scheduleNote = (beatNumber: number, time: number) => {
    const ctx = audioCtxRef.current;
    if (!ctx) return;

    const { phase, cameraY } = paramsRef.current;
    const vh = window.innerHeight;
    
    // Calculate Game Progression (0.0 to 1.0 approx)
    // 0 = Bottom (Subway), 1 = Top (High Rise)
    const rawProgress = Math.min(Math.max(cameraY / (vh * 3), 0), 1);
    
    // Determine Filter Cutoff & Intensity based on height
    // Subway: Muffled (200Hz), High Rise: Bright (2000Hz)
    const bassCutoff = 200 + (rawProgress * 2500);
    const generalIntensity = 0.5 + (rawProgress * 0.5);

    // E Minor Scale frequencies
    const ROOT = 41.20; // E1
    const BASS_NOTES = [ROOT, ROOT, ROOT * 1.5, ROOT * 1.33]; // E, E, B, G approx
    const ARP_NOTES = [329.63, 392.00, 493.88, 587.33]; // E4, G4, B4, D5

    if (phase === 'INTRO') {
      // INTRO: Just a heartbeat
      if (beatNumber % 16 === 0) playKick(ctx, time, 0.5);
    } 
    else if (phase === 'PLAYING' || phase === 'BOSS_FIGHT') {
      const isBoss = phase === 'BOSS_FIGHT';
      const intensityMult = isBoss ? 1.5 : 1.0;

      // 1. KICK (4-on-the-floor)
      if (beatNumber % 4 === 0) {
        playKick(ctx, time, 1.0);
      }

      // 2. BASS (Offbeat rolling bass)
      // Play on every 16th note, accentuating offbeats
      const noteIdx = Math.floor(beatNumber / 4) % 4;
      const freq = BASS_NOTES[noteIdx];
      
      // Subway: Sparse bass. Higher up: Rolling bass.
      if (rawProgress > 0.1 || isBoss) {
        if (beatNumber % 4 === 2) { // The "&" of the beat
          playBass(ctx, time, freq, 0.8 * intensityMult, bassCutoff);
        }
        if (rawProgress > 0.4 && beatNumber % 2 !== 0) { // All offbeats
          playBass(ctx, time, freq, 0.6 * intensityMult, bassCutoff);
        }
      }

      // 3. HI-HATS (Progressive)
      if (rawProgress > 0.2 || isBoss) {
        if (beatNumber % 2 === 0) { // 8th notes
          playHiHat(ctx, time, 0.5 * rawProgress);
        }
        if (rawProgress > 0.7 && beatNumber % 1 === 0) { // 16th notes
           playHiHat(ctx, time, 0.3 * rawProgress);
        }
      }

      // 4. SYNTH ARP (High Rise only)
      if (rawProgress > 0.6 || isBoss) {
         if (beatNumber % 2 === 0) {
            const arpNote = ARP_NOTES[beatNumber % 4];
            playArp(ctx, time, arpNote, rawProgress);
         }
      }
    } 
    else if (phase === 'VICTORY' || phase === 'ENDING') {
       // Gentle pulses
       if (beatNumber % 8 === 0) playArp(ctx, time, ARP_NOTES[0], 0.5);
       if (beatNumber % 8 === 2) playArp(ctx, time, ARP_NOTES[1], 0.5);
       if (beatNumber % 8 === 4) playArp(ctx, time, ARP_NOTES[2], 0.5);
    }
  };

  const nextNote = () => {
    const { phase } = paramsRef.current;
    // Tempo logic: Boss is faster
    const currentTempo = phase === 'BOSS_FIGHT' ? TEMPO * 1.2 : TEMPO;
    const secondsPerBeat = 60.0 / currentTempo;
    
    // Advance time by a 16th note
    nextNoteTimeRef.current += 0.25 * secondsPerBeat;
    current16thNoteRef.current = (current16thNoteRef.current + 1) % 16;
  };

  const scheduler = useCallback(() => {
    const ctx = audioCtxRef.current;
    if (!ctx) return;

    // While there are notes that will need to play before the next interval,
    // schedule them and advance the pointer.
    while (nextNoteTimeRef.current < ctx.currentTime + SCHEDULE_AHEAD_TIME) {
      scheduleNote(current16thNoteRef.current, nextNoteTimeRef.current);
      nextNote();
    }
    timerIDRef.current = requestAnimationFrame(scheduler);
  }, []);

  // --- Initialization & Control ---

  const initAudio = () => {
    if (audioCtxRef.current) return;

    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    const ctx = new AudioContextClass();
    audioCtxRef.current = ctx;

    const master = ctx.createGain();
    master.gain.value = volume;
    master.connect(ctx.destination);
    masterGainRef.current = master;

    nextNoteTimeRef.current = ctx.currentTime + 0.1;
    setIsPlaying(true);
    scheduler();
  };

  // Master Volume Control
  useEffect(() => {
    if (masterGainRef.current && audioCtxRef.current) {
      const target = isMuted ? 0 : volume;
      masterGainRef.current.gain.setTargetAtTime(target, audioCtxRef.current.currentTime, 0.1);
    }
  }, [volume, isMuted]);

  // Handle User Interaction Start (Browser Policy)
  useEffect(() => {
    if ((phase === 'PLAYING' || phase === 'INTRO') && !isPlaying) {
      // Note: This might still wait for a click if the browser is strict, 
      // but usually the "Start" button in Intro is sufficient if we init then.
      // We rely on the user clicking the Mute button if it doesn't auto-start.
    }
  }, [phase, isPlaying]);

  const toggleAudio = () => {
    if (!audioCtxRef.current) {
      initAudio();
    } else {
      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume();
      }
      setIsMuted(!isMuted);
    }
  };

  return (
    <div className="fixed top-4 right-4 z-[100] flex flex-col items-end gap-2">
      <div className="flex items-center gap-2 bg-slate-900/80 backdrop-blur-md p-2 rounded-full border border-neon-green/30 shadow-[0_0_15px_rgba(0,206,209,0.3)]">
        
        {/* Visualizer Activity Indicator */}
        <Activity className={`w-4 h-4 ${isPlaying && !isMuted ? 'text-neon-green animate-pulse' : 'text-slate-600'}`} />

        {showSlider && (
          <div className="animate-in fade-in slide-in-from-right mr-2 h-6 flex items-center">
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={volume}
              onChange={(e) => {
                setVolume(parseFloat(e.target.value));
                if (isMuted) setIsMuted(false);
              }}
              className="w-24 h-1 bg-slate-600 rounded-lg appearance-none cursor-pointer accent-neon-green"
            />
          </div>
        )}
        
        <button 
          onClick={() => setShowSlider(!showSlider)}
          className="p-1 hover:bg-white/10 rounded-full transition-colors text-slate-400 hover:text-white"
        >
          <SlidersHorizontal size={16} />
        </button>

        <button 
          onClick={toggleAudio}
          className={`p-1 hover:bg-white/10 rounded-full transition-colors ${isMuted ? 'text-slate-500' : 'text-neon-green'}`}
          title={isPlaying ? "Mute/Unmute" : "Start Dynamic Audio"}
        >
          {isMuted ? <VolumeX size={20} /> : volume < 0.5 ? <Volume1 size={20} /> : <Volume2 size={20} />}
        </button>
      </div>
    </div>
  );
};
