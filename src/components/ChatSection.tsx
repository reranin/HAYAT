import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { RefreshCw, Star, Sparkles, Users, Flower2, Archive, ChevronLeft, Heart, Briefcase, BookOpen, Coffee, HelpCircle, Send, Plus } from 'lucide-react';
import { Option, DiagnosticQuestion, categorizeIntentionAI } from '../services/geminiService';

const dimensionIcons: Record<string, any> = {
  relationships: <Users size={18} />,
  growth: <Flower2 size={18} />,
  essential: <Archive size={18} />,
  worship: <Sparkles size={18} />,
  work: <Briefcase size={18} />,
  rest: <Coffee size={18} />,
};

const defaultIcon = <HelpCircle size={18} />;

export interface Message {
  role: 'user' | 'assistant';
  content: string;
  encouragement?: string;
  warning?: string;
  quran?: string;
  hadith?: string;
  modern?: string;
  questions?: DiagnosticQuestion[];
  diagnosticAnalysis?: string; // Final analysis text
}

interface ChatSectionProps {
  messages: Message[];
  onCompleteDiagnostic: (answers: { question: string, answer: string, dimensionKey: string, score: number }[]) => void;
  onUpdateRadar: (dimensionKey: string, amount: number) => void;
  onDiscardDiagnostic: (msgIdx: number) => void;
  onRegenerateQuestion: (msgIdx: number, questionIdx: number, question: DiagnosticQuestion) => Promise<void>;
  isLoading: boolean;
}

