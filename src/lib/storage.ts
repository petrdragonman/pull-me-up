import { format, parseISO, differenceInDays, isWithinInterval, addDays, startOfDay, isSameDay, subDays } from 'date-fns';
import { AppState, PullUpEntry, Challenge, ChallengeProgress, DayStats } from '../types';

const STORAGE_KEY = 'pull_up_tracker_state';

const initialState: AppState = {
  entries: [],
  challenges: [],
  settings: {
    exerciseType: 'Pull-ups',
  },
};

export const loadState = (): AppState => {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return initialState;
  try {
    const state = JSON.parse(saved);
    // Migration: ensure all entries have a variation
    state.entries = state.entries.map((e: any) => ({
      ...e,
      variation: e.variation || 'unassisted'
    }));
    return state;
  } catch (e) {
    console.error('Failed to load state', e);
    return initialState;
  }
};

export const saveState = (state: AppState) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
};

export const getTodayStr = () => format(new Date(), 'yyyy-MM-dd');

export const getEntriesForDate = (entries: PullUpEntry[], date: string) => {
  return entries.filter(e => e.date === date);
};

export const getTotalRepsForDate = (entries: PullUpEntry[], date: string) => {
  return getEntriesForDate(entries, date).reduce((sum, e) => sum + e.totalReps, 0);
};

export const calculateStreak = (entries: PullUpEntry[]) => {
  let streak = 0;
  let currentDate = new Date();
  
  // Check today
  const todayStr = format(currentDate, 'yyyy-MM-dd');
  const todayReps = getTotalRepsForDate(entries, todayStr);
  
  if (todayReps === 0) {
    // If no reps today, check yesterday to see if streak ended today or yesterday
    currentDate = subDays(currentDate, 1);
  }

  while (true) {
    const dateStr = format(currentDate, 'yyyy-MM-dd');
    const reps = getTotalRepsForDate(entries, dateStr);
    if (reps > 0) {
      streak++;
      currentDate = subDays(currentDate, 1);
    } else {
      break;
    }
  }
  
  return streak;
};

export const getChallengeProgress = (challenge: Challenge, entries: PullUpEntry[]): ChallengeProgress => {
  const today = startOfDay(new Date());
  const start = startOfDay(parseISO(challenge.startDate));
  const end = startOfDay(parseISO(challenge.endDate));
  
  const totalDays = challenge.durationDays;
  const daysElapsed = Math.max(0, differenceInDays(today, start) + 1);
  const dayOfChallenge = Math.min(daysElapsed, totalDays);

  const challengeEntries = entries.filter(e => 
    isWithinInterval(parseISO(e.date), { start, end })
  );
  
  const totalRepsSoFar = challengeEntries.reduce((sum, e) => sum + e.totalReps, 0);
  
  const targetTotal = challenge.targetTotalReps || (challenge.targetDailyReps! * totalDays);
  const targetDaily = challenge.targetDailyReps || (challenge.targetTotalReps! / totalDays);
  
  const completionPercent = (totalRepsSoFar / targetTotal) * 100;
  const expectedRepsToDate = targetDaily * dayOfChallenge;
  
  let onTrackStatus: ChallengeProgress['onTrackStatus'] = 'on-track';
  const diff = totalRepsSoFar - expectedRepsToDate;
  
  if (diff > targetDaily) onTrackStatus = 'ahead';
  else if (diff < -targetDaily * 2) onTrackStatus = 'significantly-behind';
  else if (diff < -targetDaily * 0.5) onTrackStatus = 'behind';
  
  return {
    completionPercent,
    daysElapsed,
    totalRepsSoFar,
    expectedRepsToDate,
    onTrackStatus,
    dayOfChallenge
  };
};

export const getHistoryStats = (entries: PullUpEntry[], days: number = 90): DayStats[] => {
  const stats: DayStats[] = [];
  const today = new Date();
  
  for (let i = 0; i < days; i++) {
    const date = subDays(today, i);
    const dateStr = format(date, 'yyyy-MM-dd');
    const dayEntries = entries.filter(e => e.date === dateStr);
    const totalReps = dayEntries.reduce((sum, e) => sum + e.totalReps, 0);
    
    stats.push({
      date: dateStr,
      totalReps,
      entries: dayEntries,
      hasChallenge: false // Will be updated by component if needed
    });
  }
  
  return stats;
};
