import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { GameState, BetOption, HistoryRecord, CHIP_VALUES, BetHistory, AutoBetConfig, UserStats, VIPLevel, VIP_LEVELS } from './types';
import { Dice } from './components/Dice';
import { Plate } from './components/Plate';
import { Volume2, VolumeX, Menu, DollarSign, Users, RefreshCw, Flame, User, Zap, Check, Music, Music4, Play, Star, MessageSquare, MessageSquareOff, Plus, ArrowUpRight, X, Wallet, CreditCard, Banknote, History, Clock, Settings, HelpCircle, TrendingUp, Award, Repeat, Maximize2, Minus, BarChart3, Crown, Gift, Info } from 'lucide-react';

// YouTube IFrame API Type Definitions
declare global {
  interface Window {
    YT: {
      Player: new (elementId: string | HTMLElement, options: {
        videoId?: string;
        playerVars?: {
          autoplay?: number;
          loop?: number;
          playlist?: string;
          controls?: number;
          disablekb?: number;
          fs?: number;
          iv_load_policy?: number;
          modestbranding?: number;
          playsinline?: number;
          rel?: number;
          showinfo?: number;
        };
        events?: {
          onReady?: (event: { target: YT.Player }) => void;
          onStateChange?: (event: { data: number; target: YT.Player }) => void;
        };
      }) => YT.Player;
      PlayerState: {
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
        BUFFERING: number;
        CUED: number;
      };
    };
    ytAPIReady?: boolean;
    ytAPIReadyCallback?: () => void;
  }
  
  namespace YT {
    interface Player {
      playVideo(): void;
      pauseVideo(): void;
      stopVideo(): void;
      setVolume(volume: number): void;
      getVolume(): number;
      mute(): void;
      unMute(): void;
      isMuted(): boolean;
      destroy(): void;
    }
  }
}

const TIMER_DURATION = 20; 
const AUTO_OPEN_DELAY = 4000;
const SHAKE_DURATION = 2000;

// Sound Configuration - Sử dụng Web Audio API để tạo âm thanh
// Không cần tải file từ server, hoạt động offline

// Tạo âm thanh giống game casino thực tế - sử dụng nhiều kỹ thuật nâng cao
// Nhận audioContext từ bên ngoài để có thể dùng chung và đảm bảo unlock
const createSound = (type: string, frequency: number, duration: number, volume: number = 0.5, audioContext?: AudioContext) => {
  try {
    // Sử dụng audioContext được truyền vào, hoặc tạo mới nếu chưa có
    if (!audioContext) {
      audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    
    // Đảm bảo audio context được resume (unlock)
    if (audioContext.state === 'suspended') {
      audioContext.resume().catch(e => console.warn('Failed to resume audio context:', e));
    }
    
    const now = audioContext.currentTime;
    
    switch(type) {
      case 'chip': // Âm thanh chip casino - giống slot machine chip drop
        {
          // Tạo âm thanh chip rơi kim loại với nhiều layer
          const osc1 = audioContext.createOscillator();
          const osc2 = audioContext.createOscillator();
          const osc3 = audioContext.createOscillator();
          const gain = audioContext.createGain();
          const filter1 = audioContext.createBiquadFilter();
          const filter2 = audioContext.createBiquadFilter();
          
          // Layer 1: Tần số chính
          osc1.type = 'sine';
          osc1.frequency.value = frequency;
          
          // Layer 2: Harmonic
          osc2.type = 'triangle';
          osc2.frequency.value = frequency * 2.2;
          
          // Layer 3: High frequency "ting"
          osc3.type = 'sine';
          osc3.frequency.value = frequency * 4.5;
          
          filter1.type = 'highpass';
          filter1.frequency.value = frequency * 0.8;
          
          filter2.type = 'lowpass';
          filter2.frequency.value = frequency * 6;
          filter2.Q.value = 2;
          
          osc1.connect(filter1);
          osc2.connect(filter1);
          osc3.connect(filter1);
          filter1.connect(filter2);
          filter2.connect(gain);
          gain.connect(audioContext.destination);
          
          // Envelope giống chip rơi thật
          gain.gain.setValueAtTime(0, now);
          gain.gain.linearRampToValueAtTime(volume * 0.9, now + 0.002);
          gain.gain.exponentialRampToValueAtTime(volume * 0.5, now + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.01, now + duration);
          
          osc1.start(now);
          osc2.start(now);
          osc3.start(now);
          osc1.stop(now + duration);
          osc2.stop(now + duration);
          osc3.stop(now + duration);
        }
        break;
        
      case 'click': // Click UI casino - mềm và rõ ràng
        {
          const osc1 = audioContext.createOscillator();
          const osc2 = audioContext.createOscillator();
          const gain = audioContext.createGain();
          const filter = audioContext.createBiquadFilter();
          
          osc1.type = 'sine';
          osc1.frequency.value = frequency;
          
          osc2.type = 'triangle';
          osc2.frequency.value = frequency * 1.5;
          
          filter.type = 'lowpass';
          filter.frequency.value = frequency * 5;
          filter.Q.value = 2;
          
          osc1.connect(filter);
          osc2.connect(filter);
          filter.connect(gain);
          gain.connect(audioContext.destination);
          
          gain.gain.setValueAtTime(0, now);
          gain.gain.linearRampToValueAtTime(volume * 0.9, now + 0.001);
          gain.gain.exponentialRampToValueAtTime(0.01, now + duration);
          
          osc1.start(now);
          osc2.start(now);
          osc1.stop(now + duration);
          osc2.stop(now + duration);
        }
        break;
        
      case 'pop': // Pop UI casino - nhẹ và mượt
        {
          const osc1 = audioContext.createOscillator();
          const osc2 = audioContext.createOscillator();
          const gain = audioContext.createGain();
          const filter = audioContext.createBiquadFilter();
          
          osc1.type = 'sine';
          osc1.frequency.setValueAtTime(frequency * 1.9, now);
          osc1.frequency.exponentialRampToValueAtTime(frequency * 0.95, now + duration * 0.4);
          osc1.frequency.linearRampToValueAtTime(frequency, now + duration);
          
          osc2.type = 'triangle';
          osc2.frequency.setValueAtTime(frequency * 2.5, now);
          osc2.frequency.exponentialRampToValueAtTime(frequency * 1.2, now + duration * 0.3);
          
          filter.type = 'lowpass';
          filter.frequency.value = frequency * 6;
          filter.Q.value = 1.5;
          
          osc1.connect(filter);
          osc2.connect(filter);
          filter.connect(gain);
          gain.connect(audioContext.destination);
          
          gain.gain.setValueAtTime(0, now);
          gain.gain.linearRampToValueAtTime(volume * 0.85, now + 0.003);
          gain.gain.exponentialRampToValueAtTime(0.01, now + duration);
          
          osc1.start(now);
          osc2.start(now);
          osc1.stop(now + duration);
          osc2.stop(now + duration);
        }
        break;
        
      case 'whoosh': // Whoosh giống slot machine reveal/transition
        {
          const noise = audioContext.createBufferSource();
          const buffer = audioContext.createBuffer(1, audioContext.sampleRate * duration, audioContext.sampleRate);
          const data = buffer.getChannelData(0);
          
          // Tạo noise với envelope
          for (let i = 0; i < buffer.length; i++) {
            const t = i / buffer.length;
            const envelope = Math.sin(t * Math.PI);
            data[i] = (Math.random() * 2 - 1) * envelope * 0.7;
          }
          
          noise.buffer = buffer;
          
          const filter = audioContext.createBiquadFilter();
          const gain = audioContext.createGain();
          
          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(frequency * 12, now);
          filter.frequency.exponentialRampToValueAtTime(frequency * 2.5, now + duration);
          filter.Q.value = 0.8;
          
          noise.connect(filter);
          filter.connect(gain);
          gain.connect(audioContext.destination);
          
          gain.gain.setValueAtTime(0, now);
          gain.gain.linearRampToValueAtTime(volume * 0.5, now + 0.015);
          gain.gain.linearRampToValueAtTime(volume * 0.35, now + duration * 0.6);
          gain.gain.exponentialRampToValueAtTime(0.01, now + duration);
          
          noise.start(now);
          noise.stop(now + duration);
        }
        break;
        
      case 'win': // Âm thanh jackpot - giống slot machine big win
        {
          // Tạo chuỗi nốt nhạc jackpot với nhiều layer
          const notes = [
            { freq: frequency, time: 0 },
            { freq: frequency * 1.2599, time: 0.12 }, // Major third
            { freq: frequency * 1.4983, time: 0.24 }, // Perfect fourth
            { freq: frequency * 1.6818, time: 0.36 }, // Perfect fifth
            { freq: frequency * 2, time: 0.48 } // Octave
          ];
          
          notes.forEach((note, i) => {
            const osc1 = audioContext.createOscillator();
            const osc2 = audioContext.createOscillator();
            const osc3 = audioContext.createOscillator();
            const gain = audioContext.createGain();
            const filter = audioContext.createBiquadFilter();
            
            // Layer 1: Fundamental
            osc1.type = 'sine';
            osc1.frequency.value = note.freq;
            
            // Layer 2: Harmonic
            osc2.type = 'triangle';
            osc2.frequency.value = note.freq * 2;
            
            // Layer 3: Bright layer
            osc3.type = 'square';
            osc3.frequency.value = note.freq * 3;
            
            filter.type = 'lowpass';
            filter.frequency.value = note.freq * 8;
            filter.Q.value = 1;
            
            osc1.connect(filter);
            osc2.connect(filter);
            osc3.connect(filter);
            filter.connect(gain);
            gain.connect(audioContext.destination);
            
            const startTime = now + note.time;
            const noteDuration = i === notes.length - 1 ? 0.4 : 0.25;
            
            gain.gain.setValueAtTime(0, startTime);
            gain.gain.linearRampToValueAtTime(volume * (i === notes.length - 1 ? 1.0 : 0.7), startTime + 0.01);
            gain.gain.linearRampToValueAtTime(volume * (i === notes.length - 1 ? 0.8 : 0.5), startTime + noteDuration * 0.6);
            gain.gain.exponentialRampToValueAtTime(0.01, startTime + noteDuration);
            
            osc1.start(startTime);
            osc2.start(startTime);
            osc3.start(startTime);
            osc1.stop(startTime + noteDuration);
            osc2.stop(startTime + noteDuration);
            osc3.stop(startTime + noteDuration);
          });
        }
        break;
        
      case 'lose': // Âm thanh thua - giống slot machine lose
        {
          const osc1 = audioContext.createOscillator();
          const osc2 = audioContext.createOscillator();
          const gain = audioContext.createGain();
          const filter = audioContext.createBiquadFilter();
          
          osc1.type = 'sawtooth';
          osc1.frequency.setValueAtTime(frequency * 1.3, now);
          osc1.frequency.exponentialRampToValueAtTime(frequency * 0.45, now + duration);
          
          osc2.type = 'square';
          osc2.frequency.setValueAtTime(frequency * 0.8, now);
          osc2.frequency.exponentialRampToValueAtTime(frequency * 0.35, now + duration);
          
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(frequency * 3, now);
          filter.frequency.exponentialRampToValueAtTime(frequency * 1.5, now + duration);
          filter.Q.value = 0.8;
          
          osc1.connect(filter);
          osc2.connect(filter);
          filter.connect(gain);
          gain.connect(audioContext.destination);
          
          gain.gain.setValueAtTime(0, now);
          gain.gain.linearRampToValueAtTime(volume * 0.6, now + 0.03);
          gain.gain.linearRampToValueAtTime(volume * 0.4, now + duration * 0.4);
          gain.gain.exponentialRampToValueAtTime(0.01, now + duration);
          
          osc1.start(now);
          osc2.start(now);
          osc1.stop(now + duration);
          osc2.stop(now + duration);
        }
        break;
        
      case 'shake': // Âm thanh lắc xúc xắc thực tế - 3 xúc xắc va chạm trong bát
        {
          // Mô phỏng 3 xúc xắc va chạm vào nhau và vào thành bát
          const diceCount = 3;
          const impactsPerDice = 8;
          
          // Tạo âm thanh va chạm giữa các xúc xắc (wooden/plastic)
          for (let d = 0; d < diceCount; d++) {
            for (let i = 0; i < impactsPerDice; i++) {
              const baseDelay = (d * 0.05) + (i * (duration / impactsPerDice)) + (Math.random() - 0.5) * 0.03;
              const impactDuration = 0.08 + Math.random() * 0.06;
              
              // Va chạm giữa 2 xúc xắc - tạo 2 impact gần nhau
              const impact1 = audioContext.createOscillator();
              const impact2 = audioContext.createOscillator();
              const impact3 = audioContext.createOscillator();
              const gain = audioContext.createGain();
              const filter1 = audioContext.createBiquadFilter();
              const filter2 = audioContext.createBiquadFilter();
              
              // Impact chính - tần số trung bình, giống gỗ/nhựa
              impact1.type = 'square';
              impact1.frequency.value = 250 + Math.random() * 150;
              
              // Impact phụ - tần số cao hơn, giống va chạm sắc
              impact2.type = 'sine';
              impact2.frequency.value = 800 + Math.random() * 400;
              
              // Impact nhỏ - tần số rất cao, giống chấm nhỏ
              impact3.type = 'sine';
              impact3.frequency.value = 1500 + Math.random() * 500;
              
              // Lowpass để làm mềm âm gỗ
              filter1.type = 'lowpass';
              filter1.frequency.value = 800 + Math.random() * 400;
              filter1.Q.value = 1.5 + Math.random() * 1;
              
              // Highpass để loại bỏ tần số quá thấp
              filter2.type = 'highpass';
              filter2.frequency.value = 100;
              filter2.Q.value = 0.5;
              
              impact1.connect(filter1);
              impact2.connect(filter1);
              impact3.connect(filter1);
              filter1.connect(filter2);
              filter2.connect(gain);
              gain.connect(audioContext.destination);
              
              const startTime = now + baseDelay;
              const impactVolume = volume * (0.2 + Math.random() * 0.15);
              
              // Envelope thực tế - attack rất nhanh, decay nhanh
              gain.gain.setValueAtTime(0, startTime);
              gain.gain.linearRampToValueAtTime(impactVolume, startTime + 0.0005);
              gain.gain.exponentialRampToValueAtTime(impactVolume * 0.4, startTime + impactDuration * 0.15);
              gain.gain.exponentialRampToValueAtTime(0.01, startTime + impactDuration);
              
              impact1.start(startTime);
              impact2.start(startTime);
              impact3.start(startTime);
              impact1.stop(startTime + impactDuration);
              impact2.stop(startTime + impactDuration);
              impact3.stop(startTime + impactDuration);
            }
          }
          
          // Thêm một số va chạm vào thành bát (ceramic/metal sound) - tần số cao hơn
          const bowlImpacts = 4;
          for (let i = 0; i < bowlImpacts; i++) {
            const delay = (i * (duration / bowlImpacts)) + Math.random() * 0.1;
            const impactDuration = 0.1 + Math.random() * 0.08;
            
            const osc1 = audioContext.createOscillator();
            const osc2 = audioContext.createOscillator();
            const gain = audioContext.createGain();
            const filter = audioContext.createBiquadFilter();
            
            // Tần số cao hơn - giống ceramic/metal
            osc1.type = 'sine';
            osc1.frequency.value = 1200 + Math.random() * 600;
            
            osc2.type = 'triangle';
            osc2.frequency.value = 2000 + Math.random() * 800;
            
            filter.type = 'bandpass';
            filter.frequency.value = 1500 + Math.random() * 500;
            filter.Q.value = 3 + Math.random() * 3;
            
            osc1.connect(filter);
            osc2.connect(filter);
            filter.connect(gain);
            gain.connect(audioContext.destination);
            
            const startTime = now + delay;
            const impactVolume = volume * (0.15 + Math.random() * 0.1);
            
            gain.gain.setValueAtTime(0, startTime);
            gain.gain.linearRampToValueAtTime(impactVolume, startTime + 0.001);
            gain.gain.exponentialRampToValueAtTime(impactVolume * 0.3, startTime + impactDuration * 0.2);
            gain.gain.exponentialRampToValueAtTime(0.01, startTime + impactDuration);
            
            osc1.start(startTime);
            osc2.start(startTime);
            osc1.stop(startTime + impactDuration);
            osc2.stop(startTime + impactDuration);
          }
          
          // Layer noise cho cảm giác xúc xắc lăn/rung trên bề mặt
          const rollNoise = audioContext.createBufferSource();
          const buffer = audioContext.createBuffer(1, audioContext.sampleRate * duration, audioContext.sampleRate);
          const data = buffer.getChannelData(0);
          
          // Tạo noise với variation theo thời gian
          for (let i = 0; i < buffer.length; i++) {
            const t = i / buffer.length;
            // Tăng intensity ở giữa (khi lắc mạnh nhất)
            const intensity = Math.sin(t * Math.PI) * 0.2 + 0.1;
            data[i] = (Math.random() * 2 - 1) * intensity;
          }
          
          rollNoise.buffer = buffer;
          
          const noiseFilter = audioContext.createBiquadFilter();
          const noiseGain = audioContext.createGain();
          
          // Lowpass để giống âm thanh lăn
          noiseFilter.type = 'lowpass';
          noiseFilter.frequency.value = 300 + Math.random() * 200;
          noiseFilter.Q.value = 0.5;
          
          rollNoise.connect(noiseFilter);
          noiseFilter.connect(noiseGain);
          noiseGain.connect(audioContext.destination);
          
          // Envelope tăng dần rồi giảm dần
          noiseGain.gain.setValueAtTime(0, now);
          noiseGain.gain.linearRampToValueAtTime(volume * 0.12, now + 0.1);
          noiseGain.gain.linearRampToValueAtTime(volume * 0.15, now + duration * 0.5);
          noiseGain.gain.exponentialRampToValueAtTime(0.01, now + duration);
          
          rollNoise.start(now);
          rollNoise.stop(now + duration);
        }
        break;
        
      case 'cash': // Âm thanh tiền - giống casino cash register
        {
          // Tạo chuỗi click nhanh giống máy đếm tiền
          const clickCount = 4;
          for (let i = 0; i < clickCount; i++) {
            const osc1 = audioContext.createOscillator();
            const osc2 = audioContext.createOscillator();
            const gain = audioContext.createGain();
            const filter = audioContext.createBiquadFilter();
            
            osc1.type = 'square';
            osc1.frequency.value = frequency * (1.2 + i * 0.25);
            
            osc2.type = 'sine';
            osc2.frequency.value = frequency * (1.8 + i * 0.15);
            
            filter.type = 'bandpass';
            filter.frequency.value = frequency * (2.5 + i * 0.2);
            filter.Q.value = 12;
            
            osc1.connect(filter);
            osc2.connect(filter);
            filter.connect(gain);
            gain.connect(audioContext.destination);
            
            const startTime = now + i * 0.06;
            const clickDuration = 0.04 + Math.random() * 0.02;
            
            gain.gain.setValueAtTime(0, startTime);
            gain.gain.linearRampToValueAtTime(volume * (0.7 - i * 0.05), startTime + 0.001);
            gain.gain.exponentialRampToValueAtTime(0.01, startTime + clickDuration);
            
            osc1.start(startTime);
            osc2.start(startTime);
            osc1.stop(startTime + clickDuration);
            osc2.stop(startTime + clickDuration);
          }
        }
        break;
        
      default:
        {
          const osc = audioContext.createOscillator();
          const gain = audioContext.createGain();
          
          osc.type = 'sine';
          osc.frequency.value = frequency;
          
          osc.connect(gain);
          gain.connect(audioContext.destination);
          
          gain.gain.setValueAtTime(0, now);
          gain.gain.linearRampToValueAtTime(volume, now + 0.01);
          gain.gain.exponentialRampToValueAtTime(0.01, now + duration);
          
          osc.start(now);
          osc.stop(now + duration);
        }
    }
  } catch (e) {
    console.warn('Web Audio API not supported or error:', e);
  }
};

// Sound Configuration - Giống game casino thực tế
const SOUND_CONFIG: { [key: string]: { type: string, frequency: number, duration: number, volume: number, playbackRate?: number, description: string } } = {
  shake: {
    type: 'shake',
    frequency: 400,
    duration: 0.6,
    volume: 0.85,
    description: 'Âm thanh lắc xúc xắc thực tế'
  },
  bet: {
    type: 'chip',
    frequency: 1100,
    duration: 0.18,
    volume: 0.65,
    description: 'Âm thanh đặt cược (chip drop)'
  },
  win: {
    type: 'win',
    frequency: 523.25, // Nốt C5
    duration: 0.7,
    volume: 0.85,
    description: 'Âm thanh jackpot (big win)'
  },
  tick: {
    type: 'click',
    frequency: 750,
    duration: 0.05,
    volume: 0.25,
    description: 'Âm thanh đếm ngược'
  },
  open: {
    type: 'whoosh',
    frequency: 180,
    duration: 0.75,
    volume: 0.65,
    description: 'Âm thanh mở bát (reveal)'
  },
  confirm: {
    type: 'pop',
    frequency: 850,
    duration: 0.2,
    volume: 0.55,
    description: 'Âm thanh xác nhận'
  },
  chipFly: {
    type: 'whoosh',
    frequency: 280,
    duration: 0.55,
    volume: 0.35,
    description: 'Âm thanh chip bay'
  },
  chipSelect: {
    type: 'chip',
    frequency: 950,
    duration: 0.14,
    volume: 0.5,
    description: 'Âm thanh chọn chip'
  },
  chipLand: {
    type: 'chip',
    frequency: 750,
    duration: 0.12,
    volume: 0.45,
    description: 'Âm thanh chip hạ cánh'
  },
  reset: {
    type: 'whoosh',
    frequency: 220,
    duration: 0.4,
    volume: 0.5,
    description: 'Âm thanh reset'
  },
  buttonClick: {
    type: 'click',
    frequency: 680,
    duration: 0.07,
    volume: 0.4,
    description: 'Âm thanh click nút UI'
  },
  chat: {
    type: 'pop',
    frequency: 580,
    duration: 0.12,
    volume: 0.3,
    description: 'Âm thanh chat'
  },
  cash: {
    type: 'cash',
    frequency: 1400,
    duration: 0.28,
    volume: 0.6,
    description: 'Âm thanh giao dịch (cash register)'
  },
  lose: {
    type: 'lose',
    frequency: 180,
    duration: 0.55,
    volume: 0.35,
    description: 'Âm thanh thua cược (lose)'
  },
  hover: {
    type: 'pop',
    frequency: 680,
    duration: 0.05,
    volume: 0.25,
    description: 'Âm thanh hover'
  }
};

// Ambient Background Music - Casino theme
// YouTube Background Music
const BGM_CONFIG = {
  videoId: "b-FHfiM8ILo", // YouTube video ID
  volume: 0.15, // Nhẹ nhàng hơn để không làm phiền
  fadeInDuration: 2000, // Fade in 2 giây
  fadeOutDuration: 1000 // Fade out 1 giây
};

// Decorative Corner SVG
const CornerOrnament: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" className={`w-6 h-6 ${className}`} xmlns="http://www.w3.org/2000/svg">
    <path d="M2 2H8C8 2 8 4 6 4H4V6C4 8 2 8 2 8V2Z" fill="currentColor"/>
    <path d="M22 2H16C16 2 16 4 18 4H20V6C20 8 22 8 22 8V2Z" fill="currentColor" transform="rotate(90 12 12)"/>
    <path d="M2 22H8C8 22 8 20 6 20H4V18C4 16 2 16 2 16V22Z" fill="currentColor" transform="rotate(-90 12 12)"/>
    <path d="M22 22H16C16 22 16 20 18 20H20V18C20 16 22 16 22 16V22Z" fill="currentColor" transform="rotate(180 12 12)"/>
  </svg>
);

