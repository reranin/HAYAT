import { useState, useRef, useEffect } from 'react';
import { Header } from './components/Navigation';
import IntentionRadar, { RadarPoint } from './components/IntentionRadar';
import ChatSection, { Message } from './components/ChatSection';
import InsightSection from './components/InsightSection';
import PresenceSection, { RoutinePlan } from './components/PresenceSection';
import { PenLine, ArrowRight, ChevronRight, ChevronLeft, Castle } from 'lucide-react';
import { getIntentionAI, analyzeFinalQuestionnaireAI, regenerateQuestionAI, Option } from './services/geminiService';
import { DiagnosticQuestion } from './services/geminiService';
import Toast from './components/Toast';

const initialRadarData: RadarPoint[] = [
  { subject: 'عبادات', A: 0, fullMark: 100, key: 'worship' },
  { subject: 'کار و تولید', A: 0, fullMark: 100, key: 'work' },
  { subject: 'رشد', A: 0, fullMark: 100, key: 'growth' },
  { subject: 'امور ضروری', A: 0, fullMark: 100, key: 'essential' },
  { subject: 'روابط', A: 0, fullMark: 100, key: 'relationships' },
  { subject: 'استراحت', A: 0, fullMark: 100, key: 'rest' },
];

const formatPersianDate = (date: Date) => {
  return new Intl.DateTimeFormat('fa-IR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(date);
};

export default function App() {
  const [currentView, setCurrentView] = useState('lab');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [dailyRadarData, setDailyRadarData] = useState<Record<string, RadarPoint[]>>({});
  const [dailyMessages, setDailyMessages] = useState<Record<string, Message[]>>({});
  const [activePlans, setActivePlans] = useState<RoutinePlan[]>([]);
  
  const dateKey = currentDate.toDateString();
  const messages = dailyMessages[dateKey] || [];
  const radarData = dailyRadarData[dateKey] || initialRadarData;

  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info'; id: number } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading]);

  const changeDate = (days: number) => {
    const nextDate = new Date(currentDate);
    nextDate.setDate(currentDate.getDate() + days);
    setCurrentDate(nextDate);
  };

  const handleSend = async () => {
    if (!inputValue.trim() || isLoading) return;

    const userText = inputValue;
    setInputValue('');
    setIsLoading(true);

    const newMessages: Message[] = [...messages, { role: 'user', content: userText }];
    setDailyMessages(prev => ({ ...prev, [dateKey]: newMessages }));

    try {
      const aiResponse = await getIntentionAI(userText);
      setDailyMessages(prev => ({ 
        ...prev, 
        [dateKey]: [...newMessages, { 
          role: 'assistant', 
          content: aiResponse.response, 
          encouragement: aiResponse.encouragement,
          warning: aiResponse.warning,
          quran: aiResponse.quran,
          hadith: aiResponse.hadith,
          modern: aiResponse.modern,
          questions: aiResponse.questions 
        }]
      }));
    } catch (error) {
      console.error(error);
      setDailyMessages(prev => ({ 
        ...prev, 
        [dateKey]: [...newMessages, { 
          role: 'assistant', 
          content: 'متأسفانه مشکلی در ارتباط با هوش مصنوعی پیش آمد.' 
        }]
      }));
    } finally {
      setIsLoading(false);
    }
  };

  const handleCompleteDiagnostic = async (answers: { question: string, answer: string, dimensionKey: string, score: number }[]) => {
    setIsLoading(true);
    const msgs = dailyMessages[dateKey] || [];
    const lastUserMsg = [...msgs].reverse().find(m => m.role === 'user')?.content || "";

    try {
      const analysis = await analyzeFinalQuestionnaireAI(lastUserMsg, answers);
      
      // Update Radar
      setDailyRadarData(prev => {
        const currentPoints = prev[dateKey] || initialRadarData;
        const updatedPoints = currentPoints.map(point => {
          const adj = (analysis.radarAdjustment as any)[point.key] || 0;
          return { ...point, A: Math.max(0, Math.min(100, point.A + adj)) };
        });
        return { ...prev, [dateKey]: updatedPoints };
      });

      // Update Messages with final analysis
      setDailyMessages(prev => {
        const dayMsgs = [...(prev[dateKey] || [])];
        if (dayMsgs.length > 0) {
          // Find the related assistant message to append analysis to it
          const lastAssistantIdx = [...dayMsgs].reverse().findIndex(m => m.role === 'assistant');
          if (lastAssistantIdx !== -1) {
            const idx = dayMsgs.length - 1 - lastAssistantIdx;
            dayMsgs[idx] = { ...dayMsgs[idx], diagnosticAnalysis: analysis.summary };
          }
        }
        return { ...prev, [dateKey]: dayMsgs };
      });

      setToast({ message: "تحلیل رفتاری تکمیل و تراز قدرت به‌روز شد", type: 'success', id: Date.now() });
      setTimeout(() => setToast(null), 3000);
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateRadar = (dimensionKey: string, amount: number) => {
    setDailyRadarData(prev => {
      const currentPoints = prev[dateKey] || initialRadarData;
      const updatedPoints = currentPoints.map(item => {
        if (item.key === dimensionKey) {
          const newValue = Math.max(0, Math.min(100, item.A + amount));
          return { ...item, A: newValue };
        }
        return item;
      });
      return { ...prev, [dateKey]: updatedPoints };
    });
  };

  const handleDiscardDiagnostic = (msgIdx: number) => {
    setDailyMessages(prev => {
      const dayMsgs = [...(prev[dateKey] || [])];
      // Remove the assistant message and the preceding user message
      if (msgIdx > 0 && dayMsgs[msgIdx]?.role === 'assistant') {
        dayMsgs.splice(msgIdx - 1, 2);
      } else {
        dayMsgs.splice(msgIdx, 1);
      }
      return { ...prev, [dateKey]: dayMsgs };
    });
    setToast({ message: "گفتگو حذف شد. می‌توانید دوباره شروع کنید.", type: 'info', id: Date.now() });
    setTimeout(() => setToast(null), 3000);
  };

  const handleRegenerateQuestion = async (msgIdx: number, qIdx: number, q: DiagnosticQuestion) => {
    const msgs = dailyMessages[dateKey] || [];
    const lastUserMsg = [...msgs].slice(0, msgIdx).reverse().find(m => m.role === 'user')?.content || "";
    
    try {
      const newQuestion = await regenerateQuestionAI(lastUserMsg, q.dimensionKey, q.text);
      
      setDailyMessages(prev => {
        const dayMsgs = [...(prev[dateKey] || [])];
        const assistantMsg = dayMsgs[msgIdx];
        if (assistantMsg && assistantMsg.questions) {
          const newQuestions = [...assistantMsg.questions];
          newQuestions[qIdx] = { ...newQuestion, id: q.id };
          dayMsgs[msgIdx] = { ...assistantMsg, questions: newQuestions };
        }
        return { ...prev, [dateKey]: dayMsgs };
      });

      setToast({ message: "سوال جدید جایگزین شد", type: 'info', id: Date.now() });
      setTimeout(() => setToast(null), 2000);
    } catch (error) {
      console.error(error);
      setToast({ message: "خطا در جایگزینی سوال", type: 'info', id: Date.now() });
      setTimeout(() => setToast(null), 3000);
    }
  };

  const handleAddPlan = (plan: RoutinePlan) => {
    setActivePlans(prev => [...prev, plan]);
    setToast({ message: "روتین جدید با موفقیت اضافه شد", type: 'success', id: Date.now() });
    setTimeout(() => setToast(null), 3000);
  };

  const handleUpdateTask = (planId: string, taskId: string, completed: boolean) => {
    setActivePlans(prev => prev.map(plan => {
      if (plan.id === planId) {
        return {
          ...plan,
          tasks: plan.tasks.map(t => t.id === taskId ? { ...t, completed } : t)
        };
      }
      return plan;
    }));
  };

  const handleRemovePlan = (planId: string) => {
    setActivePlans(prev => prev.filter(p => p.id !== planId));
  };

  return (
    <div className="min-h-screen bg-surface flex flex-col items-center">
      <Header currentView={currentView} setView={setCurrentView} />
      
      <main className="w-full max-w-2xl px-6 pt-24 pb-48 flex flex-col gap-12">
        {currentView === 'lab' ? (
          <>
            {/* Intention Lab Title */}
            <section className="text-center">
              <h2 className="text-4xl font-headline italic text-primary mb-4">آزمایشگاه نیت</h2>
              <div className="flex flex-col gap-2 items-center">
                <div className="flex items-center gap-4 bg-surface-container-low px-4 py-2 rounded-full border border-outline-variant/10 shadow-sm">
                  <button 
                    onClick={() => changeDate(1)} 
                    className="text-primary/40 hover:text-primary transition-colors p-1"
                    title="روز بعد"
                  >
                    <ChevronRight size={20} />
                  </button>
                  
                  <div className="flex flex-col items-center min-w-[150px]">
                    <p className="text-primary font-bold text-sm">
                      {currentDate.toDateString() === new Date().toDateString() ? 'امروز' : formatPersianDate(currentDate)}
                    </p>
                    {currentDate.toDateString() !== new Date().toDateString() && (
                      <p className="text-[10px] text-primary/40 font-medium">
                        {formatPersianDate(currentDate)}
                      </p>
                    )}
                  </div>

                  <button 
                    onClick={() => changeDate(-1)} 
                    className="text-primary/40 hover:text-primary transition-colors p-1"
                    title="روز قبل"
                  >
                    <ChevronLeft size={20} />
                  </button>
                </div>
                
                <p className="text-on-surface-variant font-body tracking-widest opacity-40 uppercase text-[8px] font-bold mt-1">
                  Intention Lab • Alchemy of Purpose
                </p>
              </div>
            </section>

            {/* Radar Chart */}
            <section className="w-full">
              <IntentionRadar data={radarData} />
            </section>

            {/* Chat Area */}
            <section className="w-full">
              {messages.length === 0 ? (
                <div className="text-center py-12 opacity-40">
                  <p className="font-headline italic text-lg">با ثبت فعالیتی شروع کنید...</p>
                </div>
              ) : (
                <ChatSection 
                  messages={messages} 
                  onCompleteDiagnostic={handleCompleteDiagnostic}
                  onUpdateRadar={handleUpdateRadar}
                  onDiscardDiagnostic={handleDiscardDiagnostic}
                  onRegenerateQuestion={handleRegenerateQuestion}
                  isLoading={isLoading}
                />
              )}
              <div ref={scrollRef} />
            </section>
          </>
        ) : currentView === 'insights' ? (
          <InsightSection 
            dailyRadarData={dailyRadarData}
            dailyMessages={dailyMessages}
            initialRadarData={initialRadarData}
          />
        ) : currentView === 'presence' ? (
          <PresenceSection 
            activePlans={activePlans}
            onAddPlan={handleAddPlan}
            onUpdateTask={handleUpdateTask}
            onRemovePlan={handleRemovePlan}
          />
        ) : (
          <div className="flex flex-col items-center justify-center py-20 opacity-20 text-center">
            <Castle size={64} className="mb-4" />
            <h3 className="text-2xl font-headline italic">بخش خلوت‌گاه به‌زودی...</h3>
          </div>
        )}
      </main>

      {/* Fixed Input Section - Only in Lab */}
      {currentView === 'lab' && (
        <div className="fixed bottom-28 left-0 w-full px-6 z-40">
          <form 
            onSubmit={(e) => { e.preventDefault(); handleSend(); }}
            className="max-w-2xl mx-auto relative group"
          >
            <input 
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              className="w-full bg-surface-container-lowest border-none rounded-full py-4 pr-14 pl-14 shadow-xl text-on-surface focus:ring-2 focus:ring-tertiary/20 font-body placeholder:text-on-surface-variant/40 transition-all outline-none"
              placeholder="فعالیت دیگری را ثبت کنید..."
              disabled={isLoading}
            />
            <PenLine 
              size={24} 
              className="absolute right-5 top-1/2 -translate-y-1/2 text-primary/60 group-focus-within:text-primary transition-colors" 
            />
            <button 
              type="submit"
              disabled={isLoading}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 w-11 h-11 bg-primary rounded-full flex items-center justify-center text-white shadow-lg shadow-primary/20 hover:scale-105 active:scale-95 transition-all disabled:opacity-50 disabled:scale-100"
            >
              <ArrowRight size={20} />
            </button>
          </form>
        </div>
      )}

      {toast && <Toast isVisible={!!toast} message={toast.message} type={toast.type} />}
    </div>
  );
}
