import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { TrendingUp, Calendar, Search, Sparkles, ArrowDownRight, ArrowUpRight, Minus, ArrowRight } from 'lucide-react';
import IntentionRadar, { RadarPoint } from './IntentionRadar';
import { analyzePeriodAI } from '../services/geminiService';
import { Message } from './ChatSection';

interface InsightSectionProps {
  dailyRadarData: Record<string, RadarPoint[]>;
  dailyMessages: Record<string, Message[]>;
  initialRadarData: RadarPoint[];
}

export default function InsightSection({ dailyRadarData, dailyMessages, initialRadarData }: InsightSectionProps) {
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<{ summary: string; trends: string; periodLabel: string } | null>(null);
  const [aggregateRadar, setAggregateRadar] = useState<RadarPoint[] | null>(null);

  const handleInsightQuery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim() || isLoading) return;

    setIsLoading(true);
    setAnalysisResult(null);

    // 1. Identify Dates to aggregate
    const now = new Date();
    let startDate = new Date();
    let label = "";

    const q = query.toLowerCase();
    if (q.includes('امروز') || q.includes('today')) {
      startDate = new Date(now);
      label = "امروز";
    } else if (q.includes('۳ روز') || q.includes('3 days')) {
      startDate.setDate(now.getDate() - 3);
      label = "۳ روز اخیر";
    } else if (q.includes('هفته') || q.includes('week')) {
      startDate.setDate(now.getDate() - 7);
      label = "هفته اخیر";
    } else if (q.includes('ماه') || q.includes('month')) {
      startDate.setMonth(now.getMonth() - 1);
      label = "ماه اخیر";
    } else {
      // Default fallback
      startDate.setDate(now.getDate() - 1);
      label = "دیروز تا امروز";
    }

    // 2. Aggregate Data
    const relevantDates: string[] = [];
    let tempDate = new Date(startDate);
    while (tempDate <= now) {
      relevantDates.push(tempDate.toDateString());
      tempDate.setDate(tempDate.getDate() + 1);
    }

    const allActivities: string[] = [];
    const radarSums: Record<string, number> = {};
    const radarCounts: Record<string, number> = {};

    relevantDates.forEach(dateStr => {
      // Messages
      const dayMessages = dailyMessages[dateStr] || [];
      dayMessages.forEach(m => {
        if (m.role === 'user') allActivities.push(m.content);
      });

      // Radar
      const dayRadar = dailyRadarData[dateStr] || [];
      dayRadar.forEach(point => {
        radarSums[point.key] = (radarSums[point.key] || 0) + point.A;
        radarCounts[point.key] = (radarCounts[point.key] || 0) + 1;
      });
    });

    const averagedRadar: RadarPoint[] = initialRadarData.map(p => {
      const avg = (radarSums[p.key] || 0) / (radarCounts[p.key] || 1);
      return { ...p, A: Math.round(avg) };
    });

    setAggregateRadar(averagedRadar);

    // 3. AI Analysis
    try {
      const gAverages: Record<string, number> = {};
      averagedRadar.forEach(p => gAverages[p.key] = p.A);
      
      const aiResult = await analyzePeriodAI(label, allActivities, gAverages);
      setAnalysisResult({
        summary: aiResult.summary,
        trends: aiResult.trends,
        periodLabel: label
      });
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full flex flex-col gap-12 min-h-screen">
      {/* Search/Query Bar */}
      <section className="sticky top-20 z-50 px-2">
        <form onSubmit={handleInsightQuery} className="relative group">
          <input 
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-surface-container-lowest border-2 border-outline-variant/10 rounded-3xl py-5 pr-14 pl-14 shadow-2xl text-on-surface focus:ring-4 focus:ring-primary/5 focus:border-primary/20 font-body placeholder:text-on-surface-variant/40 transition-all outline-none"
            placeholder="مثلاً: ۳ روز اخیر را تحلیل کن..."
            disabled={isLoading}
          />
          <Search 
            size={24} 
            className="absolute right-5 top-1/2 -translate-y-1/2 text-primary/40 group-focus-within:text-primary transition-colors" 
          />
          {isLoading ? (
            <motion.div 
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
              className="absolute left-5 top-1/2 -translate-y-1/2 text-primary"
            >
              <Sparkles size={24} />
            </motion.div>
          ) : (
            <button 
              type="submit"
              className="absolute left-4 top-1/2 -translate-y-1/2 p-2 bg-primary text-white rounded-2xl hover:scale-105 active:scale-95 transition-all shadow-lg shadow-primary/20"
            >
              <ArrowRight size={20} />
            </button>
          )}
        </form>
      </section>

      <AnimatePresence mode="wait">
        {!analysisResult && !isLoading && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center py-20 text-center gap-6"
          >
            <div className="w-20 h-20 rounded-full bg-surface-container-high flex items-center justify-center text-primary/20">
              <TrendingUp size={48} />
            </div>
            <div className="flex flex-col gap-2">
              <h3 className="text-xl font-headline italic text-primary">بینش‌های تاریخی</h3>
              <p className="text-sm text-on-surface-variant max-w-xs leading-relaxed opacity-60">
                با تحلیل بازه‌های زمانی مختلف، مسیر پیشرفت نیت خود را واکاوی کنید. تراز قدرت شما در طول زمان چه می‌گوید؟
              </p>
            </div>
            
            <div className="flex flex-wrap justify-center gap-3 mt-4">
              {['امروز من را تحلیل کن', '۳ روز اخیر را تحلیل کن', 'هفته اخیر را تحلیل کن'].map((btn, i) => (
                <button
                  key={i}
                  onClick={() => { setQuery(btn); /* Logic to trigger form would be better but let's keep it simple */ }}
                  className="px-4 py-2 rounded-full border border-outline-variant/20 text-[10px] font-bold text-primary/60 hover:bg-primary hover:text-white transition-all"
                >
                  {btn}
                </button>
              ))}
            </div>
          </motion.div>
        )}

        {analysisResult && (
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col gap-12 pb-24"
          >
            {/* Aggregate Dashboard Header */}
            <div className="flex flex-col gap-2 items-center text-center">
              <span className="text-[10px] font-bold text-primary px-3 py-1 bg-primary/10 rounded-full uppercase tracking-widest">
                تحلیل تجمیعی: {analysisResult.periodLabel}
              </span>
              <h2 className="text-3xl font-headline italic text-primary">تراز قدرت تجمیعی (Aggregate Radar)</h2>
            </div>

            {/* Main Charts */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
              <div className="w-full">
                <IntentionRadar data={aggregateRadar || []} />
              </div>
              
              <div className="flex flex-col gap-6">
                <div className="bg-surface-container-lowest p-8 rounded-[2.5rem] border border-outline-variant/10 shadow-sm flex flex-col gap-4">
                  <div className="flex items-center gap-3 border-b border-outline-variant/5 pb-4">
                    <TrendingUp size={24} className="text-primary" />
                    <h4 className="font-bold text-lg text-primary">روند حرکت (Trend Analysis)</h4>
                  </div>
                  <p className="text-sm text-on-surface-variant leading-relaxed font-body">
                    {analysisResult.trends}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  {[
                    { label: 'پایداری', val: '۸۴٪', icon: <Minus size={14} />, color: 'text-primary' },
                    { label: 'رشد نیت', val: '+۱۲٪', icon: <ArrowUpRight size={14} />, color: 'text-tertiary' },
                    { label: 'غفلت', val: '-۵٪', icon: <ArrowDownRight size={14} />, color: 'text-error' },
                  ].map((stat, i) => (
                    <div key={i} className="bg-surface-container-low p-4 rounded-2xl border border-outline-variant/10 flex flex-col items-center gap-1">
                      <span className="text-[8px] font-bold text-on-surface-variant/40 uppercase tracking-tighter">{stat.label}</span>
                      <div className={`flex items-center gap-1 font-bold ${stat.color}`}>
                        {stat.icon}
                        <span className="text-base">{stat.val}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* The High Council Verdict */}
            <div className="flex flex-col gap-6">
              <div className="flex items-center gap-4">
                <div className="h-px flex-1 bg-gradient-to-r from-transparent to-outline-variant/20" />
                <div className="flex items-center gap-2">
                  <Sparkles size={20} className="text-primary" />
                  <span className="text-xs font-bold text-primary uppercase tracking-[0.3em]">شورای عالی واکاوی</span>
                </div>
                <div className="h-px flex-1 bg-gradient-to-l from-transparent to-outline-variant/20" />
              </div>

              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="bg-primary/5 p-10 rounded-[3rem] border border-primary/10 shadow-xl relative overflow-hidden"
              >
                <div className="absolute top-0 left-0 w-24 h-24 bg-primary/5 rounded-br-full -translate-x-12 -translate-y-12" />
                <p className="text-lg text-on-surface leading-loose font-body whitespace-pre-wrap italic">
                  {analysisResult.summary}
                </p>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
