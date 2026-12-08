import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  BookOpen,
  Check,
  Copy,
  HeartHandshake,
  Loader2,
  Printer,
  ShieldAlert,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { AppLanguage, DiseaseAwarenessResult } from '../../types';
import { postJsonApi } from '../../services/apiClient';
import { UI_COPY } from '../../i18n';
import { formatClientErrorMessage } from '../../utils/validation';

interface DiseaseAwarenessViewProps {
  language: AppLanguage;
}

const QUICK_TOPICS: Record<AppLanguage, string[]> = {
  en: [
    'Dengue Fever',
    'Type 2 Diabetes',
    'Hypertension (High BP)',
    'Tuberculosis (TB)',
    'Seasonal Asthma',
    'Viral Fever & Flu',
    'Malaria Prevention',
    'Thyroid Health',
  ],
  hi: [
    'डेंगू बुखार',
    'मधुमेह (शुगर)',
    'उच्च रक्तचाप (High BP)',
    'टीबी (तपेदिक)',
    'अस्थमा (दमा)',
    'वायरल बुखार और फ्लू',
    'मलेरिया से बचाव',
    'थायरॉइड जागरूकता',
  ],
};

function getAwarenessCacheKey(lang: AppLanguage): string {
  return `medimate_awareness_cache_v1_${lang}`;
}

function loadCachedAwarenessGuide(lang: AppLanguage): DiseaseAwarenessResult | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(getAwarenessCacheKey(lang));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DiseaseAwarenessResult;
    return parsed?.conditionName ? parsed : null;
  } catch {
    return null;
  }
}