// --- VISUAL EFFECTS COMPONENTS ---

// 1. Flying Chip Animation
interface FlyingChipData {
    id: number;
    start: { x: number, y: number };
    target: BetOption;
    value: number;
}
const FlyingChip: React.FC<{ data: FlyingChipData, onComplete: () => void }> = ({ data, onComplete }) => {
    // We approximate the target relative to the bottom center (start)
    // TAI is Left/Up, XIU is Right/Up
    const tx = data.target === 'TAI' ? '-25vw' : '25vw';
    const ty = '-40vh'; 

    return (
        <div 
            className="fixed bottom-10 left-1/2 w-10 h-10 rounded-full z-[100] animate-fly-chip pointer-events-none"
            style={{ 
                '--tx': tx, 
                '--ty': ty,
                marginLeft: '-20px' // Center horizontally
            } as React.CSSProperties}
            onAnimationEnd={onComplete}
        >
             <div className="w-full h-full rounded-full border-2 border-dashed border-white/50 bg-yellow-500 shadow-xl flex items-center justify-center">
                 <div className="w-3/4 h-3/4 bg-white/20 rounded-full"></div>
             </div>
        </div>
    );
};

// 2. Coin Rain
const CoinRain = ({ active }: { active: boolean }) => {
    if (!active) return null;
    return (
        <div className="fixed inset-0 pointer-events-none z-[80] overflow-hidden">
            {Array.from({ length: 40 }).map((_, i) => (
                <div
                    key={i}
                    className="absolute animate-coin-fall flex items-center justify-center"
                    style={{
                        left: `${Math.random() * 100}%`,
                        top: `-60px`,
                        animationDuration: `${1.5 + Math.random() * 1.5}s`,
                        animationDelay: `${Math.random() * 0.5}s`,
                    }}
                >
                    <div className="w-8 h-8 rounded-full bg-yellow-400 border-2 border-yellow-200 shadow-lg flex items-center justify-center animate-spin text-yellow-700 font-bold">
                         $
                    </div>
                </div>
            ))}
        </div>
    );
};

// 5. Chat Component
interface ChatMsg { id: number; user: string; text: string; isUser?: boolean; }
const Chat = ({ username, playSound, onClose }: { username: string; playSound: (key: string) => void; onClose: () => void }) => {
    const [messages, setMessages] = useState<ChatMsg[]>([]);
    const [inputMessage, setInputMessage] = useState('');
    const [isMinimized, setIsMinimized] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const chatContainerRef = useRef<HTMLDivElement>(null);
    
    // Auto-scroll to bottom when new messages arrive
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);
    
    // Generate fake messages
    useEffect(() => {
        const interval = setInterval(() => {
            if (Math.random() > 0.4) return; // Randomize timing
            
            const users = ["Đại Gia", "Thánh Tài", "Xỉu Chủ", "Bình Dân", "ProVip", "Noname", "Cao Thủ"];
            const texts = ["Tài đi ae", "Xỉu chắc rồi", "Cầu bệt đẹp", "All in Tài", "Chết tôi rồi", "Húp!", "Về bờ", "Lẻ Tài Chẵn Xỉu", "Nổ hũ đi"];
            
            const newUser = users[Math.floor(Math.random() * users.length)];
            const newText = texts[Math.floor(Math.random() * texts.length)];
            const newId = Date.now();
            
            // Add new message
            setMessages(prev => {
                const newList = [...prev, { id: newId, user: newUser, text: newText, isUser: false }];
                return newList.slice(-20); // Keep max 20 messages
            });

            // Remove message after 8 seconds
            setTimeout(() => {
                setMessages(prev => prev.filter(m => m.id !== newId));
            }, 8000);

        }, 2000); // Generate new message every ~2s (subject to random check)
        return () => clearInterval(interval);
    }, []);

    const handleSendMessage = (e: React.FormEvent) => {
        e.preventDefault();
        if (!inputMessage.trim()) return;
        
        playSound('buttonClick');
        const newId = Date.now();
        setMessages(prev => {
            const newList = [...prev, { id: newId, user: username, text: inputMessage.trim(), isUser: true }];
            return newList.slice(-20);
        });
        setInputMessage('');
        
        // Remove user message after 8 seconds
        setTimeout(() => {
            setMessages(prev => prev.filter(m => m.id !== newId));
        }, 8000);
    };

    return (
        <div className={`absolute top-2 left-2 w-64 sm:w-72 bg-black/80 backdrop-blur-md rounded-lg border border-gray-700 shadow-2xl z-50 flex flex-col pointer-events-auto ${isMinimized ? 'max-h-[40px]' : 'max-h-[220px]'}`}>
            {/* Chat Header */}
            <div className="px-3 py-2 border-b border-gray-700 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <MessageSquare size={16} className="text-blue-400" />
                    <span className="text-sm font-bold text-white">Chat</span>
                </div>
                <div className="flex items-center gap-1">
                    <button
                        onClick={() => {
                            playSound('buttonClick');
                            setIsMinimized(!isMinimized);
                        }}
                        className="p-1 hover:bg-gray-700 rounded transition-colors text-gray-400 hover:text-white"
                        title={isMinimized ? "Mở rộng" : "Thu gọn"}
                    >
                        {isMinimized ? <Maximize2 size={14} /> : <Minus size={14} />}
                    </button>
                    <button
                        onClick={() => {
                            playSound('buttonClick');
                            onClose();
                        }}
                        className="p-1 hover:bg-red-600/30 rounded transition-colors text-gray-400 hover:text-red-400"
                        title="Đóng"
                    >
                        <X size={14} />
                    </button>
                </div>
            </div>
            
            {!isMinimized && (
                <>
                    {/* Messages Container */}
                    <div 
                        ref={chatContainerRef}
                        className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-1.5 max-h-[120px]"
                    >
                        {messages.length === 0 ? (
                            <div className="text-center text-gray-500 text-xs py-4">Chưa có tin nhắn nào...</div>
                        ) : (
                            messages.map((msg) => (
                                <div 
                                    key={msg.id} 
                                    className={`animate-chat-in rounded px-2 py-1.5 shadow-sm flex flex-col ${
                                        msg.isUser 
                                            ? 'bg-blue-600/30 border-l-2 border-blue-400 ml-4' 
                                            : 'bg-black/60 border-l-2 border-yellow-500'
                                    }`}
                                >
                                    <span className={`text-[9px] font-bold leading-tight truncate ${
                                        msg.isUser ? 'text-blue-300' : 'text-yellow-400'
                                    }`}>
                                        {msg.user}
                                    </span>
                                    <span className="text-[9px] text-white leading-tight break-words">{msg.text}</span>
                                </div>
                            ))
                        )}
                        <div ref={messagesEndRef} />
                    </div>
                    
                    {/* Input Area */}
                    <form onSubmit={handleSendMessage} className="p-2 border-t border-gray-700">
                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={inputMessage}
                                onChange={(e) => setInputMessage(e.target.value)}
                                placeholder="Nhập tin nhắn..."
                                maxLength={100}
                                className="flex-1 px-3 py-1.5 bg-gray-800 border border-gray-600 rounded-lg text-white text-xs placeholder-gray-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                            />
                            <button
                                type="submit"
                                disabled={!inputMessage.trim()}
                                className="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 disabled:cursor-not-allowed text-white text-xs font-bold rounded-lg transition-colors active:scale-95"
                            >
                                Gửi
                            </button>
                        </div>
                    </form>
                </>
            )}
        </div>
    );
};

