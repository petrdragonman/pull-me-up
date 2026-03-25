import React, { useState, useEffect } from 'react';
import { Plus, Minus, Edit2, Trophy, Flame, TrendingUp, Calendar, History, Settings } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format, parseISO, differenceInDays, addDays, isSameDay } from 'date-fns';
import { 
  loadState, 
  saveState, 
  getTodayStr, 
  getTotalRepsForDate, 
  calculateStreak, 
  getChallengeProgress 
} from './lib/storage';
import { AppState, PullUpEntry, Challenge, ChallengeStatus, PullUpVariation } from './types';
import { cn } from './lib/utils';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { Download, ChevronRight, Weight } from 'lucide-react';

// --- Components ---

const VariationSelector = ({ selected, onSelect }: { selected: PullUpVariation, onSelect: (v: PullUpVariation) => void }) => (
  <div className="flex bg-gray-100 p-1 rounded-2xl gap-1">
    {(['assisted', 'unassisted', 'weighted'] as PullUpVariation[]).map(v => (
      <button
        key={v}
        onClick={() => onSelect(v)}
        className={cn(
          "flex-1 py-2 text-xs font-bold rounded-xl transition-all capitalize",
          selected === v ? "bg-white text-blue-600 shadow-sm" : "text-gray-500 hover:text-gray-700"
        )}
      >
        {v}
      </button>
    ))}
  </div>
);

const TabButton = ({ active, onClick, icon: Icon, label }: { active: boolean, onClick: () => void, icon: any, label: string }) => (
  <button 
    onClick={onClick}
    className={cn(
      "flex flex-col items-center justify-center w-full py-2 transition-colors",
      active ? "text-blue-600" : "text-gray-500 hover:text-gray-700"
    )}
  >
    <Icon size={24} />
    <span className="text-xs mt-1 font-medium">{label}</span>
  </button>
);

const ProgressBar = ({ percent, colorClass = "bg-blue-600" }: { percent: number, colorClass?: string }) => (
  <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
    <motion.div 
      initial={{ width: 0 }}
      animate={{ width: `${Math.min(100, percent)}%` }}
      className={cn("h-full rounded-full", colorClass)}
    />
  </div>
);

// --- Main App ---