export const DiseaseAwarenessView: React.FC<DiseaseAwarenessViewProps> = ({ language }) => {
  const copy = UI_COPY[language].awareness;

  const [topic, setTopic] = useState('');
  const [audience, setAudience] = useState<'patient' | 'family' | 'community'>('family');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [guide, setGuide] = useState<DiseaseAwarenessResult | null>(() =>
    loadCachedAwarenessGuide(language)
  );
  const [copied, setCopied] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    setGuide(loadCachedAwarenessGuide(language));
    setErrorMsg(null);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  }, [language]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    const trimmed = topic.trim();
    if (trimmed.length < 2) {
      setErrorMsg(
        language === 'hi'
          ? 'कृपया बीमारी या स्वास्थ्य विषय का नाम लिखें।'
          : 'Please enter a disease or health topic.'
      );
      return;
    }

    setErrorMsg(null);
    setIsLoading(true);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }

    try {
      const result = await postJsonApi<DiseaseAwarenessResult>('/api/awareness/generate', {
        topic: trimmed,
        audience,
        language,
      });
      setGuide(result);
      try {
        window.localStorage.setItem(getAwarenessCacheKey(language), JSON.stringify(result));
      } catch {
        // Ignore quota errors
      }
    } catch (err) {
      setErrorMsg(
        formatClientErrorMessage(err, 'Unable to generate awareness brief right now.')
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyGuide = async () => {
    if (!guide) return;
    const text = [
      guide.conditionName,
      '',
      guide.overview,
      '',
      `${copy.commonSignsHeading}:`,
      ...guide.commonSigns.map((s) => `- ${s}`),
      '',
      `${copy.preventionHeading}:`,
      ...guide.preventionSteps.map((p) => `- ${p}`),
      '',
      `${copy.whenDoctorHeading}:`,
      ...guide.whenToSeeDoctor.map((w) => `- ${w}`),
      '',
      guide.safetyDisclaimer,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore
    }
  };

  const handleToggleSpeech = () => {
    if (!guide || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const spokenText = [
      guide.conditionName,
      guide.overview,
      guide.howItSpreadsOrCauses,
      ...guide.preventionSteps,
    ].join('. ');
    const utterance = new SpeechSynthesisUtterance(spokenText);
    utterance.lang = language === 'hi' ? 'hi-IN' : 'en-US';
    utterance.rate = 0.95;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-4xl space-y-6"
    >
      {/* Header */}
      <section className="no-print bg-gradient-to-br from-[#E6F6F9] via-[#F4FBFB] to-[#E6F7F2] dark:from-[#0B2038] dark:via-[#0F1A2B] dark:to-[#0B2528] border border-[#B6E3DC] dark:border-[#184F52] rounded-2xl p-6">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-white dark:bg-[#09111E] border border-[#A7E2D6] dark:border-[#184F52] flex items-center justify-center text-[#0F766E] dark:text-[#2DD4BF] shrink-0 shadow-xs dark:shadow-none">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#0F2438] dark:text-[#F0F6FC]">{copy.title}</h1>
            <p className="mt-1 text-sm text-[#35536D] dark:text-[#B6CBE0] leading-relaxed">{copy.subtitle}</p>
          </div>
        </div>
      </section>

      {/* Safety Notice */}
      <div className="no-print rounded-xl border border-amber-300 dark:border-amber-400/30 bg-amber-50 dark:bg-amber-950/30 px-5 py-3.5 flex items-start gap-3 text-xs text-amber-900 dark:text-amber-200">
        <ShieldAlert className="w-4 h-4 text-amber-700 dark:text-amber-300 mt-0.5 shrink-0" />
        <p className="leading-relaxed">{copy.safetyNotice}</p>
      </div>

      {/* Generator Form */}
      <form
        onSubmit={handleGenerate}
        className="no-print bg-white dark:bg-[#0F1A2B] border border-[#D5E6EC] dark:border-[#1C2F47] shadow-xs dark:shadow-none rounded-2xl p-6 space-y-5"
      >
        {errorMsg && (
          <div
            role="alert"
            className="rounded-xl border border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 flex items-start gap-2.5 text-sm text-rose-900 dark:text-rose-200"
          >
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 mt-0.5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div>
          <span className="block text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
            {copy.quickTopicsLabel}
          </span>
          <div className="mt-2 flex flex-wrap gap-2">
            {QUICK_TOPICS[language].map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setTopic(item)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  topic === item
                    ? 'bg-[#0D9488] text-white border-[#14B8A6]'
                    : 'bg-[#F5FAFC] dark:bg-[#09111E] hover:bg-[#EAF4F8] dark:hover:bg-[#15253B] text-[#1E3B54] dark:text-[#E2EDF8] border-[#D0E3EA] dark:border-[#1C2F47]'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label htmlFor="awareness-topic" className="block text-xs font-semibold text-[#35536D] dark:text-[#B6CBE0]">
              {copy.topicLabel}
            </label>
            <input
              id="awareness-topic"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder={copy.topicPlaceholder}
              maxLength={150}
              className="mt-1.5 w-full rounded-xl border border-[#D0E3EA] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] px-4 py-2.5 text-sm text-[#0F2438] dark:text-[#F0F6FC] placeholder:text-[#7B96AE] dark:placeholder:text-[#6481A0] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/40 focus:border-[#14B8A6]"
            />
          </div>

          <div>
            <label htmlFor="awareness-audience" className="block text-xs font-semibold text-[#35536D] dark:text-[#B6CBE0]">
              {copy.audienceLabel}
            </label>
            <select
              id="awareness-audience"
              value={audience}
              onChange={(e) =>
                setAudience(e.target.value as 'patient' | 'family' | 'community')
              }
              className="mt-1.5 w-full rounded-xl border border-[#D0E3EA] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] px-3.5 py-2.5 text-sm text-[#0F2438] dark:text-[#F0F6FC] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/40 focus:border-[#14B8A6]"
            >
              <option value="patient">{copy.audiences.patient}</option>
              <option value="family">{copy.audiences.family}</option>
              <option value="community">{copy.audiences.community}</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isLoading}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#059669] to-[#0D9488] hover:from-[#10B981] hover:to-[#14B8A6] text-white text-sm font-semibold flex items-center gap-2 transition-all disabled:opacity-60 whitespace-nowrap"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{copy.generatingBtn}</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>{copy.generateBtn}</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Output Sheet */}
      {isLoading ? (
        <div className="bg-white dark:bg-[#0F1A2B] border border-[#D5E6EC] dark:border-[#1C2F47] shadow-xs dark:shadow-none rounded-2xl p-6 space-y-3 animate-pulse">
          <div className="h-5 bg-[#DCEBF0] dark:bg-[#1C2F47] rounded w-1/3" />
          <div className="h-3.5 bg-[#EAF4F8] dark:bg-[#15253B] rounded w-full" />
          <div className="h-3.5 bg-[#EAF4F8] dark:bg-[#15253B] rounded w-5/6" />
          <div className="h-24 bg-[#F5FAFC] dark:bg-[#09111E] rounded-xl w-full" />
        </div>
      ) : guide ? (
        <article className="bg-white dark:bg-[#0F1A2B] border border-[#A7E2D6] dark:border-[#184F52] shadow-xs dark:shadow-none rounded-2xl p-6 md:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#DCEBF0] dark:border-[#16263A]">
            <div>
              <h2 className="text-2xl font-bold text-[#0F2438] dark:text-[#F0F6FC]">{guide.conditionName}</h2>
              <p className="text-xs text-[#58758E] dark:text-[#7B96B2] mt-1">{guide.safetyDisclaimer}</p>
            </div>

            <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
              {typeof window !== 'undefined' && 'speechSynthesis' in window && (
                <button
                  type="button"
                  onClick={handleToggleSpeech}
                  className="px-3 py-2 rounded-xl bg-[#EAF4FD] dark:bg-[#0B2038] hover:bg-[#DCEEFB] dark:hover:bg-[#15253B] border border-[#B8DCF7] dark:border-[#1C4B76] text-xs font-semibold text-[#0369A1] dark:text-[#7DD3FC] flex items-center gap-1.5 transition-colors"
                >
                  {isSpeaking ? (
                    <VolumeX className="w-3.5 h-3.5 text-rose-600 dark:text-rose-300" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" />
                  )}
                  <span>{isSpeaking ? copy.stopListenBtn : copy.listenBtn}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => void handleCopyGuide()}
                className="px-3 py-2 rounded-xl bg-[#F5FAFC] dark:bg-[#09111E] hover:bg-[#EAF4F8] dark:hover:bg-[#15253B] border border-[#D0E3EA] dark:border-[#1C2F47] text-xs font-semibold text-[#35536D] dark:text-[#B6CBE0] flex items-center gap-1.5 transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? copy.copiedGuide : copy.copyGuideBtn}</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-2 rounded-xl bg-gradient-to-r from-[#059669] to-[#0D9488] hover:from-[#10B981] hover:to-[#14B8A6] text-white text-xs font-semibold flex items-center gap-1.5 transition-all"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{copy.printGuideBtn}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-sm font-bold text-[#0F766E] dark:text-[#2DD4BF]">{copy.overviewHeading}</h3>
              <p className="mt-2 text-sm text-[#1E3B54] dark:text-[#E2EDF8] leading-relaxed">{guide.overview}</p>
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#0369A1] dark:text-[#38BDF8]">{copy.causesHeading}</h3>
              <p className="mt-2 text-sm text-[#1E3B54] dark:text-[#E2EDF8] leading-relaxed">
                {guide.howItSpreadsOrCauses}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-[#DCEBF0] dark:border-[#16263A]">
            <div>
              <h3 className="text-sm font-bold text-[#0F2438] dark:text-[#F0F6FC]">{copy.commonSignsHeading}</h3>
              <ul className="mt-2.5 space-y-1.5 text-sm text-[#35536D] dark:text-[#B6CBE0] list-disc pl-5">
                {guide.commonSigns.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-bold text-emerald-700 dark:text-emerald-300">{copy.preventionHeading}</h3>
              <ul className="mt-2.5 space-y-1.5 text-sm text-[#35536D] dark:text-[#B6CBE0] list-disc pl-5">
                {guide.preventionSteps.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          {guide.mythsVsFacts.length > 0 && (
            <div className="pt-4 border-t border-[#DCEBF0] dark:border-[#16263A] space-y-3">
              <h3 className="text-sm font-bold text-[#0369A1] dark:text-[#38BDF8]">{copy.mythsHeading}</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {guide.mythsVsFacts.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-[#F5FAFC] dark:bg-[#09111E] border border-[#DCEBF0] dark:border-[#16263A] p-4 space-y-2 text-xs"
                  >
                    <p className="text-rose-800 dark:text-rose-200">
                      <strong className="text-rose-700 dark:text-rose-300">{copy.mythLabel}: </strong>
                      {item.myth}
                    </p>
                    <p className="text-emerald-800 dark:text-emerald-200">
                      <strong className="text-emerald-700 dark:text-emerald-300">{copy.factLabel}: </strong>
                      {item.fact}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-[#DCEBF0] dark:border-[#16263A]">
            <div className="rounded-xl bg-rose-50 dark:bg-rose-950/35 border border-rose-300 dark:border-rose-500/40 p-4">
              <h3 className="text-sm font-bold text-rose-900 dark:text-rose-200">{copy.whenDoctorHeading}</h3>
              <ul className="mt-2 space-y-1.5 text-xs text-rose-800 dark:text-rose-100 list-disc pl-4">
                {guide.whenToSeeDoctor.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl bg-[#E8F8F4] dark:bg-[#0B2528]/70 border border-[#A7E2D6] dark:border-[#184F52] p-4">
              <h3 className="text-sm font-bold text-[#0F766E] dark:text-[#2DD4BF]">{copy.selfCareHeading}</h3>
              <ul className="mt-2 space-y-1.5 text-xs text-[#1E3B54] dark:text-[#E2EDF8] list-disc pl-4">
                {guide.selfCareSupport.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </article>
      ) : (
        <div className="bg-white dark:bg-[#0F1A2B] border border-[#D5E6EC] dark:border-[#1C2F47] shadow-xs dark:shadow-none rounded-2xl p-10 text-center">
          <HeartHandshake className="w-9 h-9 text-[#0F766E] dark:text-[#2DD4BF] mx-auto" />
          <h2 className="mt-3 text-base font-bold text-[#0F2438] dark:text-[#F0F6FC]">{copy.emptyStateTitle}</h2>
          <p className="mt-1 text-xs text-[#58758E] dark:text-[#7B96B2] max-w-md mx-auto">{copy.emptyStateDesc}</p>
        </div>
      )}
    </motion.div>
  );
};
