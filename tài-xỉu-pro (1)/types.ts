export enum GameState {
  WAITING = 'WAITING',   // Betting phase
  SHAKING = 'SHAKING',   // Dice rolling
  RESULT = 'RESULT',     // Bowl closed, waiting to open
  REVEALED = 'REVEALED'  // Showing winners
}

export type BetOption = 'TAI' | 'XIU' | 'CHAN' | 'LE';

export interface HistoryRecord {
  id: number;
  result: BetOption;
  total: number;
  dice: number[];
}

export interface BetHistory {
  id: number;
  sessionId: number;
  option: BetOption;
  amount: number;
  result: BetOption;
  won: boolean;
  winAmount: number;
  time: string;
  dice: number[];
}

export interface AutoBetConfig {
  enabled: boolean;
  rounds: number;
  option: BetOption;
  amount: number;
  stopOnWin: boolean;
  stopOnLoss: boolean;
  currentRound: number;
}

export interface UserStats {
  totalBets: number;
  totalWins: number;
  totalLosses: number;
  winRate: number;
  totalWagered: number;
  totalWon: number;
  totalLost: number;
  biggestWin: number;
  biggestLoss: number;
  currentStreak: number;
  longestWinStreak: number;
  longestLossStreak: number;
}

export interface VIPLevel {
  level: number;
  name: string;
  minBet: number;
  benefits: string[];
  color: string;
}

export const CHIP_VALUES = [1000, 5000, 10000, 50000, 100000, 500000];

export const VIP_LEVELS: VIPLevel[] = [
  { level: 0, name: 'Đồng', minBet: 0, benefits: ['Hoàn tiền 0.1%'], color: '#CD7F32' },
  { level: 1, name: 'Bạc', minBet: 1000000, benefits: ['Hoàn tiền 0.3%', 'Hỗ trợ 24/7'], color: '#C0C0C0' },
  { level: 2, name: 'Vàng', minBet: 5000000, benefits: ['Hoàn tiền 0.5%', 'Hỗ trợ 24/7', 'Rút nhanh'], color: '#FFD700' },
  { level: 3, name: 'Bạch Kim', minBet: 20000000, benefits: ['Hoàn tiền 0.8%', 'Hỗ trợ VIP', 'Rút không giới hạn'], color: '#E5E4E2' },
  { level: 4, name: 'Kim Cương', minBet: 50000000, benefits: ['Hoàn tiền 1%', 'Hỗ trợ VIP', 'Quà tặng hàng tuần'], color: '#B9F2FF' },
];