export default function ChatSection({ messages, onCompleteDiagnostic, onUpdateRadar, onDiscardDiagnostic, onRegenerateQuestion, isLoading }: ChatSectionProps) {
  const [activeQuestionIdx, setActiveQuestionIdx] = useState<Record<number, number>>({});
  const [collectedAnswers, setCollectedAnswers] = useState<Record<number, any[]>>({});
  const [isRegenerating, setIsRegenerating] = useState<Record<number, boolean>>({});
  const [isCustomMode, setIsCustomMode] = useState<Record<number, boolean>>({});
  const [customValue, setCustomValue] = useState('');

  const handleRegenerate = async (msgIdx: number, qIdx: number, q: DiagnosticQuestion) => {
    setIsRegenerating(prev => ({ ...prev, [msgIdx]: true }));
    try {
      await onRegenerateQuestion(msgIdx, qIdx, q);
    } finally {
      setIsRegenerating(prev => ({ ...prev, [msgIdx]: false }));
    }
  };

  const handleSelectDiagnosticOption = (msgIdx: number, question: DiagnosticQuestion, optionText: string, score: number) => {
    const newAnswers = [...(collectedAnswers[msgIdx] || [])];
    newAnswers[activeQuestionIdx[msgIdx] || 0] = {
      question: question.text,
      answer: optionText,
      dimensionKey: question.dimensionKey,
      score: score
    };

    setCollectedAnswers(prev => ({ ...prev, [msgIdx]: newAnswers }));

    const nextIdx = (activeQuestionIdx[msgIdx] || 0) + 1;
    const totalQuestions = messages[msgIdx].questions?.length || 0;

    setIsCustomMode(prev => ({ ...prev, [msgIdx]: false }));
    setCustomValue('');

    if (nextIdx < totalQuestions) {
      setActiveQuestionIdx(prev => ({ ...prev, [msgIdx]: nextIdx }));
    } else {
      onCompleteDiagnostic(newAnswers);
    }
  };

  const handleCustomSubmit = (msgIdx: number, question: DiagnosticQuestion) => {
    if (!customValue.trim()) return;
    handleSelectDiagnosticOption(msgIdx, question, customValue, 3); // Assign balanced impact for custom answers
  };

  const handleSkipQuestion = (msgIdx: number) => {
    const nextIdx = (activeQuestionIdx[msgIdx] || 0) + 1;
    const totalQuestions = messages[msgIdx].questions?.length || 0;

    if (nextIdx < totalQuestions) {
      setActiveQuestionIdx(prev => ({ ...prev, [msgIdx]: nextIdx }));
    } else {
      // Trigger analysis if last question was skipped
      onCompleteDiagnostic(collectedAnswers[msgIdx] || []);
    }
  };

  const handleFinishEarly = (msgIdx: number) => {
    onCompleteDiagnostic(collectedAnswers[msgIdx] || []);
  };

  return (
    <div className="flex flex-col gap-10 w-full pb-10">
      <AnimatePresence mode="popLayout">
        {messages.map((msg, msgIdx) => (
          <div key={msgIdx} className="flex flex-col gap-8 w-full">
            {msg.role === 'user' ? (
              <div className="flex justify-end w-full">
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95, x: 20 }}
                  animate={{ opacity: 1, scale: 1, x: 0 }}
                  className="bg-primary text-white px-6 py-3 rounded-t-xl rounded-br-none rounded-bl-xl shadow-sm max-w-[80%]"
                >
                  <p className="text-lg">{msg.content}</p>
                </motion.div>
              </div>
            ) : (
              <div className="flex flex-col gap-8">
                {/* AI Text Content Card */}
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 min-w-[40px] rounded-full bg-primary-container flex items-center justify-center text-on-primary-container shadow-sm">
                    <Sparkles size={20} />
                  </div>
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-surface-container-lowest text-on-surface p-7 rounded-t-xl rounded-bl-none rounded-br-2xl shadow-[0_4px_24px_-4px_rgba(0,53,39,0.1)] border border-outline-variant/10 max-w-[95%] flex flex-col gap-6"
                  >
                    <p className="font-headline italic text-lg leading-relaxed text-primary border-b border-outline-variant/10 pb-5">
                      {msg.content}
                    </p>

                    <div className="flex flex-col gap-6">
                      {(msg.encouragement || msg.warning) && (
                        <div className="grid grid-cols-2 gap-4">
                          {msg.encouragement && (
                            <div className="flex flex-col gap-2 bg-primary/5 p-4 rounded-2xl border border-primary/10">
                              <span className="text-[9px] font-bold text-primary uppercase tracking-[0.2em]">فرصت (بشیر)</span>
                              <p className="text-xs text-on-surface-variant leading-relaxed">
                                {msg.encouragement}
                              </p>
                            </div>
                          )}
                          {msg.warning && (
                            <div className="flex flex-col gap-2 bg-error/5 p-4 rounded-2xl border border-error/10">
                              <span className="text-[9px] font-bold text-error uppercase tracking-[0.2em]">هشدار (نذیر)</span>
                              <p className="text-xs text-on-surface-variant leading-relaxed">
                                {msg.warning}
                              </p>
                            </div>
                          )}
                        </div>
                      )}

                      <div className="space-y-5 border-t border-outline-variant/5 pt-5">
                        {msg.quran && (
                          <div className="flex flex-col gap-2 relative pr-5 border-r-2 border-tertiary/20">
                            <span className="text-[10px] font-bold text-tertiary uppercase tracking-widest">آیه قرآنی</span>
                            <p className="text-sm text-on-surface-variant leading-relaxed font-body">
                              {msg.quran}
                            </p>
                          </div>
                        )}

                        {msg.hadith && (
                          <div className="flex flex-col gap-2 relative pr-5 border-r-2 border-primary/20">
                            <span className="text-[10px] font-bold text-primary opacity-60 uppercase tracking-widest">حدیث شریف</span>
                            <p className="text-sm text-on-surface-variant leading-relaxed font-body">
                              {msg.hadith}
                            </p>
                          </div>
                        )}

                        {msg.modern && (
                          <div className="flex flex-col gap-2 relative pr-5 border-r-2 border-outline-variant">
                            <span className="text-[10px] font-bold text-outline-variant uppercase tracking-widest">اندیشه مدرن</span>
                            <p className="text-sm text-on-surface-variant leading-relaxed font-body italic opacity-80">
                              {msg.modern}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                </div>

                {/* Behavioral Diagnostic Questionnaire Wizard */}
                {msg.questions && msg.questions.length > 0 && !msg.diagnosticAnalysis && (
                  <div className="mr-0 sm:mr-14 flex flex-col gap-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-1 h-10 bg-tertiary/20 rounded-full" />
                        <div>
                          <h3 className="text-base font-bold text-primary leading-tight">پرسشنامه تشخیصی رفتار</h3>
                          <p className="text-[10px] text-on-surface-variant opacity-60">سوال {(activeQuestionIdx[msgIdx] || 0) + 1} از {msg.questions.length}</p>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <div className="flex gap-1">
                          {msg.questions.map((_, i) => (
                            <div 
                              key={i} 
                              className={`h-1.5 rounded-full transition-all ${
                                i === (activeQuestionIdx[msgIdx] || 0) 
                                ? 'w-6 bg-primary' 
                                : i < (activeQuestionIdx[msgIdx] || 0) 
                                  ? 'w-2 bg-primary/40' 
                                  : 'w-2 bg-outline-variant/30'
                              }`} 
                            />
                          ))}
                        </div>
                        <button 
                          onClick={() => onDiscardDiagnostic(msgIdx)}
                          className="text-[8px] font-bold text-error/40 hover:text-error transition-colors uppercase tracking-tighter"
                        >
                          انصراف و حذف این گفتگو
                        </button>
                      </div>
                    </div>

                    <AnimatePresence mode="wait">
                      {msg.questions?.map((q, qIdx) => {
                        if (qIdx !== (activeQuestionIdx[msgIdx] || 0)) return null;
                        return (
                          <motion.div
                            key={q.id}
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="flex flex-col gap-5 p-6 rounded-[2rem] bg-surface-container-high/40 border border-outline-variant/10 shadow-sm"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                                {dimensionIcons[q.dimensionKey] || defaultIcon}
                              </div>
                              <span className="text-xs font-bold text-tertiary uppercase tracking-wider">{q.dimensionKey}</span>
                            </div>
                            
                            <h4 className="text-lg font-bold text-on-surface leading-snug">
                              {q.text}
                            </h4>

                            <div className="grid grid-cols-1 gap-3 mt-2">
                              {!isCustomMode[msgIdx] ? (
                                <>
                                  {q.options.map((opt, optIdx) => (
                                    <button
                                      key={optIdx}
                                      onClick={() => handleSelectDiagnosticOption(msgIdx, q, opt.text, opt.impactScore)}
                                      className="group flex items-center justify-between p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/30 hover:border-primary/40 hover:bg-primary/5 transition-all text-right"
                                    >
                                      <span className="text-sm font-medium text-on-surface-variant group-hover:text-primary transition-colors">
                                        {opt.text}
                                      </span>
                                      <ChevronLeft size={16} className="text-outline-variant group-hover:text-primary group-hover:translate-x-[-4px] transition-all" />
                                    </button>
                                  ))}
                                  <button
                                    onClick={() => setIsCustomMode(prev => ({ ...prev, [msgIdx]: true }))}
                                    className="group flex items-center justify-between p-4 rounded-2xl bg-surface-container-lowest border border-dashed border-outline-variant/40 hover:border-tertiary/40 hover:bg-tertiary/5 transition-all text-right"
                                  >
                                    <span className="text-sm font-medium text-on-surface-variant/60 group-hover:text-tertiary transition-colors">
                                      گزینه ۵: پاسخ شخصی من...
                                    </span>
                                    <Plus size={16} className="text-outline-variant group-hover:text-tertiary transition-all" />
                                  </button>
                                </>
                              ) : (
                                <motion.div 
                                  initial={{ opacity: 0, scale: 0.98 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  className="flex flex-col gap-3 p-4 rounded-2xl bg-tertiary/5 border border-tertiary/20"
                                >
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-[10px] font-bold text-tertiary uppercase">پاسخ شخصی شما</span>
                                    <button 
                                      onClick={() => setIsCustomMode(prev => ({ ...prev, [msgIdx]: false }))}
                                      className="text-on-surface-variant/40 hover:text-error transition-colors"
                                    >
                                      انصراف
                                    </button>
                                  </div>
                                  <div className="relative group">
                                    <input 
                                      autoFocus
                                      type="text"
                                      value={customValue}
                                      onChange={(e) => setCustomValue(e.target.value)}
                                      onKeyDown={(e) => e.key === 'Enter' && handleCustomSubmit(msgIdx, q)}
                                      placeholder="پاسخ خود را اینجا بنویسید..."
                                      className="w-full bg-surface-container-lowest border border-outline-variant/30 rounded-xl py-3 pr-4 pl-12 text-sm outline-none focus:ring-2 focus:ring-tertiary/20 transition-all font-body"
                                    />
                                    <button 
                                      onClick={() => handleCustomSubmit(msgIdx, q)}
                                      disabled={!customValue.trim()}
                                      className="absolute left-2 top-1/2 -translate-y-1/2 p-2 bg-tertiary text-white rounded-lg disabled:opacity-30 transition-all active:scale-90"
                                    >
                                      <Send size={14} />
                                    </button>
                                  </div>
                                </motion.div>
                              )}

                              {/* Recovery Actions */}
                              <div className="flex items-center gap-3 mt-2 border-t border-outline-variant/10 pt-4">
                                <button 
                                  onClick={() => handleSkipQuestion(msgIdx)}
                                  className="flex-1 text-[10px] font-bold text-on-surface-variant/60 hover:text-primary transition-colors uppercase tracking-widest text-center py-2 underline decoration-dotted underline-offset-4"
                                >
                                  رد کردن این سوال (بی‌ارتباط)
                                </button>
                                <button 
                                  onClick={() => handleRegenerate(msgIdx, qIdx, q)}
                                  disabled={isRegenerating[msgIdx]}
                                  className="flex-1 flex items-center justify-center gap-2 text-[10px] font-bold text-primary/60 hover:text-primary transition-colors uppercase tracking-widest text-center py-2"
                                >
                                  <RefreshCw size={12} className={isRegenerating[msgIdx] ? "animate-spin" : ""} />
                                  عوض کردن سوال
                                </button>
                                {(collectedAnswers[msgIdx]?.length || 0) > 0 && (
                                  <button 
                                    onClick={() => handleFinishEarly(msgIdx)}
                                    className="flex-1 text-[10px] font-bold text-tertiary/60 hover:text-tertiary transition-colors uppercase tracking-widest text-center py-2"
                                  >
                                    توقف و تحلیل نهایی
                                  </button>
                                )}
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </div>
                )}

                {/* Final Diagnostic Analysis */}
                {msg.diagnosticAnalysis && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mr-0 sm:mr-14 p-6 rounded-[2rem] bg-primary/5 border border-primary/10 shadow-sm flex flex-col gap-4"
                  >
                    <div className="flex items-center gap-3 border-b border-primary/10 pb-4">
                      <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-white shadow-lg shadow-primary/20">
                        <Sparkles size={20} />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-primary">تحلیل نیت نهایی</h3>
                        <p className="text-[10px] text-on-surface-variant opacity-60">نتیجه فرایند واکاوی رفتار</p>
                      </div>
                    </div>
                    <p className="text-sm text-on-surface leading-relaxed font-body whitespace-pre-wrap">
                      {msg.diagnosticAnalysis}
                    </p>
                  </motion.div>
                )}
              </div>
            )}
          </div>
        ))}

        {isLoading && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            className="flex items-center gap-3 mr-14 text-primary/40 text-sm font-bold animate-pulse"
          >
            <Sparkles size={16} className="animate-spin duration-3000" />
            در حال استخراج معنا از فعالیت شما...
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
