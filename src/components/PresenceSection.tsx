import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, CheckCircle2, Circle, Plus, Trash2, Rocket, Brain, Footprints, RefreshCw, Check } from 'lucide-react';
import { suggestRoutineAI, regenerateRoutineTaskAI } from '../services/geminiService';

export interface RoutineTask {
  id: string;
  text: string;
  dimensionKey: string;
  timeOfDay: string; // Dawn, Morning, Noon, Afternoon, Night
  completed: boolean;
}

export interface RoutinePlan {
  id: string;
  goal: string;
  rationale: string;
  frequency: 'daily' | 'weekly' | 'monthly';
  tasks: RoutineTask[];
}

interface PresenceSectionProps {
  activePlans: RoutinePlan[];
  onAddPlan: (plan: RoutinePlan) => void;
  onUpdateTask: (planId: string, taskId: string, completed: boolean) => void;
  onRemovePlan: (planId: string) => void;
}

export default function PresenceSection({ activePlans, onAddPlan, onUpdateTask, onRemovePlan }: PresenceSectionProps) {
  const [goalInput, setGoalInput] = useState('');
  const [frequency, setFrequency] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [isLoading, setIsLoading] = useState(false);
  const [suggestion, setSuggestion] = useState<{ rationale: string; tasks: { text: string; dimensionKey: string; timeOfDay: string; approved?: boolean }[] } | null>(null);
  const [refreshingIdx, setRefreshingIdx] = useState<number | null>(null);

  const dayPartsOrder = ["بامداد", "صبح", "ظهر", "عصر", "شب"];

  const handleFetchSuggestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalInput.trim() || isLoading) return;

    setIsLoading(true);
    setSuggestion(null);
    try {
      const res = await suggestRoutineAI(goalInput);
      setSuggestion(res);
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegenerateTask = async (idx: number) => {
    if (!suggestion || refreshingIdx !== null) return;
    
    setRefreshingIdx(idx);
    try {
      const newTask = await regenerateRoutineTaskAI(goalInput, suggestion.tasks[idx].text);
      const newTasks = [...suggestion.tasks];
      newTasks[idx] = { ...newTask, approved: false };
      setSuggestion({ ...suggestion, tasks: newTasks });
    } catch (error) {
      console.error(error);
    } finally {
      setRefreshingIdx(null);
    }
  };

  const handleApproveTask = (idx: number) => {
    if (!suggestion) return;
    const newTasks = [...suggestion.tasks];
    newTasks[idx] = { ...newTasks[idx], approved: !newTasks[idx].approved };
    setSuggestion({ ...suggestion, tasks: newTasks });
  };

  const handleConfirmPlan = () => {
    if (!suggestion) return;

    const approvedTasks = suggestion.tasks.filter(t => t.approved);
    if (approvedTasks.length === 0) return;

    const newPlan: RoutinePlan = {
      id: Date.now().toString(),
      goal: goalInput,
      rationale: suggestion.rationale,
      frequency,
      tasks: approvedTasks.map((t, idx) => ({
        id: idx.toString(),
        text: t.text,
        dimensionKey: t.dimensionKey,
        timeOfDay: t.timeOfDay,
        completed: false
      }))
    };

    onAddPlan(newPlan);
    setSuggestion(null);
    setGoalInput('');
  };

  return (
    <div className="w-full flex flex-col gap-12 pb-32">
      {/* Header Info */}
      <section className="text-center flex flex-col gap-2">
        <h2 className="text-3xl font-headline italic text-primary">حضور در عمل</h2>
        <p className="text-xs text-on-surface-variant/60 font-body leading-relaxed max-w-sm mx-auto">
          جایی برای تبدیل نیت به تغییر. با گام‌های کوچک و اثر مرکب، مسیر جدیدی برای خود ترسیم کنید.
        </p>
      </section>

      {/* Input Area */}
      <section className="bg-surface-container-low p-8 rounded-[2.5rem] border border-outline-variant/10 shadow-sm flex flex-col gap-6">
        <div className="flex flex-col gap-4">
          <label className="text-[10px] font-bold text-primary uppercase tracking-widest mr-2">بازه تکرار روتین:</label>
          <div className="flex gap-2">
            {(['daily', 'weekly', 'monthly'] as const).map(f => (
              <button
                key={f}
                onClick={() => setFrequency(f)}
                className={`flex-1 py-2 rounded-xl text-[10px] font-bold uppercase transition-all border ${
                  frequency === f 
                    ? 'bg-primary text-white border-primary shadow-md' 
                    : 'bg-surface-container-lowest text-primary/40 border-outline-variant/10 hover:border-primary/20'
                }`}
              >
                {f === 'daily' ? 'روزانه' : f === 'weekly' ? 'هفتگی' : 'ماهانه'}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleFetchSuggestion} className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <label className="text-[10px] font-bold text-primary uppercase tracking-widest mr-2">هدف تغییر شما چیست؟</label>
            <div className="relative">
              <input 
                type="text"
                value={goalInput}
                onChange={(e) => setGoalInput(e.target.value)}
                placeholder="مثلاً: بیدار شدن برای نماز صبح یا ورزش هفتگی..."
                className="w-full bg-surface-container-lowest border-2 border-outline-variant/10 rounded-2xl py-4 pr-12 pl-4 text-on-surface font-body outline-none focus:border-primary/20 transition-all"
              />
              <Brain size={20} className="absolute right-4 top-1/2 -translate-y-1/2 text-primary/40" />
            </div>
          </div>
          
          <button 
            type="submit"
            disabled={isLoading || !goalInput.trim()}
            className="bg-primary text-white py-4 rounded-2xl font-bold text-sm shadow-lg shadow-primary/20 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}><Sparkles size={18} /></motion.div>
            ) : (
              <Rocket size={18} />
            )}
            واکاوی مسیر تغییر
          </button>
        </form>

        <AnimatePresence>
          {suggestion && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="mt-8 pt-8 border-t border-outline-variant/5 flex flex-col gap-6"
            >
              <div className="bg-primary/5 p-6 rounded-2xl border border-primary/10">
                <p className="text-sm text-on-surface leading-loose font-body italic">
                  {suggestion.rationale}
                </p>
              </div>

              <div className="flex flex-col gap-3">
                <p className="text-[10px] font-bold text-primary/40 uppercase tracking-widest mr-2">تسک‌های پیشنهادی معمار نیت (مواردی که می‌پسندید را تایید کنید):</p>
                {suggestion.tasks.map((task, i) => (
                  <div key={i} className={`flex items-center gap-3 p-4 rounded-xl border transition-all ${task.approved ? 'bg-primary/10 border-primary/20' : 'bg-surface-container-lowest border-outline-variant/5'}`}>
                    <button 
                      onClick={() => handleApproveTask(i)}
                      className={`p-2 rounded-lg transition-all ${task.approved ? 'bg-primary text-white shadow-md' : 'bg-surface-container-low text-primary/20 hover:text-primary/40'}`}
                    >
                      <Check size={16} />
                    </button>
                    
                    <div className="flex flex-col text-right">
                      <span className={`text-xs font-medium transition-all ${task.approved ? 'text-primary' : 'text-on-surface'}`}>
                        {task.text}
                      </span>
                      <span className="text-[9px] text-primary/40 font-bold uppercase tracking-tighter mt-0.5">
                        بازه زمانی: {task.timeOfDay}
                      </span>
                    </div>

                    <button 
                      onClick={() => handleRegenerateTask(i)}
                      disabled={refreshingIdx !== null}
                      className="p-2 text-primary/40 hover:text-primary hover:bg-primary/5 rounded-lg transition-all disabled:opacity-30"
                      title="پیشنهاد جایگزین"
                    >
                      <motion.div animate={refreshingIdx === i ? { rotate: 360 } : {}}>
                        <RefreshCw size={16} />
                      </motion.div>
                    </button>
                  </div>
                ))}
              </div>

              <button 
                onClick={handleConfirmPlan}
                disabled={!suggestion.tasks.some(t => t.approved)}
                className="w-full bg-tertiary text-on-tertiary py-3 rounded-xl font-bold text-xs hover:bg-tertiary/90 transition-all disabled:opacity-50"
              >
                تایید موارد انتخاب شده و شروع تغییر
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* Active Plans List */}
      <section className="flex flex-col gap-6">
        <div className="flex items-center gap-3 border-b border-outline-variant/10 pb-4">
          <Sparkles size={20} className="text-primary" />
          <h3 className="text-lg font-headline italic text-primary">روتین‌های فعال شما</h3>
        </div>

        {activePlans.length === 0 ? (
          <div className="text-center py-20 opacity-30">
            <p className="text-sm font-body italic">هنوز روتینی برای تغییر نیت ثبت نشده است.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-8">
            {activePlans.map(plan => (
              <div key={plan.id} className="bg-surface-container-lowest p-8 rounded-[2rem] border border-outline-variant/10 shadow-sm flex flex-col gap-6 relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-bl-full -translate-y-8 translate-x-8 -z-10" />
                
                <div className="flex justify-between items-start">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                       <h4 className="font-bold text-lg text-primary">{plan.goal}</h4>
                       <span className="px-2 py-0.5 rounded-md bg-primary/10 text-primary text-[8px] font-bold uppercase">
                         {plan.frequency === 'daily' ? 'روزانه' : plan.frequency === 'weekly' ? 'هفتگی' : 'ماهانه'}
                       </span>
                    </div>
                    <p className="text-[10px] text-on-surface-variant/60 font-body line-clamp-2 max-w-sm">{plan.rationale}</p>
                  </div>
                  <button 
                    onClick={() => onRemovePlan(plan.id)}
                    className="p-2 text-error/40 hover:text-error hover:bg-error/5 rounded-full transition-all"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>

                <div className="flex flex-col gap-8">
                  {dayPartsOrder.map(part => {
                    const partTasks = plan.tasks.filter(t => t.timeOfDay === part);
                    if (partTasks.length === 0) return null;

                    return (
                      <div key={part} className="flex flex-col gap-3">
                        <div className="flex items-center gap-2 opacity-40">
                          <div className="h-[1px] flex-1 bg-primary/20" />
                          <span className="text-[9px] font-bold uppercase tracking-widest text-primary">{part}</span>
                          <div className="h-[1px] flex-1 bg-primary/20" />
                        </div>
                        
                        {partTasks.map(task => (
                          <button 
                            key={task.id}
                            onClick={() => onUpdateTask(plan.id, task.id, !task.completed)}
                            className={`flex items-center gap-4 p-4 rounded-2xl transition-all border ${
                              task.completed 
                                ? 'bg-primary/5 border-primary/20 text-primary opacity-60' 
                                : 'bg-surface-container-low border-transparent text-on-surface hover:border-outline-variant/20'
                            }`}
                          >
                            {task.completed ? <CheckCircle2 size={22} /> : <Circle size={22} className="text-primary/20" />}
                            <span className={`text-sm font-medium flex-1 text-right ${task.completed ? 'line-through' : ''}`}>
                              {task.text}
                            </span>
                          </button>
                        ))}
                      </div>
                    );
                  })}
                </div>

                {/* Progress bar */}
                <div className="w-full bg-surface-container-high h-1.5 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${(plan.tasks.filter(t => t.completed).length / plan.tasks.length) * 100}%` }}
                    className="h-full bg-primary"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
