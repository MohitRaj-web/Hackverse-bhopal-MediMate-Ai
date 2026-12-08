import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  Edit3,
  HelpCircle,
  Loader2,
  ShieldAlert,
  Sparkles,
  UserRound,
} from 'lucide-react';
import type {
  AppLanguage,
  Medicine,
  PatientProfile,
  SymptomAnalysisResult,
  SymptomSeverity,
} from '../../types';
import { postJsonApi } from '../../services/apiClient';
import { SEVERITY_LEVELS, formatClientErrorMessage, validateSymptomInput } from '../../utils/validation';

interface SymptomCheckerViewProps {
  profile: PatientProfile;
  activeMedicines: Medicine[];
  language: AppLanguage;
  onEditProfile: () => void;
  onAnalyzeComplete: (input: {
    symptoms: string;
    duration: string;
    severity: SymptomSeverity;
    additionalDetails: string;
    analysis: SymptomAnalysisResult;
  }) => Promise<void>;
}

const QUICK_SYMPTOMS: Record<AppLanguage, string[]> = {
  en: [
    'Headache',
    'Mild dizziness when standing',
    'Dry cough at night',
    'Fatigue or low energy',
    'Upset stomach',
    'Joint or muscle ache',
    'Sore throat',
    'Shortness of breath',
  ],
  hi: [
    'सिर दर्द',
    'खड़े होने पर हल्का चक्कर आना',
    'रात में सूखी खांसी',
    'थकान या कमज़ोरी',
    'पेट खराब होना',
    'जोड़ों या मांसपेशियों में दर्द',
    'गले में खराश',
    'सांस फूलना',
  ],
};

const QUICK_DURATIONS: Record<AppLanguage, string[]> = {
  en: ['Started today', '2–3 days', 'About 1 week', '2+ weeks'],
  hi: ['आज से शुरू', '2–3 दिन से', 'लगभग 1 हफ़्ता', '2+ हफ़्ते से'],
};

const SEVERITY_HELP: Record<AppLanguage, Record<SymptomSeverity, { label: string; desc: string }>> = {
  en: {
    Mild: { label: 'Mild', desc: 'Noticeable, but does not stop daily tasks' },
    Moderate: { label: 'Moderate', desc: 'Uncomfortable or slows down daily routines' },
    Severe: { label: 'Severe', desc: 'Very difficult to do normal daily activities' },
  },
  hi: {
    Mild: { label: 'हल्का (Mild)', desc: 'महसूस होता है, लेकिन रोज़ के काम नहीं रुकते' },
    Moderate: { label: 'मध्यम (Moderate)', desc: 'असुविधाजनक, रोज़ की दिनचर्या धीमी करता है' },
    Severe: { label: 'गंभीर (Severe)', desc: 'सामान्य काम करने में बहुत कठिनाई' },
  },
};

