export type ChallengeStatus = 'planned' | 'active' | 'paused' | 'completed';
export type PullUpVariation = 'assisted' | 'unassisted' | 'weighted';

export interface PullUpEntry {
  id: string;
  date: string; // YYYY-MM-DD
  challengeId?: string;
  totalReps: number;
  variation: PullUpVariation;
  notes?: string;
}

export interface Challenge {
  id: string;
  name: string;
  description: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  durationDays: number;
  targetTotalReps?: number;
  targetDailyReps?: number;
  status: ChallengeStatus;
}

export interface AppState {
  entries: PullUpEntry[];
  challenges: Challenge[];
  settings: {
    exerciseType: string;
  };
}

export interface DayStats {
  date: string;
  totalReps: number;
  entries: PullUpEntry[];
  hasChallenge: boolean;
}

export interface ChallengeProgress {
  completionPercent: number;
  daysElapsed: number;
  totalRepsSoFar: number;
  expectedRepsToDate: number;
  onTrackStatus: 'ahead' | 'on-track' | 'behind' | 'significantly-behind';
  dayOfChallenge: number;
}