export default function App() {
  const [state, setState] = useState<AppState>(loadState());
  const [activeTab, setActiveTab] = useState<'today' | 'challenges' | 'history'>('today');
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editValue, setEditValue] = useState('');
  const [isChallengeFormOpen, setIsChallengeFormOpen] = useState(false);
  const [selectedVariation, setSelectedVariation] = useState<PullUpVariation>('unassisted');

  useEffect(() => {
    saveState(state);
  }, [state]);

  const addReps = (amount: number) => {
    const today = getTodayStr();
    const newEntry: PullUpEntry = {
      id: crypto.randomUUID(),
      date: today,
      totalReps: amount,
      variation: selectedVariation,
    };
    setState(prev => ({
      ...prev,
      entries: [...prev.entries, newEntry]
    }));
  };

  const updateTodayTotal = (total: number) => {
    const today = getTodayStr();
    const otherEntries = state.entries.filter(e => e.date !== today);
    const newEntry: PullUpEntry = {
      id: crypto.randomUUID(),
      date: today,
      totalReps: total,
      variation: selectedVariation, // Default to current variation when adjusting
    };
    setState(prev => ({
      ...prev,
      entries: [...otherEntries, newEntry]
    }));
    setIsEditModalOpen(false);
  };

  const activeChallenge = state.challenges.find(c => c.status === 'active');
  const todayTotal = getTotalRepsForDate(state.entries, getTodayStr());
  const streak = calculateStreak(state.entries);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ahead': return 'text-green-600';
      case 'on-track': return 'text-blue-600';
      case 'behind': return 'text-amber-600';
      case 'significantly-behind': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const getStatusBg = (status: string) => {
    switch (status) {
      case 'ahead': return 'bg-green-100';
      case 'on-track': return 'bg-blue-100';
      case 'behind': return 'bg-amber-100';
      case 'significantly-behind': return 'bg-red-100';
      default: return 'bg-gray-100';
    }
  };

  const getMotivationalMessage = () => {
    if (todayTotal > 0) return "Nice work, keep going!";
    if (activeChallenge) {
      const progress = getChallengeProgress(activeChallenge, state.entries);
      if (progress.onTrackStatus === 'ahead') return "You're ahead of schedule, great job.";
      if (progress.onTrackStatus === 'behind' || progress.onTrackStatus === 'significantly-behind') 
        return "You're a bit behind—add a small extra set today.";
    }
    if (streak >= 30) return "30-day streak! You're a machine!";
    if (streak >= 7) return "One week streak! Keep the momentum!";
    return "Ready for your first set?";
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col pb-20 font-sans text-gray-900">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-4 py-4 sticky top-0 z-10">
        <div className="max-w-md mx-auto flex justify-between items-center">
          <h1 className="text-xl font-black text-gray-900 tracking-tight">PULL-UPS</h1>
          <div className="flex items-center gap-1.5 bg-orange-50 px-3 py-1.5 rounded-full text-orange-600 font-black shadow-sm border border-orange-100">
            <Flame size={18} fill="currentColor" />
            <span className="text-lg leading-none">{streak}</span>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-md mx-auto w-full p-4 overflow-x-hidden">
        <AnimatePresence mode="wait">
          {activeTab === 'today' && (
            <motion.div 
              key="today"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              {/* Today's Stats */}
              <div className="text-center py-12">
                <p className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-2">
                  {format(new Date(), 'EEEE, MMMM do')}
                </p>
                
                <div className="flex flex-col items-center justify-center">
                  <div className="flex items-baseline gap-2">
                    <span className="text-8xl font-black text-blue-600 tabular-nums">
                      {todayTotal}
                    </span>
                    {activeChallenge && (
                      <span className="text-3xl font-bold text-gray-300">
                        / {activeChallenge.targetDailyReps || Math.round((activeChallenge.targetTotalReps || 0) / activeChallenge.durationDays)}
                      </span>
                    )}
                  </div>
                  <div className="flex gap-4 mt-1">
                    {(['assisted', 'unassisted', 'weighted'] as PullUpVariation[]).map(v => {
                      const count = state.entries
                        .filter(e => e.date === getTodayStr() && e.variation === v)
                        .reduce((sum, e) => sum + e.totalReps, 0);
                      if (count === 0) return null;
                      return (
                        <div key={v} className="flex items-center gap-1 text-[10px] font-bold text-gray-400 uppercase">
                          <span className={cn(
                            "w-1.5 h-1.5 rounded-full",
                            v === 'assisted' ? "bg-amber-400" : v === 'weighted' ? "bg-purple-500" : "bg-blue-500"
                          )} />
                          {v[0]}: {count}
                        </div>
                      );
                    })}
                  </div>
                  <p className="text-gray-500 font-bold text-lg mt-2 uppercase tracking-tight">
                    {activeChallenge ? 'Reps toward goal' : 'Reps today'}
                  </p>
                </div>
                
                <button 
                  onClick={() => {
                    setEditValue(todayTotal.toString());
                    setIsEditModalOpen(true);
                  }}
                  className="mt-6 text-gray-400 text-xs font-bold flex items-center justify-center gap-1 mx-auto hover:text-blue-500 transition-colors"
                >
                  <Edit2 size={12} /> Adjust Total
                </button>
              </div>

              {/* Variation Selector & Big +1 Button */}
              <div className="space-y-4 max-w-xs mx-auto w-full">
                <VariationSelector selected={selectedVariation} onSelect={setSelectedVariation} />
                
                <button
                  onClick={() => addReps(1)}
                  className="w-full bg-blue-600 text-white py-8 rounded-3xl shadow-xl shadow-blue-200 active:scale-95 transition-all flex flex-col items-center justify-center group"
                >
                  <Plus size={48} className="mb-2 group-hover:scale-110 transition-transform" strokeWidth={3} />
                  <span className="text-2xl font-black uppercase tracking-tighter">Add {selectedVariation} Rep</span>
                </button>
              </div>

              {/* Active Challenge Card */}
              {activeChallenge && (
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 space-y-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-bold text-gray-800">{activeChallenge.name}</h3>
                      <p className="text-xs text-gray-500">
                        Day {getChallengeProgress(activeChallenge, state.entries).dayOfChallenge} of {activeChallenge.durationDays}
                      </p>
                    </div>
                    <div className={cn(
                      "px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider",
                      getStatusBg(getChallengeProgress(activeChallenge, state.entries).onTrackStatus),
                      getStatusColor(getChallengeProgress(activeChallenge, state.entries).onTrackStatus)
                    )}>
                      {getChallengeProgress(activeChallenge, state.entries).onTrackStatus.replace('-', ' ')}
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="font-medium text-gray-600">Progress</span>
                      <span className="font-bold">{Math.round(getChallengeProgress(activeChallenge, state.entries).completionPercent)}%</span>
                    </div>
                    <ProgressBar percent={getChallengeProgress(activeChallenge, state.entries).completionPercent} />
                    <div className="flex justify-between text-[10px] text-gray-400 font-bold uppercase">
                      <span>{getChallengeProgress(activeChallenge, state.entries).totalRepsSoFar} reps</span>
                      <span>Target: {activeChallenge.targetTotalReps || (activeChallenge.targetDailyReps! * activeChallenge.durationDays)}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Motivational Message */}
              <div className="text-center p-4">
                <p className="text-gray-600 italic font-medium">
                  "{getMotivationalMessage()}"
                </p>
              </div>
            </motion.div>
          )}

          {activeTab === 'challenges' && (
            <motion.div 
              key="challenges"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              <div className="flex justify-between items-center mb-2">
                <h2 className="text-lg font-bold">Your Challenges</h2>
                <button 
                  onClick={() => setIsChallengeFormOpen(true)}
                  className="bg-blue-600 text-white p-2 rounded-full shadow-lg hover:bg-blue-700 transition-colors"
                >
                  <Plus size={20} />
                </button>
              </div>

              {state.challenges.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-2xl border-2 border-dashed border-gray-200">
                  <Trophy size={48} className="mx-auto text-gray-300 mb-4" />
                  <p className="text-gray-500 font-medium">No challenges yet.</p>
                  <button 
                    onClick={() => setIsChallengeFormOpen(true)}
                    className="mt-4 text-blue-600 font-bold"
                  >
                    Create your first challenge
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {state.challenges.map(challenge => {
                    const progress = getChallengeProgress(challenge, state.entries);
                    return (
                      <div key={challenge.id} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 space-y-3">
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="font-bold text-gray-800">{challenge.name}</h3>
                            <p className="text-xs text-gray-500 line-clamp-1">{challenge.description}</p>
                          </div>
                          <span className={cn(
                            "text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-tighter",
                            challenge.status === 'active' ? "bg-green-100 text-green-700" :
                            challenge.status === 'completed' ? "bg-blue-100 text-blue-700" :
                            "bg-gray-100 text-gray-600"
                          )}>
                            {challenge.status}
                          </span>
                        </div>
                        
                        <div className="space-y-1">
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-gray-500">Completion</span>
                            <span className="font-bold">{Math.round(progress.completionPercent)}%</span>
                          </div>
                          <ProgressBar percent={progress.completionPercent} colorClass={challenge.status === 'active' ? "bg-green-500" : "bg-blue-500"} />
                        </div>

                        <div className="flex justify-between items-center pt-2">
                          <div className="text-[10px] text-gray-400 font-bold uppercase">
                            {progress.totalRepsSoFar} / {challenge.targetTotalReps || (challenge.targetDailyReps! * challenge.durationDays)} reps
                          </div>
                          <div className="flex gap-2">
                            {challenge.status === 'planned' && (
                              <button 
                                onClick={() => {
                                  setState(prev => ({
                                    ...prev,
                                    challenges: prev.challenges.map(c => ({
                                      ...c,
                                      status: c.id === challenge.id ? 'active' : (c.status === 'active' ? 'paused' : c.status)
                                    }))
                                  }));
                                }}
                                className="text-xs font-bold text-blue-600 hover:bg-blue-50 px-2 py-1 rounded"
                              >
                                Activate
                              </button>
                            )}
                            <button 
                              onClick={() => {
                                if (confirm('Are you sure you want to delete this challenge?')) {
                                  setState(prev => ({
                                    ...prev,
                                    challenges: prev.challenges.filter(c => c.id !== challenge.id)
                                  }));
                                }
                              }}
                              className="text-xs font-bold text-red-500 hover:bg-red-50 px-2 py-1 rounded"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'history' && (
            <motion.div 
              key="history"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              <div className="flex justify-between items-center">
                <h2 className="text-lg font-bold">Progress History</h2>
                <button 
                  onClick={() => {
                    const csvContent = "Date,Reps,Notes,ChallengeID\n"
                      + state.entries.map(e => `${e.date},${e.totalReps},"${e.notes || ''}",${e.challengeId || ''}`).join("\n");
                    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
                    const url = URL.createObjectURL(blob);
                    const link = document.createElement("a");
                    link.setAttribute("href", url);
                    link.setAttribute("download", `pullup_data_${getTodayStr()}.csv`);
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                  }}
                  className="text-blue-600 flex items-center gap-1 text-sm font-bold hover:bg-blue-50 px-3 py-1 rounded-full transition-colors"
                >
                  <Download size={16} /> Export CSV
                </button>
              </div>

              {/* Chart */}
              <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={[...state.entries]
                    .reduce((acc: any[], entry) => {
                      const existing = acc.find(a => a.date === entry.date);
                      if (existing) existing.reps += entry.totalReps;
                      else acc.push({ date: entry.date, reps: entry.totalReps });
                      return acc;
                    }, [])
                    .sort((a, b) => a.date.localeCompare(b.date))
                    .slice(-14)
                  }>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                    <XAxis 
                      dataKey="date" 
                      tickFormatter={(str) => format(parseISO(str), 'MMM d')}
                      fontSize={10}
                      tick={{ fill: '#9ca3af' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis 
                      fontSize={10}
                      tick={{ fill: '#9ca3af' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip 
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                      labelFormatter={(str) => format(parseISO(str), 'MMMM do')}
                    />
                    <Bar dataKey="reps" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Summary Stats */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">All-Time Total</p>
                  <p className="text-2xl font-black text-gray-800">
                    {state.entries.reduce((sum, e) => sum + e.totalReps, 0)}
                  </p>
                </div>
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
                  <p className="text-[10px] font-bold text-gray-400 uppercase">Avg Daily</p>
                  <p className="text-2xl font-black text-gray-800">
                    {state.entries.length > 0 
                      ? Math.round(state.entries.reduce((sum, e) => sum + e.totalReps, 0) / 
                        (differenceInDays(new Date(), parseISO(state.entries.sort((a,b) => a.date.localeCompare(b.date))[0].date)) + 1))
                      : 0
                    }
                  </p>
                </div>
              </div>

              {/* History List */}
              <div className="space-y-2">
                {(Array.from(new Set(state.entries.map(e => e.date))) as string[])
                  .sort((a: string, b: string) => b.localeCompare(a))
                  .slice(0, 30)
                  .map((date: string) => {
                    const dayEntries = state.entries.filter(e => e.date === date);
                    const total = dayEntries.reduce((sum, e) => sum + e.totalReps, 0);
                    const variations = Array.from(new Set(dayEntries.map(e => e.variation)));
                    
                    return (
                      <div 
                        key={date}
                        className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex justify-between items-center"
                      >
                        <div>
                          <p className="font-bold text-gray-800">{format(parseISO(date), 'MMM do, yyyy')}</p>
                          <div className="flex gap-2 mt-0.5">
                            {variations.map(v => (
                              <span key={v} className={cn(
                                "text-[8px] font-black uppercase px-1.5 py-0.5 rounded",
                                v === 'assisted' ? "bg-amber-100 text-amber-700" : 
                                v === 'weighted' ? "bg-purple-100 text-purple-700" : 
                                "bg-blue-50 text-blue-600"
                              )}>
                                {v}
                              </span>
                            ))}
                          </div>
                        </div>
                        <div className="text-xl font-black text-blue-600">
                          {total}
                        </div>
                      </div>
                    );
                  })
                }
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-4 pb-safe flex justify-around items-center z-20">
        <div className="max-w-md mx-auto w-full flex">
          <TabButton 
            active={activeTab === 'today'} 
            onClick={() => setActiveTab('today')} 
            icon={TrendingUp} 
            label="Today" 
          />
          <TabButton 
            active={activeTab === 'challenges'} 
            onClick={() => setActiveTab('challenges')} 
            icon={Trophy} 
            label="Challenges" 
          />
          <TabButton 
            active={activeTab === 'history'} 
            onClick={() => setActiveTab('history')} 
            icon={History} 
            label="History" 
          />
        </div>
      </nav>

      {/* Edit Modal */}
      <AnimatePresence>
        {isEditModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsEditModalOpen(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white w-full max-w-xs rounded-3xl p-6 shadow-2xl relative z-10"
            >
              <h3 className="text-lg font-bold mb-4">Edit Today's Total</h3>
              <input 
                type="number"
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                className="w-full bg-gray-100 border-none rounded-xl px-4 py-3 mb-4 text-2xl font-bold text-center outline-none focus:ring-2 focus:ring-blue-500"
                autoFocus
              />
              <div className="flex gap-2">
                <button 
                  onClick={() => setIsEditModalOpen(false)}
                  className="flex-1 py-3 font-bold text-gray-500 hover:bg-gray-50 rounded-xl"
                >
                  Cancel
                </button>
                <button 
                  onClick={() => updateTodayTotal(parseInt(editValue) || 0)}
                  className="flex-1 py-3 font-bold bg-blue-600 text-white rounded-xl shadow-lg shadow-blue-200"
                >
                  Save
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Challenge Form Modal */}
      <AnimatePresence>
        {isChallengeFormOpen && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsChallengeFormOpen(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl relative z-10 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold">New Challenge</h3>
                <button onClick={() => setIsChallengeFormOpen(false)} className="text-gray-400">
                  <Plus className="rotate-45" />
                </button>
              </div>

              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  const formData = new FormData(e.target as HTMLFormElement);
                  const duration = parseInt(formData.get('duration') as string);
                  const targetDaily = parseInt(formData.get('targetDaily') as string);
                  const name = formData.get('name') as string;
                  
                  const newChallenge: Challenge = {
                    id: crypto.randomUUID(),
                    name: name || '30 Day Challenge',
                    description: formData.get('description') as string || '',
                    startDate: getTodayStr(),
                    endDate: format(addDays(new Date(), duration - 1), 'yyyy-MM-dd'),
                    durationDays: duration,
                    targetDailyReps: targetDaily,
                    status: 'planned'
                  };

                  setState(prev => ({
                    ...prev,
                    challenges: [...prev.challenges, newChallenge]
                  }));
                  setIsChallengeFormOpen(false);
                }}
                className="space-y-4"
              >
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-400 uppercase">Challenge Name</label>
                  <input name="name" required placeholder="e.g. 30 Day Pull-Up Blast" className="w-full bg-gray-50 border-none rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-400 uppercase">Description</label>
                  <textarea name="description" placeholder="What's your goal?" className="w-full bg-gray-50 border-none rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500 h-20" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-400 uppercase">Duration (Days)</label>
                    <input name="duration" type="number" defaultValue={30} required className="w-full bg-gray-50 border-none rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-gray-400 uppercase">Daily Target</label>
                    <input name="targetDaily" type="number" defaultValue={10} required className="w-full bg-gray-50 border-none rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                </div>
                <button type="submit" className="w-full bg-blue-600 text-white py-4 rounded-2xl font-bold shadow-lg shadow-blue-200 mt-4">
                  Create Challenge
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* About Section (Footer Link) */}
      <footer className="p-8 text-center">
        <button 
          onClick={() => alert("Pull-Up Challenge Tracker v1.0\n\nThis is a local-only prototype. All your data is stored in your browser's local storage. Clearing your browser data will delete your progress.")}
          className="text-xs text-gray-400 hover:text-gray-600 underline"
        >
          About & Data Privacy
        </button>
      </footer>
    </div>
  );
}