export const SymptomCheckerView: React.FC<SymptomCheckerViewProps> = ({
  profile,
  activeMedicines,
  language,
  onEditProfile,
  onAnalyzeComplete,
}) => {
  const isHi = language === 'hi';
  const [symptoms, setSymptoms] = useState('');
  const [duration, setDuration] = useState('');
  const [severity, setSeverity] = useState<SymptomSeverity>('Mild');
  const [additionalDetails, setAdditionalDetails] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleAppendSymptom = (chip: string) => {
    setSymptoms((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return chip;
      if (trimmed.toLowerCase().includes(chip.toLowerCase())) return prev;
      return `${trimmed}, ${chip}`;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isAnalyzing) return;
    setErrorMessage(null);

    const validationError = validateSymptomInput({
      symptoms,
      duration,
      additionalDetails,
    });
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setIsAnalyzing(true);
    try {
      const data = await postJsonApi<SymptomAnalysisResult>('/api/symptoms/analyze', {
        symptoms: symptoms.trim(),
        duration: duration.trim(),
        severity,
        additionalDetails: additionalDetails.trim(),
        language,
        patientContext: {
          name: profile.displayName,
          age: profile.age,
          gender: profile.gender,
          city: profile.city,
          careSummary: profile.careSummary,
        },
        activeMedicines: activeMedicines.map((m) => ({
          name: m.name,
          dosage: m.dosage,
          slot: m.slot,
        })),
      });

      await onAnalyzeComplete({
        symptoms: symptoms.trim(),
        duration: duration.trim(),
        severity,
        additionalDetails: additionalDetails.trim(),
        analysis: data,
      });

      setSymptoms('');
      setDuration('');
      setAdditionalDetails('');
      setSeverity('Mild');
    } catch (err) {
      setErrorMessage(
        formatClientErrorMessage(
          err,
          'Unable to connect to the analysis server. Please try again.'
        )
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-4xl space-y-6"
    >
      {/* Introduction */}
      <section className="bg-gradient-to-br from-[#E6F6F9] via-[#F4FBFB] to-[#E6F7F2] dark:from-[#0B2038] dark:via-[#0F1A2B] dark:to-[#0B2528] border border-[#B6E3DC] dark:border-[#184F52] shadow-xs dark:shadow-none rounded-2xl p-6">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#09111E] border border-[#B6E3DC] dark:border-[#184F52] flex items-center justify-center text-[#0D9488] dark:text-[#2DD4BF] shrink-0">
            <HelpCircle className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#0F2438] dark:text-[#F0F6FC]">
              {language === 'hi'
                ? 'लक्षण जांच, जोखिम स्तर और डॉक्टर परामर्श गाइड'
                : 'Symptom Checker, Risk Level & Referral Helper'}
            </h1>
            <p className="mt-1 text-sm text-[#35536D] dark:text-[#B6CBE0] leading-relaxed">
              {language === 'hi' ? (
                <>
                  अपने लक्षण आम शब्दों में लिखें। MediMate AI आपकी प्रोफ़ाइल के अनुसार{' '}
                  <strong className="text-[#0F2438] dark:text-[#F0F6FC]">जोखिम स्तर (Risk Level)</strong>, सही{' '}
                  <strong className="text-[#0F2438] dark:text-[#F0F6FC]">विशेषज्ञ डॉक्टर</strong> और डॉक्टर से पूछने के 5–7 सवाल तैयार करेगा।
                </>
              ) : (
                <>
                  Write how you feel in everyday words. MediMate AI uses your symptoms and personal profile to generate a clear <strong className="text-[#0F2438] dark:text-[#F0F6FC]">Risk Level</strong>, suggest appropriate <strong className="text-[#0F2438] dark:text-[#F0F6FC]">Specialist Referrals</strong>, flag missing info, and prepare 5–7 questions for your doctor.
                </>
              )}
            </p>
          </div>
        </div>
      </section>

      {/* Personal Details Check Strip */}
      <section className="bg-[#E8F8F4] dark:bg-[#0B2528]/80 border border-[#A7E2D6] dark:border-[#184F52] rounded-2xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <UserRound className="w-5 h-5 text-[#0F766E] dark:text-[#2DD4BF] mt-0.5 shrink-0" />
          <div className="text-xs text-[#35536D] dark:text-[#B6CBE0]">
            <p className="font-semibold text-[#0F2438] dark:text-[#F0F6FC]">
              {isHi ? 'लक्षण जांच किसके लिए:' : 'Checking symptoms for:'} {profile.displayName} ·{' '}
              {isHi ? `उम्र ${profile.age}` : `Age ${profile.age}`}
              {profile.gender ? ` · ${profile.gender}` : ''}
              {profile.city ? ` · ${profile.city}` : ''}
            </p>
            <p className="mt-0.5 text-[#58758E] dark:text-[#7B96B2]">
              {profile.careSummary ||
                (isHi
                  ? 'बेहतर सलाह के लिए एलर्जी या स्वास्थ्य नोट्स जोड़ें।'
                  : 'Add allergies or medical notes so risk referrals fit you.')}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onEditProfile}
          className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#09111E] hover:bg-[#E7F3F7] dark:hover:bg-[#15253B] text-[#0F2438] dark:text-[#E2EDF8] border border-[#A7E2D6] dark:border-[#184F52] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start sm:self-center transition-colors"
        >
          <Edit3 className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" />
          <span>{isHi ? 'नाम, उम्र और विवरण बदलें' : 'Edit Name, Age & Details'}</span>
        </button>
      </section>

      {/* Safety Notice */}
      <div className="rounded-xl border border-amber-300 dark:border-amber-400/30 bg-amber-50 dark:bg-amber-950/30 px-5 py-3.5 flex items-start gap-3 text-xs text-amber-900 dark:text-amber-200">
        <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-300 mt-0.5 shrink-0" />
        <p className="leading-relaxed">
          {isHi ? (
            <>
              <strong className="text-amber-950 dark:text-amber-100">चिकित्सा सुरक्षा सूचना:</strong> MediMate AI बीमारी का निदान नहीं करता और न ही दवा की खुराक बदलता है। यदि सीने में दर्द, सांस लेने में तकलीफ़, अचानक कमज़ोरी या बेहोशी हो, तो तुरंत आपातकालीन सेवा (108 / 112 / ER) लें।
            </>
          ) : (
            <>
              <strong className="text-amber-950 dark:text-amber-100">Medical Safety Notice:</strong> MediMate AI does not diagnose illnesses, prescribe medications, or change your dosages. If you have chest pain, trouble breathing, sudden weakness, fainting, or severe allergic swelling, seek emergency care immediately.
            </>
          )}
        </p>
      </div>

      {/* Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-[#0F1A2B] border border-[#D5E6EC] dark:border-[#1C2F47] shadow-xs dark:shadow-none rounded-2xl p-6 md:p-7 space-y-6"
      >
        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl border border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 flex items-start gap-2.5 text-sm text-rose-900 dark:text-rose-200"
          >
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 mt-0.5 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Step 1: Symptoms */}
        <div>
          <label htmlFor="symptoms-input" className="block text-sm font-semibold text-[#0F2438] dark:text-[#F0F6FC]">
            {isHi ? '1. आपको क्या लक्षण महसूस हो रहे हैं?' : '1. What symptoms are you experiencing?'}
          </label>
          <p className="mt-0.5 text-xs text-[#58758E] dark:text-[#7B96B2]">
            {isHi
              ? 'नीचे दिए किसी लक्षण पर क्लिक करें या अपने शब्दों में लिखें।'
              : 'Tap any common symptom below to add it quickly, or type in your own words.'}
          </p>

          <div className="mt-2.5 flex flex-wrap gap-2">
            {QUICK_SYMPTOMS[language].map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => handleAppendSymptom(chip)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#F5FAFC] dark:bg-[#09111E] hover:bg-[#E7F3F7] dark:hover:bg-[#15253B] text-[#1E3B54] dark:text-[#E2EDF8] border border-[#D0E3EA] dark:border-[#1C2F47] hover:border-[#0D9488] dark:hover:border-[#184F52] transition-colors"
              >
                + {chip}
              </button>
            ))}
          </div>

          <textarea
            id="symptoms-input"
            rows={3}
            value={symptoms}
            onChange={(e) => setSymptoms(e.target.value)}
            placeholder={
              isHi
                ? 'उदाहरण: आँखों के पीछे हल्का सिर दर्द और दोपहर के भोजन के बाद ज़्यादा थकान।'
                : 'Example: Mild headache behind my eyes and feeling unusually tired after lunch.'
            }
            maxLength={1500}
            className="mt-3 w-full rounded-xl border border-[#D0E3EA] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] px-4 py-3 text-sm text-[#0F2438] dark:text-[#F0F6FC] placeholder:text-[#7B96AE] dark:placeholder:text-[#6481A0] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/40 focus:border-[#14B8A6]"
          />
        </div>

        {/* Step 2: Duration */}
        <div>
          <label htmlFor="duration-input" className="block text-sm font-semibold text-[#0F2438] dark:text-[#F0F6FC]">
            {isHi ? '2. ये लक्षण कितने समय से हैं?' : '2. How long have you had these symptoms?'}
          </label>
          <div className="mt-2 flex flex-wrap gap-2">
            {QUICK_DURATIONS[language].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setDuration(preset)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  duration === preset
                    ? 'bg-[#0D9488] text-white border-[#14B8A6]'
                    : 'bg-[#F5FAFC] dark:bg-[#09111E] text-[#35536D] dark:text-[#B6CBE0] border-[#D0E3EA] dark:border-[#1C2F47] hover:bg-[#E7F3F7] dark:hover:bg-[#15253B]'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
          <input
            id="duration-input"
            type="text"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            placeholder={
              isHi ? 'उदाहरण: 3 दिन से, या मंगलवार सुबह से' : 'Example: 3 days, or since Tuesday morning'
            }
            maxLength={120}
            className="mt-2.5 w-full rounded-xl border border-[#D0E3EA] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] px-4 py-2.5 text-sm text-[#0F2438] dark:text-[#F0F6FC] placeholder:text-[#7B96AE] dark:placeholder:text-[#6481A0] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/40 focus:border-[#14B8A6]"
          />
        </div>

        {/* Step 3: Severity */}
        <div>
          <span className="block text-sm font-semibold text-[#0F2438] dark:text-[#F0F6FC]">
            {isHi ? '3. अभी यह कितना गंभीर महसूस हो रहा है?' : '3. How severe does it feel right now?'}
          </span>
          <div className="mt-2.5 grid grid-cols-1 md:grid-cols-3 gap-3">
            {SEVERITY_LEVELS.map((level) => {
              const selected = severity === level;
              const sevCopy = SEVERITY_HELP[language][level];
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => setSeverity(level)}
                  className={`text-left rounded-xl p-4 border transition-colors ${
                    selected
                      ? level === 'Severe'
                        ? 'bg-rose-50 dark:bg-rose-950/55 border-rose-400 dark:border-rose-500/70 text-rose-950 dark:text-rose-100'
                        : level === 'Moderate'
                        ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-400 dark:border-amber-400/60 text-amber-950 dark:text-amber-100'
                        : 'bg-[#E8F8F4] dark:bg-[#0B2528] border-[#0D9488] dark:border-[#14B8A6] text-[#0F2438] dark:text-[#F0F6FC]'
                      : 'bg-[#F5FAFC] dark:bg-[#09111E] border-[#D0E3EA] dark:border-[#1C2F47] hover:bg-[#E7F3F7] dark:hover:bg-[#15253B] text-[#35536D] dark:text-[#B6CBE0]'
                  }`}
                >
                  <p className="text-sm font-semibold">{sevCopy.label}</p>
                  <p className="mt-1 text-xs opacity-85">{sevCopy.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 4: Additional details */}
        <div>
          <label htmlFor="details-input" className="block text-sm font-semibold text-[#0F2438] dark:text-[#F0F6FC]">
            {isHi ? '4. अतिरिक्त जानकारी (वैकल्पिक)' : '4. Additional details (optional)'}
          </label>
          <p className="mt-0.5 text-xs text-[#58758E] dark:text-[#7B96B2]">
            {isHi
              ? 'किस चीज़ से आराम मिलता है या तकलीफ़ बढ़ती है? बुखार मापा हो तो लिखें।'
              : 'Helpful context: Does anything make it better or worse? What time of day does it happen? Any fever measurement?'}
          </p>
          <textarea
            id="details-input"
            rows={3}
            value={additionalDetails}
            onChange={(e) => setAdditionalDetails(e.target.value)}
            placeholder={
              isHi
                ? 'उदाहरण: सुबह उठने के बाद ज़्यादा लगता है। बुखार नहीं मापा।'
                : 'Example: Worse in the morning right after waking up. No fever measured.'
            }
            maxLength={1500}
            className="mt-2 w-full rounded-xl border border-[#D0E3EA] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] px-4 py-3 text-sm text-[#0F2438] dark:text-[#F0F6FC] placeholder:text-[#7B96AE] dark:placeholder:text-[#6481A0] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/40 focus:border-[#14B8A6]"
          />
        </div>

        {/* Submit */}
        <div className="pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-[#E1EEF3] dark:border-[#16263A]">
          <p className="text-xs text-[#58758E] dark:text-[#7B96B2]">
            {isHi
              ? `आपकी प्रोफ़ाइल (उम्र ${profile.age}) और ${activeMedicines.length} सक्रिय दवाइयाँ शामिल हैं।`
              : `Includes your personal profile (age ${profile.age}) and ${activeMedicines.length} active ${
                  activeMedicines.length === 1 ? 'medicine' : 'medicines'
                } for visit context.`}
          </p>

          <button
            type="submit"
            disabled={isAnalyzing}
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#059669] to-[#0D9488] hover:from-[#10B981] hover:to-[#14B8A6] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-all disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>
                  {language === 'hi' ? 'जोखिम और रिपोर्ट तैयार हो रही है...' : 'Analyzing Risk & Visit Prep...'}
                </span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>{language === 'hi' ? 'लक्षण जांचें' : 'Analyze Symptoms'}</span>
              </>
            )}
          </button>
        </div>

        {isAnalyzing && (
          <div className="rounded-xl border border-[#D5E6EC] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] p-5 space-y-3 animate-pulse">
            <div className="h-4 bg-[#D5E6EC] dark:bg-[#1C2F47] rounded w-1/3" />
            <div className="h-3 bg-[#E7F3F7] dark:bg-[#15253B] rounded w-full" />
            <div className="h-3 bg-[#E7F3F7] dark:bg-[#15253B] rounded w-5/6" />
          </div>
        )}
      </form>
    </motion.div>
  );
};