// 6. Statistics Modal
const StatisticsModal = ({ isOpen, onClose, stats, vipLevel, playSound }: any) => {
    if (!isOpen) return null;
    
    return (
        <div className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-pop-in">
            <div className="w-full max-w-2xl bg-gradient-to-b from-zinc-800 to-zinc-900 rounded-2xl border border-yellow-600/30 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
                <div className="flex justify-between items-center p-4 bg-black/40 border-b border-white/5 shrink-0">
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        <BarChart3 className="text-blue-500" />
                        THỐNG KÊ
                    </h2>
                    <button onClick={() => { playSound('buttonClick'); onClose(); }} className="text-gray-400 hover:text-white">
                        <X size={20} />
                    </button>
                </div>
                
                <div className="p-4 sm:p-6 flex flex-col gap-4 overflow-y-auto custom-scrollbar">
                    {/* VIP Level */}
                    <div className="bg-gradient-to-r from-yellow-600/20 to-yellow-800/20 p-4 rounded-lg border border-yellow-600/30">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <Crown className="text-yellow-400" size={24} />
                                <div>
                                    <div className="text-yellow-400 font-bold text-lg">{vipLevel.name}</div>
                                    <div className="text-gray-400 text-xs">Cấp độ VIP {vipLevel.level}</div>
                                </div>
                            </div>
                            <div className="text-right">
                                <div className="text-gray-400 text-xs">Tổng cược</div>
                                <div className="text-white font-bold">{new Intl.NumberFormat('vi-VN').format(stats.totalWagered)} đ</div>
                            </div>
                        </div>
                    </div>
                    
                    {/* Stats Grid */}
                    <div className="grid grid-cols-2 gap-3">
                        <div className="bg-black/30 p-3 rounded-lg border border-white/5">
                            <div className="text-gray-400 text-xs mb-1">Tổng cược</div>
                            <div className="text-white font-bold text-lg">{stats.totalBets}</div>
                        </div>
                        <div className="bg-black/30 p-3 rounded-lg border border-white/5">
                            <div className="text-gray-400 text-xs mb-1">Tỷ lệ thắng</div>
                            <div className="text-green-400 font-bold text-lg">{stats.winRate.toFixed(1)}%</div>
                        </div>
                        <div className="bg-black/30 p-3 rounded-lg border border-white/5">
                            <div className="text-gray-400 text-xs mb-1">Thắng</div>
                            <div className="text-green-400 font-bold text-lg">{stats.totalWins}</div>
                        </div>
                        <div className="bg-black/30 p-3 rounded-lg border border-white/5">
                            <div className="text-gray-400 text-xs mb-1">Thua</div>
                            <div className="text-red-400 font-bold text-lg">{stats.totalLosses}</div>
                        </div>
                        <div className="bg-black/30 p-3 rounded-lg border border-white/5">
                            <div className="text-gray-400 text-xs mb-1">Tổng thắng</div>
                            <div className="text-green-400 font-bold text-lg">{new Intl.NumberFormat('vi-VN').format(stats.totalWon)} đ</div>
                        </div>
                        <div className="bg-black/30 p-3 rounded-lg border border-white/5">
                            <div className="text-gray-400 text-xs mb-1">Tổng thua</div>
                            <div className="text-red-400 font-bold text-lg">{new Intl.NumberFormat('vi-VN').format(stats.totalLost)} đ</div>
                        </div>
                        <div className="bg-black/30 p-3 rounded-lg border border-white/5">
                            <div className="text-gray-400 text-xs mb-1">Thắng lớn nhất</div>
                            <div className="text-yellow-400 font-bold text-lg">{new Intl.NumberFormat('vi-VN').format(stats.biggestWin)} đ</div>
                        </div>
                        <div className="bg-black/30 p-3 rounded-lg border border-white/5">
                            <div className="text-gray-400 text-xs mb-1">Chuỗi thắng</div>
                            <div className="text-green-400 font-bold text-lg">{stats.longestWinStreak}</div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

// 7. Bet History Modal
const BetHistoryModal = ({ isOpen, onClose, betHistory, playSound }: any) => {
    if (!isOpen) return null;
    
    return (
        <div className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-pop-in">
            <div className="w-full max-w-2xl bg-gradient-to-b from-zinc-800 to-zinc-900 rounded-2xl border border-yellow-600/30 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
                <div className="flex justify-between items-center p-4 bg-black/40 border-b border-white/5 shrink-0">
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        <History className="text-blue-500" />
                        LỊCH SỬ CƯỢC
                    </h2>
                    <button onClick={() => { playSound('buttonClick'); onClose(); }} className="text-gray-400 hover:text-white">
                        <X size={20} />
                    </button>
                </div>
                
                <div className="p-4 sm:p-6 flex flex-col gap-2 overflow-y-auto custom-scrollbar">
                    {betHistory.length === 0 ? (
                        <div className="flex flex-col items-center justify-center text-gray-500 opacity-50 py-12">
                            <History size={48} className="mb-2" />
                            <span className="text-sm">Chưa có lịch sử cược</span>
                        </div>
                    ) : (
                        betHistory.map((bet: BetHistory) => (
                            <div key={bet.id} className={`bg-black/30 p-3 rounded-lg border ${bet.won ? 'border-green-500/30' : 'border-red-500/30'} flex items-center justify-between`}>
                                <div className="flex items-center gap-3">
                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${bet.won ? 'bg-green-500/20 text-green-500' : 'bg-red-500/20 text-red-500'}`}>
                                        {bet.won ? <Check size={20} /> : <X size={20} />}
                                    </div>
                                    <div className="flex flex-col">
                                        <div className="flex items-center gap-2">
                                            <span className={`font-bold text-sm ${bet.option === 'TAI' ? 'text-red-400' : 'text-blue-400'}`}>
                                                {bet.option}
                                            </span>
                                            <span className="text-xs text-gray-400">#{bet.sessionId}</span>
                                        </div>
                                        <div className="text-xs text-gray-500 flex items-center gap-2">
                                            <Clock size={10} /> {bet.time}
                                            <span className="text-gray-600">•</span>
                                            <span>{bet.dice.join(', ')}</span>
                                        </div>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <div className={`font-bold ${bet.won ? 'text-green-400' : 'text-red-400'}`}>
                                        {bet.won ? '+' : '-'}{new Intl.NumberFormat('vi-VN').format(bet.won ? bet.winAmount : bet.amount)}
                                    </div>
                                    <div className="text-xs text-gray-500">Cược: {new Intl.NumberFormat('vi-VN').format(bet.amount)}</div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
};

// 8. Auto Bet Modal
const AutoBetModal = ({ isOpen, onClose, autoBet, setAutoBet, playSound, balance }: any) => {
    if (!isOpen) return null;
    const [localAmount, setLocalAmount] = useState(autoBet.amount.toString());
    
    return (
        <div className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-pop-in">
            <div className="w-full max-w-md bg-gradient-to-b from-zinc-800 to-zinc-900 rounded-2xl border border-yellow-600/30 shadow-2xl overflow-hidden flex flex-col">
                <div className="flex justify-between items-center p-4 bg-black/40 border-b border-white/5 shrink-0">
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        <Repeat className="text-purple-500" />
                        TỰ ĐỘNG ĐẶT CƯỢC
                    </h2>
                    <button onClick={() => { playSound('buttonClick'); onClose(); }} className="text-gray-400 hover:text-white">
                        <X size={20} />
                    </button>
                </div>
                
                <div className="p-4 sm:p-6 flex flex-col gap-4 overflow-y-auto">
                    <div className="flex items-center justify-between">
                        <span className="text-white">Bật tự động</span>
                        <button
                            onClick={() => {
                                playSound('buttonClick');
                                setAutoBet({ ...autoBet, enabled: !autoBet.enabled });
                            }}
                            className={`w-12 h-6 rounded-full transition-all ${autoBet.enabled ? 'bg-green-500' : 'bg-gray-600'}`}
                        >
                            <div className={`w-5 h-5 bg-white rounded-full transition-transform ${autoBet.enabled ? 'translate-x-6' : 'translate-x-0.5'} mt-0.5`}></div>
                        </button>
                    </div>
                    
                    <div className="flex flex-col gap-2">
                        <label className="text-xs text-gray-400">Số ván</label>
                        <input
                            type="number"
                            value={autoBet.rounds}
                            onChange={(e) => setAutoBet({ ...autoBet, rounds: Math.max(1, parseInt(e.target.value) || 1) })}
                            className="bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white"
                            min="1"
                            max="100"
                        />
                    </div>
                    
                    <div className="flex flex-col gap-2">
                        <label className="text-xs text-gray-400">Chọn cược</label>
                        <div className="grid grid-cols-2 gap-2">
                            {(['TAI', 'XIU'] as BetOption[]).map(opt => (
                                <button
                                    key={opt}
                                    onClick={() => {
                                        playSound('buttonClick');
                                        setAutoBet({ ...autoBet, option: opt });
                                    }}
                                    className={`py-2 rounded-lg font-bold ${autoBet.option === opt ? 'bg-gradient-to-r from-red-600 to-red-500 text-white' : 'bg-gray-700 text-gray-300'}`}
                                >
                                    {opt}
                                </button>
                            ))}
                        </div>
                    </div>
                    
                    <div className="flex flex-col gap-2">
                        <label className="text-xs text-gray-400">Số tiền mỗi ván</label>
                        <input
                            type="text"
                            value={localAmount ? new Intl.NumberFormat('vi-VN').format(parseInt(localAmount.replace(/\D/g, '') || '0')) : ''}
                            onChange={(e) => {
                                const num = parseInt(e.target.value.replace(/\D/g, '') || '0');
                                setLocalAmount(num.toString());
                                setAutoBet({ ...autoBet, amount: Math.max(1000, Math.min(num, balance)) });
                            }}
                            className="bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white"
                            placeholder="10000"
                        />
                    </div>
                    
                    <div className="flex flex-col gap-2">
                        <label className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                checked={autoBet.stopOnWin}
                                onChange={(e) => setAutoBet({ ...autoBet, stopOnWin: e.target.checked })}
                                className="w-4 h-4"
                            />
                            <span className="text-sm text-gray-300">Dừng khi thắng</span>
                        </label>
                        <label className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                checked={autoBet.stopOnLoss}
                                onChange={(e) => setAutoBet({ ...autoBet, stopOnLoss: e.target.checked })}
                                className="w-4 h-4"
                            />
                            <span className="text-sm text-gray-300">Dừng khi thua</span>
                        </label>
                    </div>
                    
                    {autoBet.enabled && (
                        <div className="bg-yellow-500/20 p-3 rounded-lg border border-yellow-500/30">
                            <div className="text-yellow-400 text-sm font-bold">Ván: {autoBet.currentRound}/{autoBet.rounds}</div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

// 9. Settings Modal
const SettingsModal = ({ isOpen, onClose, username, setUsername, userAvatar, setUserAvatar, playSound }: any) => {
    if (!isOpen) return null;
    
    return (
        <div className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-pop-in">
            <div className="w-full max-w-md bg-gradient-to-b from-zinc-800 to-zinc-900 rounded-2xl border border-yellow-600/30 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
                <div className="flex justify-between items-center p-4 bg-black/40 border-b border-white/5 shrink-0">
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        <Settings className="text-gray-400" />
                        CÀI ĐẶT
                    </h2>
                    <button onClick={() => { playSound('buttonClick'); onClose(); }} className="text-gray-400 hover:text-white">
                        <X size={20} />
                    </button>
                </div>
                
                <div className="p-4 sm:p-6 flex flex-col gap-4 overflow-y-auto">
                    <div className="flex flex-col gap-2">
                        <label className="text-xs text-gray-400">Tên người chơi</label>
                        <input
                            type="text"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            className="bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-white"
                            maxLength={20}
                        />
                    </div>
                    
                    <div className="flex flex-col gap-2">
                        <label className="text-xs text-gray-400">Avatar</label>
                        <div className="flex gap-2 items-center">
                            <img src={userAvatar} alt="Avatar" className="w-16 h-16 rounded-full border-2 border-yellow-500" />
                            <button
                                onClick={() => {
                                    playSound('buttonClick');
                                    setUserAvatar(`https://api.dicebear.com/7.x/avataaars/svg?seed=${Math.random()}`);
                                }}
                                className="px-4 py-2 bg-yellow-600 text-white rounded-lg font-bold text-sm"
                            >
                                Đổi Avatar
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

// 6. Banking Modal
const BankingModal = ({ type, isOpen, onClose, balance, onDeposit, onWithdraw, transactions, playSound }: any) => {
    const [amount, setAmount] = useState('');
    const [activeTab, setActiveTab] = useState<'DEPOSIT' | 'WITHDRAW' | 'HISTORY'>(type);

    useEffect(() => {
        if (isOpen) setActiveTab(type);
    }, [isOpen, type]);

    if (!isOpen) return null;

    const depositOptions = [50000, 100000, 200000, 500000, 1000000, 5000000];
    
    const handleAction = () => {
        const numAmount = parseInt(amount.replace(/\D/g, ''));
        if (!numAmount || numAmount <= 0) return;

        if (activeTab === 'DEPOSIT') {
            onDeposit(numAmount);
        } else if (activeTab === 'WITHDRAW') {
            if (numAmount > balance) {
                alert("Số dư không đủ!");
                return;
            }
            onWithdraw(numAmount);
        }
        setAmount('');
        // onClose(); // Keep open for multiple transactions or switch to history
        setActiveTab('HISTORY');
    };

    return (
        <div className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-pop-in">
            <div className="w-full max-w-md bg-gradient-to-b from-zinc-800 to-zinc-900 rounded-2xl border border-yellow-600/30 shadow-2xl overflow-hidden flex flex-col h-[500px]">
                {/* Header */}
                <div className="flex justify-between items-center p-4 bg-black/40 border-b border-white/5 shrink-0">
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        {activeTab === 'DEPOSIT' && <Plus className="text-green-500" />}
                        {activeTab === 'WITHDRAW' && <ArrowUpRight className="text-orange-500" />}
                        {activeTab === 'HISTORY' && <History className="text-blue-500" />}
                        {activeTab === 'DEPOSIT' ? 'NẠP TIỀN' : activeTab === 'WITHDRAW' ? 'RÚT TIỀN' : 'LỊCH SỬ GIAO DỊCH'}
                    </h2>
                    <button 
                      onClick={() => {
                        playSound('buttonClick');
                        onClose();
                      }} 
                      className="text-gray-400 hover:text-white"
                    >
                      <X size={20} />
                    </button>
                </div>

                {/* Tabs */}
                <div className="flex p-2 gap-2 bg-black/20 shrink-0">
                    <button 
                        onClick={() => {
                          playSound('buttonClick');
                          setActiveTab('DEPOSIT');
                        }}
                        className={`flex-1 py-2 rounded-lg font-bold text-xs sm:text-sm transition-all ${activeTab === 'DEPOSIT' ? 'bg-green-600 text-white shadow-lg' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
                    >
                        NẠP TIỀN
                    </button>
                    <button 
                        onClick={() => {
                          playSound('buttonClick');
                          setActiveTab('WITHDRAW');
                        }}
                        className={`flex-1 py-2 rounded-lg font-bold text-xs sm:text-sm transition-all ${activeTab === 'WITHDRAW' ? 'bg-orange-600 text-white shadow-lg' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
                    >
                        RÚT TIỀN
                    </button>
                    <button 
                        onClick={() => {
                          playSound('buttonClick');
                          setActiveTab('HISTORY');
                        }}
                        className={`flex-1 py-2 rounded-lg font-bold text-xs sm:text-sm transition-all ${activeTab === 'HISTORY' ? 'bg-blue-600 text-white shadow-lg' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
                    >
                        LỊCH SỬ
                    </button>
                </div>

                {/* Content */}
                <div className="p-4 sm:p-6 flex flex-col gap-4 flex-1 overflow-y-auto custom-scrollbar">
                    <div className="flex justify-between items-center text-sm text-gray-400 shrink-0">
                        <span>Số dư hiện tại:</span>
                        <span className="text-yellow-400 font-mono font-bold">{new Intl.NumberFormat('vi-VN').format(balance)} đ</span>
                    </div>

                    {activeTab === 'HISTORY' ? (
                        <div className="flex flex-col gap-2 h-full">
                            {transactions.length === 0 ? (
                                <div className="flex-1 flex flex-col items-center justify-center text-gray-500 opacity-50">
                                    <History size={48} className="mb-2" />
                                    <span className="text-sm">Chưa có giao dịch nào</span>
                                </div>
                            ) : (
                                transactions.map((tx: any) => (
                                    <div key={tx.id} className="bg-black/30 p-3 rounded-lg border border-white/5 flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${tx.type === 'DEPOSIT' ? 'bg-green-500/20 text-green-500' : 'bg-orange-500/20 text-orange-500'}`}>
                                                {tx.type === 'DEPOSIT' ? <Plus size={16} /> : <ArrowUpRight size={16} />}
                                            </div>
                                            <div className="flex flex-col">
                                                <span className="text-white font-bold text-sm">{tx.type === 'DEPOSIT' ? 'Nạp tiền' : 'Rút tiền'}</span>
                                                <span className="text-[10px] text-gray-500 flex items-center gap-1">
                                                    <Clock size={10} /> {tx.time}
                                                </span>
                                            </div>
                                        </div>
                                        <span className={`font-mono font-bold ${tx.type === 'DEPOSIT' ? 'text-green-400' : 'text-orange-400'}`}>
                                            {tx.type === 'DEPOSIT' ? '+' : '-'}{new Intl.NumberFormat('vi-VN').format(tx.amount)}
                                        </span>
                                    </div>
                                ))
                            )}
                        </div>
                    ) : (
                        <>
                            {activeTab === 'DEPOSIT' ? (
                                <div className="grid grid-cols-3 gap-2 shrink-0">
                                    {depositOptions.map(opt => (
                                        <button 
                                            key={opt}
                                            onClick={() => {
                                              playSound('buttonClick', { volume: 0.25 });
                                              setAmount(opt.toString());
                                            }}
                                            className="bg-gray-700 hover:bg-green-700/50 border border-white/5 rounded-lg py-3 text-xs sm:text-sm font-bold text-white transition-all active:scale-95"
                                        >
                                            {new Intl.NumberFormat('vi-VN').format(opt)}
                                        </button>
                                    ))}
                                </div>
                            ) : (
                                <div className="flex flex-col gap-3 shrink-0">
                                    <div className="flex items-center gap-2 bg-gray-800 p-3 rounded-lg border border-white/10">
                                        <Banknote className="text-gray-400" size={20} />
                                        <div className="flex-1">
                                            <div className="text-[10px] text-gray-500 uppercase">Ngân hàng thụ hưởng</div>
                                            <div className="text-white font-bold text-sm">VIETCOMBANK</div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            <div className="flex flex-col gap-1 mt-2 shrink-0">
                                <label className="text-xs text-gray-400 ml-1">Nhập số tiền</label>
                                <div className="relative">
                                    <input 
                                        type="text" 
                                        value={amount ? new Intl.NumberFormat('vi-VN').format(parseInt(amount.replace(/\D/g, '') || '0')) : ''}
                                        onChange={e => setAmount(e.target.value.replace(/\D/g, ''))}
                                        placeholder="0"
                                        className="w-full bg-black/50 border border-yellow-600/50 rounded-xl px-4 py-3 text-white font-bold font-mono text-xl focus:outline-none focus:border-yellow-500 text-right pr-12"
                                    />
                                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 font-bold">VNĐ</span>
                                </div>
                            </div>

                            <button 
                                onClick={() => {
                                  playSound('buttonClick');
                                  handleAction();
                                }}
                                className={`w-full py-4 rounded-xl font-bold text-lg shadow-lg mt-auto transition-all active:scale-95 active:brightness-110 flex items-center justify-center gap-2
                                    ${activeTab === 'DEPOSIT' ? 'bg-gradient-to-r from-green-600 to-green-500 text-white' : 'bg-gradient-to-r from-orange-600 to-orange-500 text-white'}
                                `}
                            >
                                {activeTab === 'DEPOSIT' ? <Plus size={24} /> : <ArrowUpRight size={24} />}
                                {activeTab === 'DEPOSIT' ? 'XÁC NHẬN NẠP' : 'XÁC NHẬN RÚT'}
                            </button>

                            <p className="text-[10px] text-center text-gray-500 mt-2">
                                *Đây là phiên bản mô phỏng. Giao dịch được xử lý ngay lập tức.
                            </p>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

// Dice Position Interface
interface DicePosition {
  top: number; // percentage
  left: number; // percentage
  rotation: number; // degrees
}

// Generate random positions for dice without overlapping
// Generate random positions for dice without overlapping
// Divide container into 3 clearly separated rectangular zones
const generateRandomDicePositions = (): DicePosition[] => {
  // Container: 192px x 160px (w-48 h-40)
  // Dice: 64px x 64px (16 * 4)
  // Since we use translate(-50%, -50%), top/left represents the CENTER of the dice
  
  // Dice size in percentage
  const diceSizePercentX = 33.33; // 64/192 = 33.33%
  const diceSizePercentY = 40;     // 64/160 = 40%
  
  // Use fixed positions with guaranteed safe distances
  // Dice size: 33.33% width, 40% height
  // Two dice don't overlap if: |dx| >= 33.33% OR |dy| >= 40%
  // With 15% padding: |dx| >= 48.33% OR |dy| >= 55%
  
  // Position 1: Top-left
  const pos1 = { top: 20, left: 20 };
  
  // Position 2: Top-right (dx = 60% from pos1, sufficient)
  const pos2 = { top: 20, left: 80 };
  
  // Position 3: Bottom-center (dy = 60% from pos1 and pos2, sufficient)
  const pos3 = { top: 80, left: 50 };
  
  const basePositions = [pos1, pos2, pos3];
  const positions: DicePosition[] = [];
  
  // Add very small random variation (±2%) to make it look natural
  for (let i = 0; i < 3; i++) {
    const base = basePositions[i];
    
    // Very small offset to add some variation
    const offsetTop = (Math.random() - 0.5) * 4; // ±2%
    const offsetLeft = (Math.random() - 0.5) * 4; // ±2%
    
    // Ensure we stay within container bounds
    const marginX = diceSizePercentX / 2 + 5;
    const marginY = diceSizePercentY / 2 + 5;
    
    positions.push({
      top: Math.max(marginY, Math.min(100 - marginY, base.top + offsetTop)),
      left: Math.max(marginX, Math.min(100 - marginX, base.left + offsetLeft)),
      rotation: Math.random() * 360 - 180
    });
  }
  
  return positions;
};

const App: React.FC = () => {
  // Loading State
  const [isLoading, setIsLoading] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState(0);
  
  // Game State
  const [hasStarted, setHasStarted] = useState(false);
  const [gameState, setGameState] = useState<GameState>(GameState.SHAKING);
  const [timeLeft, setTimeLeft] = useState(0);
  const [dice, setDice] = useState<number[]>([1, 1, 1]);
  const [isBowlOpen, setIsBowlOpen] = useState(false);
  const [dicePositions, setDicePositions] = useState<DicePosition[]>(() => generateRandomDicePositions());
  const [isDraggingBowl, setIsDraggingBowl] = useState(false);
  
  // User State
  const [balance, setBalance] = useState(100000000); 
  const [selectedChip, setSelectedChip] = useState<number>(CHIP_VALUES[0]);
  const [bets, setBets] = useState<{ TAI: number; XIU: number }>({ TAI: 0, XIU: 0 });
  const [lastWin, setLastWin] = useState<number>(0);
  const [showBigWin, setShowBigWin] = useState(false);
  const [isConfirmed, setIsConfirmed] = useState(false);
  
  // Banking State
  const [showBanking, setShowBanking] = useState(false);
  const [bankingType, setBankingType] = useState<'DEPOSIT' | 'WITHDRAW' | 'HISTORY'>('DEPOSIT');
  const [transactions, setTransactions] = useState<Array<{id: number, type: 'DEPOSIT' | 'WITHDRAW', amount: number, time: string}>>([]);

  // Animation State
  const [flyingChips, setFlyingChips] = useState<FlyingChipData[]>([]);

  // Simulated Market State
  const [crowdBets, setCrowdBets] = useState<{ TAI: number; XIU: number; usersTai: number; usersXiu: number }>({ 
    TAI: 0, XIU: 0, usersTai: 0, usersXiu: 0 
  });
  
  // System State
  const [history, setHistory] = useState<HistoryRecord[]>([]);
  const [sessionCount, setSessionCount] = useState<number>(582910);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [soundVolume, setSoundVolume] = useState(1.0); // Volume từ 0 đến 1
  const [musicEnabled, setMusicEnabled] = useState(false);
  const [musicVolume, setMusicVolume] = useState(0.5); // Volume nhạc nền từ 0 đến 1 
  const [showChat, setShowChat] = useState(false);
  
  // New Features State
  const [showSettings, setShowSettings] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [showBetHistory, setShowBetHistory] = useState(false);
  const [showAutoBet, setShowAutoBet] = useState(false);
  const [showHeaderMenu, setShowHeaderMenu] = useState(false);
  const [betHistory, setBetHistory] = useState<BetHistory[]>([]);
  const [autoBet, setAutoBet] = useState<AutoBetConfig>({
    enabled: false,
    rounds: 10,
    option: 'TAI',
    amount: 10000,
    stopOnWin: false,
    stopOnLoss: false,
    currentRound: 0
  });
  const [userStats, setUserStats] = useState<UserStats>({
    totalBets: 0,
    totalWins: 0,
    totalLosses: 0,
    winRate: 0,
    totalWagered: 0,
    totalWon: 0,
    totalLost: 0,
    biggestWin: 0,
    biggestLoss: 0,
    currentStreak: 0,
    longestWinStreak: 0,
    longestLossStreak: 0
  });
  const [username, setUsername] = useState('User' + Math.floor(Math.random() * 10000));
  const [userAvatar, setUserAvatar] = useState(`https://api.dicebear.com/7.x/avataaars/svg?seed=${Math.random()}`);

  // Audio Refs - YouTube player cho background music
  const bgmRef = useRef<YT.Player | null>(null);
  const youtubePlayerRef = useRef<HTMLDivElement | null>(null);
  const [youtubePlayerReady, setYoutubePlayerReady] = useState(false);
  // AudioContext ref để đảm bảo unlock và dùng chung
  const audioContextRef = useRef<AudioContext | null>(null);

  // Loading Resources Effect
  useEffect(() => {
    let progress = 0;
    const resources = {
      fonts: false,
      youtubeAPI: false,
      tailwind: false,
      dom: false
    };

    const updateProgress = () => {
      const total = Object.keys(resources).length;
      const loaded = Object.values(resources).filter(Boolean).length;
      progress = Math.min((loaded / total) * 100, 100);
      setLoadingProgress(progress);
      
      if (loaded === total && progress >= 100) {
        setTimeout(() => {
          setIsLoading(false);
        }, 500); // Đợi thêm 0.5s để animation mượt
      }
    };

    // Kiểm tra DOM
    resources.dom = true;
    updateProgress();

    // Kiểm tra Tailwind CSS
    if (document.querySelector('style') || window.getComputedStyle(document.body).fontFamily) {
      resources.tailwind = true;
      updateProgress();
    } else {
      setTimeout(() => {
        resources.tailwind = true;
        updateProgress();
      }, 100);
    }

    // Kiểm tra Fonts
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        resources.fonts = true;
        updateProgress();
      }).catch(() => {
        // Fallback nếu fonts.ready không hoạt động
        setTimeout(() => {
          resources.fonts = true;
          updateProgress();
        }, 1000);
      });
    } else {
      // Fallback cho trình duyệt không hỗ trợ Font Loading API
      setTimeout(() => {
        resources.fonts = true;
        updateProgress();
      }, 1500);
    }

    // Kiểm tra YouTube API
    const checkYouTubeAPI = () => {
      if (window.YT && window.YT.Player) {
        resources.youtubeAPI = true;
        updateProgress();
      } else if (window.ytAPIReady) {
        resources.youtubeAPI = true;
        updateProgress();
      } else {
        // Đợi tối đa 5 giây cho YouTube API
        const checkInterval = setInterval(() => {
          if (window.YT && window.YT.Player) {
            clearInterval(checkInterval);
            resources.youtubeAPI = true;
            updateProgress();
          }
        }, 200);
        
        setTimeout(() => {
          clearInterval(checkInterval);
          // Vẫn tiếp tục dù YouTube API chưa load (optional)
          if (!resources.youtubeAPI) {
            resources.youtubeAPI = true;
            updateProgress();
          }
        }, 5000);
      }
    };

    // Đợi một chút trước khi kiểm tra YouTube API
    setTimeout(checkYouTubeAPI, 500);
  }, []);

  // Initialize YouTube Background Music
  useEffect(() => {
    let initialized = false;
    let checkInterval: NodeJS.Timeout | null = null;
    let timeoutId: NodeJS.Timeout | null = null;

    function initializeYouTubePlayer() {
      // Kiểm tra lại điều kiện
      if (initialized || bgmRef.current) {
        console.log('Player already initialized');
        return;
      }
      
      if (!youtubePlayerRef.current) {
        console.warn('YouTube player div not found');
        return;
      }
      
      // Đảm bảo YouTube API đã sẵn sàng
      if (!window.YT || !window.YT.Player) {
        console.warn('YouTube API not ready yet');
        return false;
      }

      try {
        console.log('Initializing YouTube player with video:', BGM_CONFIG.videoId);
        // Sử dụng ID thay vì ref để đảm bảo YouTube API nhận diện được
        const elementId = youtubePlayerRef.current.id || 'youtube-bgm-player';
        bgmRef.current = new window.YT.Player(elementId, {
          videoId: BGM_CONFIG.videoId,
          playerVars: {
            autoplay: 0,
            loop: 1,
            playlist: BGM_CONFIG.videoId, // Cần playlist để loop hoạt động
            controls: 0,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            modestbranding: 1,
            playsinline: 1,
            rel: 0,
            showinfo: 0,
            enablejsapi: 1
          },
          events: {
            onReady: (event: any) => {
              console.log('✅ YouTube player ready!');
              initialized = true;
              setYoutubePlayerReady(true);
              event.target.setVolume(Math.round(musicVolume * 100));
              event.target.mute(); // Bắt đầu muted để tránh autoplay issues
              // Nếu music đã được bật, phát ngay
              if (musicEnabled) {
                event.target.unMute();
                event.target.playVideo().catch((e: any) => {
                  console.warn('Auto-play blocked, user interaction required:', e);
                });
              }
            },
            onStateChange: (event: any) => {
              // Tự động replay khi video kết thúc
              if (event.data === window.YT.PlayerState.ENDED) {
                event.target.playVideo();
              }
            },
            onError: (event: any) => {
              console.error('YouTube player error:', event.data);
            }
          }
        });
        return true;
      } catch (error) {
        console.error('Failed to initialize YouTube player:', error);
        return false;
      }
    }

    // Hàm kiểm tra và khởi tạo
    function tryInitialize() {
      if (initialized || bgmRef.current) return;
      
      // Kiểm tra cả API và DOM element
      if (window.YT && window.YT.Player && youtubePlayerRef.current) {
        const success = initializeYouTubePlayer();
        if (success) {
          if (checkInterval) clearInterval(checkInterval);
          if (timeoutId) clearTimeout(timeoutId);
        }
      }
    }

    // Đăng ký callback khi API sẵn sàng
    window.ytAPIReadyCallback = () => {
      console.log('YouTube API ready callback called');
      setTimeout(tryInitialize, 200);
    };
    
    // Thử khởi tạo ngay nếu API đã sẵn sàng
    // Đợi một chút để đảm bảo DOM đã render
    setTimeout(() => {
      if (window.ytAPIReady && window.YT && window.YT.Player) {
        tryInitialize();
      } else if (window.YT && window.YT.Player) {
        tryInitialize();
      }
    }, 500);
    
    // Fallback: kiểm tra định kỳ mỗi 500ms
    checkInterval = setInterval(() => {
      tryInitialize();
    }, 500);
    
    // Timeout sau 15 giây
    timeoutId = setTimeout(() => {
      if (checkInterval) clearInterval(checkInterval);
      if (!initialized) {
        console.warn('YouTube player initialization timeout');
        // Thử một lần cuối
        tryInitialize();
      }
    }, 15000);

    return () => {
      if (checkInterval) clearInterval(checkInterval);
      if (timeoutId) clearTimeout(timeoutId);
      if (bgmRef.current) {
        try {
          bgmRef.current.destroy();
        } catch (e) {
          console.warn('Error destroying YouTube player:', e);
        }
        bgmRef.current = null;
      }
      initialized = false;
      setYoutubePlayerReady(false);
    };
  }, []);

  // Handle Music Toggle với fade in/out
  useEffect(() => {
    if (!bgmRef.current || !youtubePlayerReady) {
      if (!youtubePlayerReady && musicEnabled) {
        console.log('YouTube player not ready yet, will play when ready...');
      }
      return;
    }
    
    if (musicEnabled) {
      try {
        console.log('Enabling music...');
        bgmRef.current.unMute();
        
        // Đảm bảo volume được set đúng
        const targetVolume = Math.round(musicVolume * 100);
        bgmRef.current.setVolume(targetVolume);
        
        // Phát video
        bgmRef.current.playVideo().catch((e: any) => {
          console.warn("BGM Play failed (may need user interaction):", e);
          // Thử lại sau một chút nếu bị block
          setTimeout(() => {
            if (bgmRef.current && musicEnabled) {
              bgmRef.current.playVideo().catch((err: any) => {
                console.warn("Retry play failed:", err);
              });
            }
          }, 500);
        });
        
        // Fade in volume (nếu cần)
        let currentVolume = 0;
        const fadeIn = setInterval(() => {
          if (bgmRef.current && currentVolume < targetVolume) {
            currentVolume = Math.min(currentVolume + 5, targetVolume);
            bgmRef.current.setVolume(currentVolume);
          } else {
            clearInterval(fadeIn);
          }
        }, 100);
        
        return () => clearInterval(fadeIn);
      } catch (error) {
        console.warn("Error playing YouTube music:", error);
      }
    } else {
      console.log('Disabling music...');
      // Fade out volume
      let currentVolume = bgmRef.current.getVolume();
      const fadeOut = setInterval(() => {
        if (bgmRef.current && currentVolume > 0) {
          currentVolume = Math.max(currentVolume - 5, 0);
          bgmRef.current.setVolume(currentVolume);
        } else {
          try {
            bgmRef.current.mute();
            bgmRef.current.pauseVideo();
          } catch (e) {
            console.warn("Error pausing YouTube music:", e);
          }
          clearInterval(fadeOut);
        }
      }, 100);
      
      return () => clearInterval(fadeOut);
    }
  }, [musicEnabled, musicVolume, youtubePlayerReady]);
  
  // Tự động phát nhạc khi player sẵn sàng và musicEnabled đã được bật
  useEffect(() => {
    if (musicEnabled && youtubePlayerReady && bgmRef.current && hasStarted) {
      // Đợi một chút để đảm bảo mọi thứ đã sẵn sàng
      const timer = setTimeout(() => {
        if (bgmRef.current && musicEnabled) {
          try {
            bgmRef.current.unMute();
            bgmRef.current.setVolume(Math.round(musicVolume * 100));
            bgmRef.current.playVideo().catch((e: any) => {
              console.warn("Auto-play music when ready failed:", e);
            });
          } catch (error) {
            console.warn("Error auto-playing music:", error);
          }
        }
      }, 500);
      
      return () => clearTimeout(timer);
    }
  }, [youtubePlayerReady, musicEnabled, hasStarted, musicVolume]);

  // Update music volume when musicVolume changes
  useEffect(() => {
    if (bgmRef.current && musicEnabled) {
      try {
        const volumePercent = Math.round(musicVolume * 100);
        bgmRef.current.setVolume(volumePercent);
      } catch (error) {
        console.warn("Error setting YouTube volume:", error);
      }
    }
  }, [musicVolume, musicEnabled]);

  const playSound = useCallback((key: string, options?: { volume?: number, playbackRate?: number }) => {
    if (!soundEnabled) return;
    
    const config = SOUND_CONFIG[key as keyof typeof SOUND_CONFIG];
    if (!config) {
      console.warn(`Sound config not found for key: ${key}`);
      return;
    }
    
    try {
      // Đảm bảo audioContext được khởi tạo
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      
      // Đảm bảo audio context được resume (unlock)
      if (audioContextRef.current.state === 'suspended') {
        audioContextRef.current.resume().catch(e => console.warn('Failed to resume audio context:', e));
      }
      
      // Tính toán volume với options override và soundVolume multiplier
      const baseVolume = options?.volume ?? config.volume;
      const volume = Math.min(Math.max(baseVolume * soundVolume, 0), 1);
      
      // Tính toán frequency với playbackRate
      let frequency = config.frequency;
      if (options?.playbackRate || config.playbackRate) {
        const rate = options?.playbackRate ?? config.playbackRate ?? 1.0;
        frequency = frequency * rate;
      }
      
      // Randomize cho bet và win để tạo sự đa dạng
      if (key === 'bet' || key === 'win') {
        frequency = frequency * (0.9 + Math.random() * 0.2);
      }
      
      // Tạo âm thanh bằng Web Audio API với audioContext đã được unlock
      createSound(config.type, frequency, config.duration, volume, audioContextRef.current);
    } catch (error) {
      console.error(`Error creating sound for ${key}:`, error);
    }
  }, [soundEnabled, soundVolume]);

  // Background Particles
  const particles = useMemo(() => Array.from({ length: 15 }).map((_, i) => ({
    id: i,
    left: `${Math.random() * 100}%`,
    animationDuration: `${10 + Math.random() * 20}s`,
    animationDelay: `${Math.random() * 5}s`,
    size: `${2 + Math.random() * 4}px`
  })), []);

  // --- Logic Helpers ---

  const getRandomDice = () => [
    Math.floor(Math.random() * 6) + 1,
    Math.floor(Math.random() * 6) + 1,
    Math.floor(Math.random() * 6) + 1
  ];

  const calculateResult = (currentDice: number[]): { total: number, result: BetOption } => {
    const total = currentDice.reduce((a, b) => a + b, 0);
    return {
      total,
      result: total > 10 ? 'TAI' : 'XIU'
    };
  };

  const handlePlaceBet = (option: BetOption) => {
    if (gameState !== GameState.WAITING) return;
    if (balance < selectedChip) return;

    playSound('bet');
    setBalance(prev => prev - selectedChip);
    setBets(prev => ({ ...prev, [option]: prev[option] + selectedChip }));
    setIsConfirmed(false); 

    // Trigger Chip Animation
    const newChip: FlyingChipData = {
        id: Date.now() + Math.random(),
        start: { x: 0, y: 0 },
        target: option,
        value: selectedChip
    };
    setFlyingChips(prev => [...prev, newChip]);
  };

  const removeFlyingChip = (id: number) => {
      setFlyingChips(prev => prev.filter(c => c.id !== id));
      // Phát âm thanh khi chip hạ cánh
      playSound('chipLand');
  };

  const handleConfirm = () => {
    if (bets.TAI === 0 && bets.XIU === 0) return;
    playSound('confirm');
    setIsConfirmed(true);
  };

  // --- Quick Bet Helpers ---
  const handleQuickBet = (action: '2x' | 'max' | 'clear') => {
    if (gameState !== GameState.WAITING) return;
    playSound('buttonClick');
    
    if (action === 'clear') {
      if (bets.TAI > 0 || bets.XIU > 0) {
        playSound('reset');
        setBalance(prev => prev + bets.TAI + bets.XIU);
        setBets({ TAI: 0, XIU: 0 });
        setIsConfirmed(false);
      }
    } else if (action === '2x') {
      // Double current bets
      const newTaiBet = bets.TAI * 2;
      const newXiuBet = bets.XIU * 2;
      const totalNeeded = (newTaiBet - bets.TAI) + (newXiuBet - bets.XIU);
      if (balance >= totalNeeded && (bets.TAI > 0 || bets.XIU > 0)) {
        setBalance(prev => prev - totalNeeded);
        setBets({ TAI: newTaiBet, XIU: newXiuBet });
        setIsConfirmed(false);
      }
    } else if (action === 'max') {
      // Max bet on the option with current bet, or TAI if none
      const targetOption = bets.TAI > 0 ? 'TAI' : bets.XIU > 0 ? 'XIU' : 'TAI';
      const maxBet = Math.min(balance, 5000000); // Max 5M per bet
      const currentBet = bets[targetOption];
      const additionalNeeded = maxBet - currentBet;
      if (additionalNeeded > 0 && balance >= additionalNeeded) {
        setBalance(prev => prev - additionalNeeded);
        setBets(prev => ({ ...prev, [targetOption]: maxBet }));
        setIsConfirmed(false);
      }
    }
  };

  // --- Auto Bet Handler ---
  useEffect(() => {
    if (!autoBet.enabled || gameState !== GameState.WAITING) return;
    if (autoBet.currentRound >= autoBet.rounds) {
      setAutoBet(prev => ({ ...prev, enabled: false, currentRound: 0 }));
      return;
    }

    // Check stop conditions
    const lastBet = betHistory[betHistory.length - 1];
    if (lastBet) {
      if (autoBet.stopOnWin && lastBet.won) {
        setAutoBet(prev => ({ ...prev, enabled: false, currentRound: 0 }));
        return;
      }
      if (autoBet.stopOnLoss && !lastBet.won && lastBet.amount > 0) {
        setAutoBet(prev => ({ ...prev, enabled: false, currentRound: 0 }));
        return;
      }
    }

    // Place auto bet
    if (balance >= autoBet.amount && !isConfirmed) {
      const currentBetAmount = bets[autoBet.option as 'TAI' | 'XIU'];
      if (currentBetAmount === 0) {
        setBalance(prev => prev - autoBet.amount);
        setBets(prev => ({ ...prev, [autoBet.option]: autoBet.amount }));
        setIsConfirmed(true);
        setAutoBet(prev => ({ ...prev, currentRound: prev.currentRound + 1 }));
      }
    }
  }, [autoBet, gameState, balance, bets, isConfirmed, betHistory]);

  // --- Update User Stats ---
  const updateUserStats = useCallback((bet: BetHistory) => {
    setUserStats(prev => {
      const newStats = { ...prev };
      newStats.totalBets += 1;
      newStats.totalWagered += bet.amount;
      
      if (bet.won) {
        newStats.totalWins += 1;
        newStats.totalWon += bet.winAmount;
        newStats.biggestWin = Math.max(newStats.biggestWin, bet.winAmount);
        newStats.currentStreak = newStats.currentStreak >= 0 ? newStats.currentStreak + 1 : 1;
        newStats.longestWinStreak = Math.max(newStats.longestWinStreak, newStats.currentStreak);
      } else {
        newStats.totalLosses += 1;
        newStats.totalLost += bet.amount;
        newStats.biggestLoss = Math.max(newStats.biggestLoss, bet.amount);
        newStats.currentStreak = newStats.currentStreak <= 0 ? newStats.currentStreak - 1 : -1;
        newStats.longestLossStreak = Math.max(newStats.longestLossStreak, Math.abs(newStats.currentStreak));
      }
      
      newStats.winRate = newStats.totalBets > 0 ? (newStats.totalWins / newStats.totalBets) * 100 : 0;
      return newStats;
    });
  }, []);

  // --- Get VIP Level ---
  const getCurrentVIPLevel = useCallback((): VIPLevel => {
    const totalWagered = userStats.totalWagered;
    for (let i = VIP_LEVELS.length - 1; i >= 0; i--) {
      if (totalWagered >= VIP_LEVELS[i].minBet) {
        return VIP_LEVELS[i];
      }
    }
    return VIP_LEVELS[0];
  }, [userStats]);

  // --- Banking Helpers ---
  const handleDeposit = (amount: number) => {
    playSound('cash');
    setBalance(prev => prev + amount);
    setTransactions(prev => [{
        id: Date.now(),
        type: 'DEPOSIT',
        amount: amount,
        time: new Date().toLocaleTimeString('vi-VN', {hour: '2-digit', minute:'2-digit'})
    }, ...prev]);
  };

  const handleWithdraw = (amount: number) => {
    playSound('cash');
    setBalance(prev => prev - amount);
    setTransactions(prev => [{
        id: Date.now(),
        type: 'WITHDRAW',
        amount: amount,
        time: new Date().toLocaleTimeString('vi-VN', {hour: '2-digit', minute:'2-digit'})
    }, ...prev]);
  };

  const openBanking = (type: 'DEPOSIT' | 'WITHDRAW') => {
      playSound('buttonClick');
      setBankingType(type);
      setShowBanking(true);
  };

  // --- Game Loop ---

  const startNewRound = useCallback(() => {
    setBets({ TAI: 0, XIU: 0 });
    setIsConfirmed(false);
    setLastWin(0);
    setShowBigWin(false);
    setSessionCount(prev => prev + 1);
    
    // Generate new random positions for dice
    setDicePositions(generateRandomDicePositions());
    
    setGameState(GameState.SHAKING);
    setIsBowlOpen(false);
    setTimeLeft(0);
    playSound('shake');

    setTimeout(() => {
        const newDice = getRandomDice();
        setDice(newDice);
        setGameState(GameState.WAITING);
        setTimeLeft(TIMER_DURATION);

        setCrowdBets({ 
            TAI: Math.floor(Math.random() * 5000000), 
            XIU: Math.floor(Math.random() * 5000000), 
            usersTai: Math.floor(Math.random() * 50), 
            usersXiu: Math.floor(Math.random() * 50) 
        });
    }, SHAKE_DURATION);

  }, [playSound]);

  // Timer Effect
  useEffect(() => {
    if (!hasStarted) return;
    let interval: ReturnType<typeof setInterval>;
    if (gameState === GameState.WAITING) {
      interval = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            setGameState(GameState.RESULT);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [gameState, hasStarted]);

  // Auto Open Logic
  useEffect(() => {
      if (!hasStarted) return;
      if (gameState === GameState.RESULT) {
          const timeout = setTimeout(() => {
              if (gameState === GameState.RESULT) revealResult();
          }, AUTO_OPEN_DELAY);
          return () => clearTimeout(timeout);
      }
  }, [gameState, hasStarted]);

  // Reveal Result
  const revealResult = () => {
    if (gameState === GameState.REVEALED) return;

    playSound('open');
    setIsBowlOpen(true);
    setGameState(GameState.REVEALED);
    
    const { total, result } = calculateResult(dice);
    
    const diceString = dice.join(', ');
    const resultString = result === 'TAI' ? 'Tài' : 'Xỉu';

    let winnings = 0;
    if (bets[result] > 0) {
      winnings = bets[result] * 2;
    }
    
    // Save bet history for each bet placed
    if (bets.TAI > 0 || bets.XIU > 0) {
      const time = new Date().toLocaleTimeString('vi-VN', {hour: '2-digit', minute:'2-digit', second: '2-digit'});
      
      if (bets.TAI > 0) {
        const betRecord: BetHistory = {
          id: Date.now() + Math.random(),
          sessionId: sessionCount,
          option: 'TAI',
          amount: bets.TAI,
          result,
          won: result === 'TAI',
          winAmount: result === 'TAI' ? bets.TAI * 2 : 0,
          time,
          dice
        };
        setBetHistory(prev => [betRecord, ...prev].slice(0, 200));
        updateUserStats(betRecord);
      }
      
      if (bets.XIU > 0) {
        const betRecord: BetHistory = {
          id: Date.now() + Math.random() + 1,
          sessionId: sessionCount,
          option: 'XIU',
          amount: bets.XIU,
          result,
          won: result === 'XIU',
          winAmount: result === 'XIU' ? bets.XIU * 2 : 0,
          time,
          dice
        };
        setBetHistory(prev => [betRecord, ...prev].slice(0, 200));
        updateUserStats(betRecord);
      }
    }
    
    // Phát âm thanh thắng/thua
    if (winnings > 0) {
      setLastWin(winnings);
      setBalance(prev => prev + winnings);
      
      // If win is large (> 5x lowest chip), hiển thị hiệu ứng coin rain
      if (winnings >= selectedChip * 5) {
          setTimeout(() => {
              setShowBigWin(true);
              playSound('win', { volume: 0.9, playbackRate: 1.1 }); // Âm thanh lớn hơn cho thắng lớn
              // Tự động tắt hiệu ứng sau 4 giây
              setTimeout(() => setShowBigWin(false), 4000);
          }, 600);
      } else {
          setTimeout(() => playSound('win', { volume: 0.6 }), 600); 
      }
    } else if ((bets.TAI > 0 || bets.XIU > 0) && bets[result] === 0) {
      // Thua cược - phát âm thanh nhẹ nhàng
      setTimeout(() => {
        playSound('lose', { volume: 0.25 });
      }, 800);
    }

    const newRecord: HistoryRecord = {
      id: sessionCount,
      result,
      total,
      dice
    };
    setHistory(prev => [newRecord, ...prev].slice(0, 100));

    setTimeout(() => {
      startNewRound();
    }, 6000); // Increased delay to enjoy the win
  };

  // Crowd Simulation
  useEffect(() => {
    if (!hasStarted) return;
    if (gameState === GameState.WAITING) {
      const interval = setInterval(() => {
         setCrowdBets(prev => ({
            TAI: prev.TAI + Math.floor(Math.random() * 2000000),
            XIU: prev.XIU + Math.floor(Math.random() * 2000000),
            usersTai: prev.usersTai + (Math.random() > 0.5 ? 1 : 0),
            usersXiu: prev.usersXiu + (Math.random() > 0.5 ? 1 : 0)
         }));
      }, 500);
      return () => clearInterval(interval);
    }
  }, [gameState, hasStarted]);

  const handleEnterGame = () => {
      setHasStarted(true);
      
      // Tự động bật nhạc nền khi vào bàn
      if (!musicEnabled && youtubePlayerReady && bgmRef.current) {
        setMusicEnabled(true);
        // Phát nhạc ngay sau user interaction
        setTimeout(() => {
          if (bgmRef.current && youtubePlayerReady) {
            try {
              bgmRef.current.unMute();
              bgmRef.current.setVolume(Math.round(musicVolume * 100));
              bgmRef.current.playVideo().catch((e: any) => {
                console.warn("Auto-play music failed:", e);
              });
            } catch (error) {
              console.warn("Error starting background music:", error);
            }
          }
        }, 300);
      } else if (!musicEnabled) {
        // Nếu player chưa sẵn sàng, vẫn set state và sẽ phát khi ready
        setMusicEnabled(true);
      }
      
      // Unlock audio context bằng cách khởi tạo và resume
      if (soundEnabled) {
        try {
          // Khởi tạo audioContext nếu chưa có
          if (!audioContextRef.current) {
            audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
          }
          
          // Đảm bảo audio context được resume (unlock)
          if (audioContextRef.current.state === 'suspended') {
            audioContextRef.current.resume().then(() => {
              // Phát một âm thanh nhỏ để đảm bảo unlock hoàn toàn
              createSound('pop', 440, 0.05, 0.01, audioContextRef.current!);
              
              // Đợi một chút để đảm bảo audio context sẵn sàng trước khi phát âm thanh lắc
              setTimeout(() => {
                startNewRound();
              }, 50);
            }).catch((e) => {
              console.warn('Failed to unlock audio context:', e);
              // Vẫn tiếp tục dù có lỗi
              startNewRound();
            });
          } else {
            // Audio context đã sẵn sàng, phát âm thanh unlock nhỏ và bắt đầu ngay
            createSound('pop', 440, 0.05, 0.01, audioContextRef.current);
            // Đợi một chút để đảm bảo audio context sẵn sàng
            setTimeout(() => {
              startNewRound();
            }, 50);
          }
        } catch (e) {
          console.warn('Failed to initialize audio context:', e);
          // Vẫn tiếp tục dù có lỗi
          startNewRound();
        }
      } else {
        // Nếu sound bị tắt, bắt đầu ngay
        startNewRound();
      }
      
      if (bgmRef.current && BGM_CONFIG.videoId) {
          try {
            if (musicEnabled) {
              bgmRef.current.unMute();
              bgmRef.current.playVideo().catch(() => {});
            } else {
              bgmRef.current.pauseVideo();
            }
          } catch (e) {
            console.warn("Error controlling YouTube player:", e);
          }
      }
  };

  const formatMoney = (amount: number) => new Intl.NumberFormat('vi-VN').format(amount);
  const formatShortMoney = (amount: number) => {
    if (amount >= 1000000) return (amount / 1000000).toFixed(1) + 'M';
    if (amount >= 1000) return (amount / 1000).toFixed(0) + 'K';
    return amount.toString();
  };

  // Identify Streaks (Current run of same result)
  const getStreak = (side: BetOption) => {
      let count = 0;
      for (let i = 0; i < history.length; i++) {
          if (history[i].result === side) count++;
          else break;
      }
      return count;
  };

  // --- LOADING SCREEN ---
  if (isLoading) {
      return (
          <div className="fixed inset-0 bg-gradient-to-b from-[#1a0505] to-[#000000] flex flex-col items-center justify-center z-[200] text-white overflow-hidden">
               {/* Animated Background */}
               <div className="absolute inset-0 overflow-hidden">
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(255,200,100,0.1)_0%,transparent_70%)] animate-pulse"></div>
                    {Array.from({ length: 20 }).map((_, i) => (
                        <div 
                            key={i}
                            className="absolute w-2 h-2 bg-yellow-400/30 rounded-full animate-float"
                            style={{
                                left: `${Math.random() * 100}%`,
                                top: `${Math.random() * 100}%`,
                                animationDuration: `${2 + Math.random() * 3}s`,
                                animationDelay: `${Math.random() * 2}s`
                            }}
                        />
                    ))}
               </div>
               
               <div className="relative z-10 flex flex-col items-center gap-8 animate-float">
                   {/* Logo/Title */}
                   <div className="text-center">
                       <h1 className="text-5xl md:text-7xl font-game text-transparent bg-clip-text bg-gradient-to-b from-yellow-300 to-yellow-700 drop-shadow-[0_5px_10px_rgba(234,179,8,0.5)] mb-2">
                           TÀI XỈU<br/>PRO 3D
                       </h1>
                       <div className="w-24 h-1 bg-yellow-500 rounded-full mx-auto shadow-[0_0_10px_#eab308]"></div>
                   </div>
                   
                   {/* Loading Spinner */}
                   <div className="relative w-20 h-20">
                       <div className="absolute inset-0 border-4 border-yellow-500/20 rounded-full"></div>
                       <div className="absolute inset-0 border-4 border-transparent border-t-yellow-500 rounded-full animate-spin"></div>
                   </div>
                   
                   {/* Progress Bar */}
                   <div className="w-64 md:w-80 space-y-3">
                       <div className="h-2 bg-black/50 rounded-full overflow-hidden shadow-inner">
                           <div 
                               className="h-full bg-gradient-to-r from-yellow-500 to-yellow-600 rounded-full transition-all duration-300 ease-out shadow-[0_0_10px_rgba(234,179,8,0.5)]"
                               style={{ width: `${loadingProgress}%` }}
                           />
                       </div>
                       <div className="text-center">
                           <p className="text-sm text-yellow-400 font-medium">Đang tải...</p>
                           <p className="text-xs text-gray-400 mt-1">{Math.round(loadingProgress)}%</p>
                       </div>
                   </div>
               </div>
          </div>
      );
  }

  // --- WELCOME SCREEN ---
  if (!hasStarted) {
      return (
          <div className="fixed inset-0 bg-casino-table flex flex-col items-center justify-center z-[100] text-white overflow-hidden">
               <div className="particles-container">
                    {particles.map((p) => (
                        <div key={p.id} className="particle" style={{ left: p.left, width: p.size, height: p.size, animationDuration: p.animationDuration, animationDelay: p.animationDelay }}/>
                    ))}
               </div>
               
               <div className="relative z-10 flex flex-col items-center animate-float">
                   <h1 className="text-6xl md:text-8xl font-game text-transparent bg-clip-text bg-gradient-to-b from-yellow-300 to-yellow-700 drop-shadow-[0_5px_5px_rgba(0,0,0,0.8)] text-center mb-4">
                       TÀI XỈU<br/>PRO 3D
                   </h1>
                   <div className="w-32 h-1 bg-yellow-500 rounded-full mb-8 shadow-[0_0_10px_#eab308]"></div>
                   
                   <button 
                      onClick={handleEnterGame}
                      className="group relative px-10 py-4 bg-gradient-to-r from-red-700 to-red-600 rounded-full shadow-[0_10px_30px_rgba(220,38,38,0.5)] overflow-hidden transition-all hover:scale-105 active:scale-95"
                   >
                       <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-[200%] group-hover:animate-[shine_1s_infinite]"></div>
                       <div className="flex items-center gap-3">
                           <Play fill="white" size={24} />
                           <span className="text-2xl font-black tracking-widest">VÀO BÀN</span>
                       </div>
                   </button>
               </div>
          </div>
      );
  }

  // --- MAIN GAME ---
  return (
    <div className="fixed inset-0 bg-casino-table text-white flex flex-col font-sans overflow-hidden h-[100dvh]">
      
      {/* Hidden YouTube Player for Background Music - Render sớm để khởi tạo */}
      <div 
        ref={youtubePlayerRef}
        id="youtube-bgm-player"
        style={{ 
          position: 'fixed', 
          width: '200px', 
          height: '113px', 
          opacity: 0, 
          pointerEvents: 'none',
          top: '-200px',
          left: '-200px',
          zIndex: -9999
        }}
      />
      
      {/* Visual Effects Overlays */}
      <CoinRain active={showBigWin} />
      
      {/* Modals */}
      <BankingModal 
          isOpen={showBanking} 
          type={bankingType} 
          onClose={() => setShowBanking(false)}
          balance={balance}
          onDeposit={handleDeposit}
          onWithdraw={handleWithdraw}
          transactions={transactions}
          playSound={playSound}
      />
      
      <StatisticsModal
          isOpen={showStats}
          onClose={() => setShowStats(false)}
          stats={userStats}
          vipLevel={getCurrentVIPLevel()}
          playSound={playSound}
      />
      
      <BetHistoryModal
          isOpen={showBetHistory}
          onClose={() => setShowBetHistory(false)}
          betHistory={betHistory}
          playSound={playSound}
      />
      
      <AutoBetModal
          isOpen={showAutoBet}
          onClose={() => setShowAutoBet(false)}
          autoBet={autoBet}
          setAutoBet={setAutoBet}
          balance={balance}
          playSound={playSound}
      />
      
      <SettingsModal
          isOpen={showSettings}
          onClose={() => setShowSettings(false)}
          username={username}
          setUsername={setUsername}
          userAvatar={userAvatar}
          setUserAvatar={setUserAvatar}
          playSound={playSound}
      />

      {flyingChips.map(chip => (
          <FlyingChip key={chip.id} data={chip} onComplete={() => removeFlyingChip(chip.id)} />
      ))}
      
      <div className="particles-container">
        {particles.map((p) => (
            <div key={p.id} className="particle" style={{ left: p.left, width: p.size, height: p.size, animationDuration: p.animationDuration, animationDelay: p.animationDelay }}/>
        ))}
      </div>

      {/* --- HEADER --- */}
      <div className="flex flex-col z-50 shadow-2xl shrink-0">
          <div className="h-14 flex justify-between items-center px-3 bg-black/60 backdrop-blur-md border-b border-white/5 relative">
            <div className="flex items-center gap-3">
                <button
                    onClick={() => {
                        playSound('buttonClick');
                        setShowSettings(true);
                    }}
                    className="w-10 h-10 rounded-full bg-gradient-to-t from-yellow-600 to-yellow-300 p-0.5 shadow-lg relative"
                >
                    <div className="w-full h-full rounded-full bg-black flex items-center justify-center overflow-hidden">
                        <img src={userAvatar} alt="Avatar" className="w-full h-full" />
                    </div>
                    <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-black"></div>
                </button>
                <div className="flex flex-col">
                     <div className="flex items-center gap-2">
                        <span className="text-base font-black font-game text-yellow-400 text-glow-gold">{formatMoney(balance)}</span>
                        <Crown className="text-yellow-400" size={14} />
                        <span className="text-[10px] text-gray-400">{getCurrentVIPLevel().name}</span>
                     </div>
                     <div className="text-[9px] text-gray-500">{username}</div>
                </div>
            </div>

            <div className="flex items-center gap-2 relative">
                <div className="hidden sm:block px-2 py-0.5 bg-gray-800 rounded text-[9px] font-mono text-gray-400">#{sessionCount}</div>
                
                {/* Main Menu Button */}
                <button 
                  onClick={() => {
                    playSound('buttonClick');
                    setShowHeaderMenu(!showHeaderMenu);
                  }} 
                  className="w-10 h-10 flex items-center justify-center rounded-full border-2 border-white/20 hover:bg-gray-700 active:scale-95 transition-all bg-gradient-to-br from-gray-800 to-gray-900 text-white shadow-lg relative"
                  title="Menu"
                >
                  <Menu size={18} />
                  {(showStats || showBetHistory || showAutoBet || showChat || musicEnabled || soundEnabled) && (
                    <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-gray-900"></div>
                  )}
                </button>

                {/* Dropdown Menu */}
                {showHeaderMenu && (
                  <div className="absolute top-full right-0 mt-2 bg-gray-900/95 backdrop-blur-md border border-gray-700 rounded-xl shadow-2xl z-50 min-w-[200px] overflow-hidden">
                    <div className="p-2 space-y-1">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          playSound('buttonClick');
                          openBanking('DEPOSIT');
                          setShowHeaderMenu(false);
                        }} 
                        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-green-700/30 active:scale-95 transition-all text-green-400 hover:text-green-300"
                      >
                        <Plus size={18} />
                        <span className="text-sm font-medium">Nạp tiền</span>
                      </button>
                      
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          playSound('buttonClick');
                          openBanking('WITHDRAW');
                          setShowHeaderMenu(false);
                        }} 
                        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-orange-700/30 active:scale-95 transition-all text-orange-400 hover:text-orange-300"
                      >
                        <ArrowUpRight size={18} />
                        <span className="text-sm font-medium">Rút tiền</span>
                      </button>
                      
                      <div className="border-t border-gray-700 my-1"></div>
                      
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          playSound('buttonClick');
                          setShowStats(true);
                          setShowHeaderMenu(false);
                        }} 
                        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-gray-800 active:scale-95 transition-all text-gray-300 hover:text-white"
                      >
                        <BarChart3 size={18} />
                        <span className="text-sm font-medium">Thống kê</span>
                      </button>
                      
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          playSound('buttonClick');
                          setShowBetHistory(true);
                          setShowHeaderMenu(false);
                        }} 
                        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-gray-800 active:scale-95 transition-all text-gray-300 hover:text-white"
                      >
                        <History size={18} />
                        <span className="text-sm font-medium">Lịch sử cược</span>
                      </button>
                      
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          playSound('buttonClick');
                          setShowAutoBet(true);
                          setShowHeaderMenu(false);
                        }} 
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-gray-800 active:scale-95 transition-all ${autoBet.enabled ? 'text-purple-400' : 'text-gray-300 hover:text-white'}`}
                      >
                        <Repeat size={18} />
                        <span className="text-sm font-medium">Tự động đặt cược</span>
                        {autoBet.enabled && (
                          <span className="ml-auto text-xs bg-purple-600 px-2 py-0.5 rounded">ON</span>
                        )}
                      </button>
                      
                      <div className="border-t border-gray-700 my-1"></div>
                      
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          playSound('buttonClick');
                          setShowChat(!showChat);
                          setShowHeaderMenu(false);
                        }} 
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-gray-800 active:scale-95 transition-all ${showChat ? 'text-blue-400' : 'text-gray-300 hover:text-white'}`}
                      >
                        {showChat ? <MessageSquare size={18} /> : <MessageSquareOff size={18} />}
                        <span className="text-sm font-medium">Chat</span>
                        {showChat && (
                          <span className="ml-auto text-xs bg-blue-600 px-2 py-0.5 rounded">ON</span>
                        )}
                      </button>
                      
                      <button 
                        onClick={async (e) => {
                          e.stopPropagation();
                          playSound('buttonClick');
                          const newMusicEnabled = !musicEnabled;
                          setMusicEnabled(newMusicEnabled);
                          setShowHeaderMenu(false);
                          
                          // Đảm bảo YouTube player sẵn sàng và phát nhạc sau user interaction
                          if (newMusicEnabled) {
                            if (!bgmRef.current || !youtubePlayerReady) {
                              console.warn('YouTube player not ready yet. Please wait a moment and try again.');
                              // Vẫn set state để UI update, nhưng sẽ phát khi player ready
                              return;
                            }
                            
                            try {
                              // User interaction đã xảy ra, nên có thể phát được
                              setTimeout(() => {
                                if (bgmRef.current && newMusicEnabled) {
                                  console.log('Starting music playback...');
                                  bgmRef.current.unMute();
                                  bgmRef.current.setVolume(Math.round(musicVolume * 100));
                                  bgmRef.current.playVideo().catch((e: any) => {
                                    console.warn("Play failed:", e);
                                  });
                                }
                              }, 100);
                            } catch (error) {
                              console.warn("Error starting music:", error);
                            }
                          }
                        }} 
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-gray-800 active:scale-95 transition-all ${musicEnabled ? 'text-yellow-400' : 'text-gray-300 hover:text-white'}`}
                      >
                        {musicEnabled ? <Music size={18} /> : <Music4 size={18} />}
                        <span className="text-sm font-medium">Nhạc nền</span>
                        {musicEnabled && (
                          <span className="ml-auto text-xs bg-yellow-600 px-2 py-0.5 rounded">ON</span>
                        )}
                      </button>
                      
                      {/* Music Volume Slider */}
                      {musicEnabled && (
                        <div className="px-3 py-2 border-t border-gray-700">
                          <div className="flex items-center gap-2">
                            <Music4 size={14} className="text-gray-400" />
                            <input
                              type="range"
                              min="0"
                              max="1"
                              step="0.1"
                              value={musicVolume}
                              onChange={(e) => {
                                const newVolume = parseFloat(e.target.value);
                                setMusicVolume(newVolume);
                              }}
                              className="flex-1 h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer slider"
                              style={{
                                background: `linear-gradient(to right, #eab308 0%, #eab308 ${musicVolume * 100}%, #374151 ${musicVolume * 100}%, #374151 100%)`
                              }}
                            />
                            <Music size={14} className="text-gray-400" />
                            <span className="text-xs text-gray-400 w-10 text-right">{Math.round(musicVolume * 100)}%</span>
                          </div>
                        </div>
                      )}
                      
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          if (soundEnabled) playSound('buttonClick');
                          setSoundEnabled(!soundEnabled);
                          setShowHeaderMenu(false);
                        }} 
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-gray-800 active:scale-95 transition-all ${soundEnabled ? 'text-green-400' : 'text-gray-300 hover:text-white'}`}
                      >
                        {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
                        <span className="text-sm font-medium">Âm thanh</span>
                        {soundEnabled && (
                          <span className="ml-auto text-xs bg-green-600 px-2 py-0.5 rounded">ON</span>
                        )}
                      </button>
                      
                      {/* Volume Slider */}
                      {soundEnabled && (
                        <div className="px-3 py-2 border-t border-gray-700">
                          <div className="flex items-center gap-2">
                            <VolumeX size={14} className="text-gray-400" />
                            <input
                              type="range"
                              min="0"
                              max="1"
                              step="0.1"
                              value={soundVolume}
                              onChange={(e) => {
                                const newVolume = parseFloat(e.target.value);
                                setSoundVolume(newVolume);
                                playSound('buttonClick', { volume: newVolume });
                              }}
                              className="flex-1 h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer slider"
                              style={{
                                background: `linear-gradient(to right, #10b981 0%, #10b981 ${soundVolume * 100}%, #374151 ${soundVolume * 100}%, #374151 100%)`
                              }}
                            />
                            <Volume2 size={14} className="text-gray-400" />
                            <span className="text-xs text-gray-400 w-10 text-right">{Math.round(soundVolume * 100)}%</span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
            </div>
            
            {/* Click outside to close menu */}
            {showHeaderMenu && (
              <div 
                className="fixed inset-0 z-40" 
                onClick={() => setShowHeaderMenu(false)}
              />
            )}
          </div>
      </div>

      {/* --- MAIN CONTENT --- */}
      <main className="flex-1 flex flex-col items-center justify-evenly perspective-scene w-full relative">
        
        {/* CHAT - Positioned top-left of main area */}
        {showChat && <Chat username={username} playSound={playSound} onClose={() => setShowChat(false)} />}

        {/* UPPER: 3D BOWL */}
        <div className="relative z-20 transition-transform duration-300 transform scale-[0.65] xs:scale-[0.75] md:scale-90 lg:scale-100 origin-center">
            {/* Spotlight */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] h-[350px] bg-yellow-500/10 blur-[60px] rounded-full pointer-events-none mix-blend-screen"></div>

            {/* Base Plate */}
            <div className="w-[300px] h-[300px] rounded-full bg-[#111] border-[10px] border-[#2a2a2a] shadow-[0_10px_30px_rgba(0,0,0,1)] flex items-center justify-center relative overflow-hidden">
                 <div className="absolute inset-0 bg-[#1e293b] opacity-50 radial-gradient(circle, transparent 40%, black 100%)"></div>
                 
                 {/* Dice Container */}
                 <div className="relative w-48 h-40 z-10">
                    {dicePositions.map((pos, index) => (
                      <div 
                        key={index}
                        className="absolute drop-shadow-2xl transition-transform duration-500"
                        style={{
                          top: `${pos.top}%`,
                          left: `${pos.left}%`,
                          transform: `translate(-50%, -50%) rotate(${pos.rotation}deg)`
                        }}
                      >
                        <Dice value={dice[index]} size={16} />
                      </div>
                    ))}
                 </div>
            </div>

            <Plate 
              isOpen={isBowlOpen} 
              isShaking={gameState === GameState.SHAKING} 
              canOpen={gameState === GameState.RESULT} 
              onOpen={() => revealResult()}
              onDragStart={() => {
                if (gameState === GameState.RESULT && !isBowlOpen) {
                  playSound('hover', { volume: 0.2 });
                }
              }}
              onDragChange={(isDragging) => setIsDraggingBowl(isDragging)}
            />
            
            {/* Status & Timer Overlay - Giữa bát */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full flex justify-center pointer-events-none z-50">
               {gameState === GameState.SHAKING && (
                   <div className="bg-black/60 px-4 py-2 rounded-full border border-white/20 backdrop-blur-sm animate-pulse">
                       <span className="text-yellow-400 font-bold font-game tracking-wider">ĐANG LẮC...</span>
                   </div>
               )}
               
               {gameState === GameState.WAITING && (
                 <div className={`
                    w-20 h-20 rounded-full flex items-center justify-center border-4 
                    ${timeLeft <= 5 ? 'bg-red-600 border-red-400 animate-pulse' : 'bg-black/40 border-yellow-500'}
                    transition-all duration-300 backdrop-blur-sm shadow-[0_0_20px_rgba(0,0,0,0.5)]
                 `}>
                    <span className={`text-4xl font-black font-game ${timeLeft <= 5 ? 'text-white' : 'text-yellow-400'}`}>
                      {timeLeft}
                    </span>
                 </div>
               )}
               
               {gameState === GameState.RESULT && !isBowlOpen && !isDraggingBowl && (
                   <div className="flex flex-col items-center animate-bounce gap-2">
                       <div className="bg-yellow-500 text-black px-4 py-1 rounded font-bold text-sm shadow-lg">HẾT GIỜ</div>
                       <span className="text-white text-xs bg-black/50 px-2 rounded">Chờ mở bát...</span>
                   </div>
               )}
            </div>
            
        </div>

        {/* LOWER: BETTING BOARD */}
        <div className="w-full px-2 relative z-10 perspective-scene shrink-0">
            {/* Status Message / Confirm Button / Kết quả Tài/Xỉu */}
            <div className="absolute -top-12 w-full flex justify-center z-20 pointer-events-none">
                {gameState === GameState.WAITING && (
                    <div className="pointer-events-auto">
                        {(bets.TAI === 0 && bets.XIU === 0) ? (
                            <div className="text-white/80 text-sm font-bold bg-black/50 px-4 py-1.5 rounded-full border border-white/10 backdrop-blur-md shadow-lg flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                                MỜI ĐẶT CƯỢC
                            </div>
                        ) : (
                            !isConfirmed ? (
                                <button 
                                    onClick={handleConfirm}
                                    className="group relative bg-gradient-to-r from-green-600 to-green-500 hover:from-green-500 hover:to-green-400 text-white font-bold text-sm px-6 py-1.5 rounded-full border-b-4 border-green-800 active:border-b-0 active:translate-y-1 transition-all shadow-lg flex items-center gap-2"
                                >
                                    <span>XÁC NHẬN</span>
                                    <Check size={14} className="group-hover:scale-125 transition-transform" />
                                </button>
                            ) : (
                                <div className="text-green-400 font-bold text-sm bg-black/60 px-4 py-1.5 rounded-full border border-green-500/30 backdrop-blur-md shadow-lg flex items-center gap-2">
                                    <Check size={14} />
                                    ĐÃ CƯỢC
                                </div>
                            )
                        )}
                    </div>
                )}
                
                {/* Kết quả Tài/Xỉu - Cùng vị trí với MỜI ĐẶT CƯỢC */}
                {gameState === GameState.REVEALED && (
                    <div className="flex flex-col items-center animate-bounce pointer-events-none">
                        <div className={`
                            px-2.5 py-0.5 rounded border shadow-[0_0_15px_rgba(255,255,255,0.2)]
                            ${dice.reduce((a,b)=>a+b,0) > 10 ? 'bg-red-600 border-red-300' : 'bg-blue-600 border-blue-300'}
                        `}>
                            <span className="text-base font-black text-white font-game uppercase tracking-normal drop-shadow-md whitespace-nowrap">
                                {dice.reduce((a,b)=>a+b,0) > 10 ? 'TÀI' : 'XỈU'} <span className="text-yellow-300">{dice.reduce((a,b)=>a+b,0)}</span>
                            </span>
                        </div>
                        {/* Hiển thị số tiền thắng */}
                        {lastWin > 0 && (
                          <div className="mt-0.5 text-green-400 font-black text-sm font-game drop-shadow-[0_2px_0_rgba(0,0,0,1)] animate-pulse whitespace-nowrap">
                             +{formatMoney(lastWin)}
                          </div>
                        )}
                    </div>
                )}
            </div>

            <div className={`tilt-board flex justify-center gap-3 md:gap-8 items-center transition-opacity duration-300 ${gameState === GameState.WAITING ? 'opacity-100' : 'opacity-80'}`}>
                
                {/* TAI SQUARE */}
                <div onClick={() => handlePlaceBet('TAI')} className="group relative">
                    {/* Winning Shockwave */}
                    {gameState === GameState.REVEALED && dice.reduce((a,b)=>a+b, 0) > 10 && (
                         <div className="absolute -inset-10 rounded-full border-4 border-white animate-shockwave pointer-events-none z-40"></div>
                    )}
                    {/* Winning Glow */}
                    {gameState === GameState.REVEALED && dice.reduce((a,b)=>a+b, 0) > 10 && (
                        <div className="absolute -inset-4 rounded-3xl border-4 border-yellow-400 blur-sm animate-pulse z-30 pointer-events-none"></div>
                    )}
                    
                    {/* Streak Indicator */}
                    {getStreak('TAI') >= 3 && (
                        <div className="absolute -top-4 -left-2 z-30 flex items-center gap-1 bg-red-600 rounded-full px-2 py-0.5 border border-yellow-400 animate-bounce">
                            <Flame size={12} fill="yellow" className="text-yellow-400" />
                            <span className="text-[10px] font-bold">HOT {getStreak('TAI')}</span>
                        </div>
                    )}

                    <div className={`
                        absolute inset-0 rounded-3xl translate-y-2 bg-[#3f0000]
                        ${gameState === GameState.WAITING ? 'shadow-[0_15px_30px_rgba(0,0,0,0.8)]' : ''}
                    `}></div>
                    
                    {/* Active Glow */}
                    <div className={`
                        absolute -inset-1 rounded-3xl blur-md transition-opacity duration-300
                        ${bets.TAI > 0 ? 'bg-red-500 opacity-100' : 'bg-red-500 opacity-0 group-hover:opacity-40'}
                    `}></div>

                    {/* Main Button Surface */}
                    <div className={`
                        relative w-[45vw] h-[45vw] max-w-[240px] max-h-[240px]
                        rounded-3xl border-t border-red-400/50
                        bg-gradient-to-b from-[#8B0000] via-[#500000] to-[#2b0000]
                        p-3 flex flex-col items-center justify-between overflow-hidden
                        transition-transform duration-100 active:translate-y-2
                        ${gameState === GameState.WAITING ? 'cursor-pointer' : 'cursor-not-allowed grayscale-[0.3]'}
                        ${dice.reduce((a,b)=>a+b, 0) > 10 && gameState === GameState.REVEALED ? 'brightness-125 saturate-150' : ''}
                    `}>
                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(255,100,100,0.2),transparent_70%)] pointer-events-none"></div>
                        <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/black-scales.png')] pointer-events-none"></div>

                        {/* Corner Ornaments */}
                        <div className="absolute top-1 left-1 opacity-30 text-yellow-500"><CornerOrnament /></div>
                        <div className="absolute top-1 right-1 opacity-30 text-yellow-500 rotate-90"><CornerOrnament /></div>
                        <div className="absolute bottom-1 right-1 opacity-30 text-yellow-500 rotate-180"><CornerOrnament /></div>
                        <div className="absolute bottom-1 left-1 opacity-30 text-yellow-500 -rotate-90"><CornerOrnament /></div>

                        <div className="w-full flex justify-between z-10 px-1">
                             <div className="flex items-center gap-1 bg-black/40 px-2 py-0.5 rounded-full text-[9px] text-red-200 border border-white/5">
                                <Users size={10} /> {crowdBets.usersTai}
                             </div>
                             <div className="flex items-center gap-1 bg-black/40 px-2 py-0.5 rounded-full text-[9px] text-yellow-200 border border-white/5">
                                <DollarSign size={10} /> {formatShortMoney(crowdBets.TAI)}
                             </div>
                        </div>

                        <div className="z-10 flex flex-col items-center justify-center flex-1">
                             <h2 className="text-6xl sm:text-7xl font-black font-game text-transparent bg-clip-text bg-gradient-to-b from-[#fff5d9] via-[#fcd34d] to-[#ef4444] drop-shadow-[0_4px_4px_rgba(0,0,0,0.5)] transform scale-y-90">TÀI</h2>
                             <span className="text-[10px] sm:text-xs font-bold text-red-300 tracking-[0.5em] uppercase border-t border-red-500/50 pt-1 mt-1">11 • 18</span>
                        </div>

                        <div className={`
                            z-10 w-full py-1.5 rounded-lg flex justify-center mt-1 border
                            ${bets.TAI > 0 
                                ? 'bg-gradient-to-r from-red-700 to-red-600 border-red-400 text-white shadow-[0_2px_5px_rgba(0,0,0,0.5)]' 
                                : 'bg-black/40 border-white/10 text-white/30'}
                        `}>
                             <span className="font-bold text-xs sm:text-sm tracking-wide">
                                 {bets.TAI > 0 ? formatMoney(bets.TAI) : 'ĐẶT CƯỢC'}
                             </span>
                        </div>
                    </div>
                </div>

                {/* XIU SQUARE */}
                <div onClick={() => handlePlaceBet('XIU')} className="group relative">
                    {/* Winning Shockwave */}
                    {gameState === GameState.REVEALED && dice.reduce((a,b)=>a+b, 0) <= 10 && (
                         <div className="absolute -inset-10 rounded-full border-4 border-white animate-shockwave pointer-events-none z-40"></div>
                    )}
                    {/* Winning Glow */}
                    {gameState === GameState.REVEALED && dice.reduce((a,b)=>a+b, 0) <= 10 && (
                        <div className="absolute -inset-4 rounded-3xl border-4 border-yellow-400 blur-sm animate-pulse z-30 pointer-events-none"></div>
                    )}
                    
                    {/* Streak Indicator */}
                    {getStreak('XIU') >= 3 && (
                        <div className="absolute -top-4 -right-2 z-30 flex items-center gap-1 bg-blue-600 rounded-full px-2 py-0.5 border border-cyan-400 animate-bounce">
                            <Flame size={12} fill="cyan" className="text-cyan-200" />
                            <span className="text-[10px] font-bold">HOT {getStreak('XIU')}</span>
                        </div>
                    )}

                    <div className={`
                        absolute inset-0 rounded-3xl translate-y-2 bg-[#00003f]
                        ${gameState === GameState.WAITING ? 'shadow-[0_15px_30px_rgba(0,0,0,0.8)]' : ''}
                    `}></div>
                    
                    <div className={`
                        absolute -inset-1 rounded-3xl blur-md transition-opacity duration-300
                        ${bets.XIU > 0 ? 'bg-blue-500 opacity-100' : 'bg-blue-500 opacity-0 group-hover:opacity-40'}
                    `}></div>

                    {/* Main Button Surface */}
                    <div className={`
                        relative w-[45vw] h-[45vw] max-w-[240px] max-h-[240px]
                        rounded-3xl border-t border-blue-400/50
                        bg-gradient-to-b from-[#00008B] via-[#000050] to-[#00002b]
                        p-3 flex flex-col items-center justify-between overflow-hidden
                        transition-transform duration-100 active:translate-y-2
                        ${gameState === GameState.WAITING ? 'cursor-pointer' : 'cursor-not-allowed grayscale-[0.3]'}
                         ${dice.reduce((a,b)=>a+b, 0) <= 10 && gameState === GameState.REVEALED ? 'brightness-125 saturate-150' : ''}
                    `}>
                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(100,200,255,0.2),transparent_70%)] pointer-events-none"></div>
                        <div className="absolute inset-0 opacity-10 bg-[url('https://www.transparenttextures.com/patterns/black-scales.png')] pointer-events-none"></div>

                        <div className="absolute top-1 left-1 opacity-30 text-cyan-500"><CornerOrnament /></div>
                        <div className="absolute top-1 right-1 opacity-30 text-cyan-500 rotate-90"><CornerOrnament /></div>
                        <div className="absolute bottom-1 right-1 opacity-30 text-cyan-500 rotate-180"><CornerOrnament /></div>
                        <div className="absolute bottom-1 left-1 opacity-30 text-cyan-500 -rotate-90"><CornerOrnament /></div>

                        <div className="w-full flex justify-between z-10 px-1">
                             <div className="flex items-center gap-1 bg-black/40 px-2 py-0.5 rounded-full text-[9px] text-blue-200 border border-white/5">
                                <Users size={10} /> {crowdBets.usersXiu}
                             </div>
                             <div className="flex items-center gap-1 bg-black/40 px-2 py-0.5 rounded-full text-[9px] text-cyan-200 border border-white/5">
                                <DollarSign size={10} /> {formatShortMoney(crowdBets.XIU)}
                             </div>
                        </div>

                        <div className="z-10 flex flex-col items-center justify-center flex-1">
                             <h2 className="text-6xl sm:text-7xl font-black font-game text-transparent bg-clip-text bg-gradient-to-b from-[#e0f2fe] via-[#7dd3fc] to-[#2563eb] drop-shadow-[0_4px_4px_rgba(0,0,0,0.5)] transform scale-y-90">XỈU</h2>
                             <span className="text-[10px] sm:text-xs font-bold text-blue-300 tracking-[0.5em] uppercase border-t border-blue-500/50 pt-1 mt-1">3 • 10</span>
                        </div>

                        <div className={`
                            z-10 w-full py-1.5 rounded-lg flex justify-center mt-1 border
                            ${bets.XIU > 0 
                                ? 'bg-gradient-to-r from-blue-700 to-blue-600 border-blue-400 text-white shadow-[0_2px_5px_rgba(0,0,0,0.5)]' 
                                : 'bg-black/40 border-white/10 text-white/30'}
                        `}>
                             <span className="font-bold text-xs sm:text-sm tracking-wide">
                                 {bets.XIU > 0 ? formatMoney(bets.XIU) : 'ĐẶT CƯỢC'}
                             </span>
                        </div>
                    </div>
                </div>

            </div>
        </div>

      </main>

      {/* --- FOOTER --- */}
      <footer className="w-full bg-[#0a0a0a] border-t-2 border-[#333] py-2 z-40 flex flex-col gap-2 shadow-[0_-10px_40px_rgba(0,0,0,0.8)] shrink-0">
         
         {/* HISTORY GRID */}
         <div className="w-full px-2 mb-2 flex justify-center">
             <div className="bg-[#1a1a1a] p-1 rounded border border-[#333] shadow-inner">
                 <div className="grid grid-rows-5 grid-flow-col gap-[1px] bg-[#333] border border-[#333]">
                     {Array.from({ length: 100 }).map((_, i) => {
                         const record = history[99 - i];
                         return (
                             <div key={i} className="w-3 h-3 sm:w-4 sm:h-4 md:w-5 md:h-5 bg-black flex items-center justify-center">
                                 {record && (
                                     <div className={`
                                         w-[80%] h-[80%] rounded-full flex items-center justify-center text-[6px] sm:text-[8px] font-bold text-white shadow-sm
                                         ${record.result === 'TAI' ? 'bg-gradient-to-br from-red-500 to-red-700' : 'bg-gradient-to-br from-blue-500 to-blue-700'}
                                         ${(99 - i) === 0 ? 'animate-pulse ring-1 ring-white' : ''}
                                     `}>
                                         {record.result === 'TAI' ? 'T' : 'X'}
                                     </div>
                                 )}
                             </div>
                         );
                     })}
                 </div>
             </div>
         </div>

         {/* CHIP SELECTOR */}
         <div className="w-full flex items-center justify-center gap-2 px-1">
             <button 
                onClick={() => {
                  if (bets.TAI > 0 || bets.XIU > 0) {
                    playSound('reset');
                    setBalance(prev => prev + bets.TAI + bets.XIU);
                  }
                  setBets({TAI: 0, XIU: 0});
                }}
                disabled={gameState !== GameState.WAITING}
                className="w-10 h-10 rounded-full bg-gray-800 border border-gray-600 flex flex-col items-center justify-center text-gray-400 active:bg-red-900 active:border-red-500 active:text-white transition-colors disabled:opacity-50"
             >
                <RefreshCw size={14} />
             </button>

             <div className="flex gap-2 overflow-x-auto scrollbar-hide px-2 py-1">
                {CHIP_VALUES.map((val) => (
                    <button
                        key={val}
                        onClick={() => {
                          if (selectedChip !== val) {
                            playSound('chipSelect');
                          }
                          setSelectedChip(val);
                        }}
                        className={`
                            relative w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center 
                            transition-transform active:scale-90
                            ${selectedChip === val ? '-translate-y-1 shadow-[0_5px_15px_rgba(0,0,0,0.8)] z-10 opacity-100' : 'opacity-60 hover:opacity-100'}
                        `}
                    >
                        <div className={`
                            w-full h-full rounded-full border-[3px] border-dashed border-white/40 shadow-inner flex items-center justify-center
                            ${val >= 500000 ? 'bg-purple-600' : val >= 100000 ? 'bg-orange-600' : val >= 50000 ? 'bg-blue-600' : val >= 10000 ? 'bg-red-600' : 'bg-slate-600'}
                        `}>
                            <div className="w-[70%] h-[70%] rounded-full bg-white/10 flex items-center justify-center border border-white/20">
                                <span className="text-[9px] sm:text-[10px] font-black text-white drop-shadow-md">
                                    {val >= 1000 ? (val/1000) + 'K' : val}
                                </span>
                            </div>
                        </div>
                    </button>
                ))}
             </div>
         </div>
      </footer>

    </div>
  );
};

export default App;