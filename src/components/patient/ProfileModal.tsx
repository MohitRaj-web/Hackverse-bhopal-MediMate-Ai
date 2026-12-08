import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { AlertCircle, CheckCircle2, Loader2, UserRound, X } from 'lucide-react';
import type { PatientProfile } from '../../types';
import { formatClientErrorMessage, validateProfileInput } from '../../utils/validation';

interface ProfileModalProps {
  profile: PatientProfile;
  onSave: (updates: {
    displayName: string;
    age: number;
    gender: string;
    city: string;
    phone: string;
    primaryDoctor: string;
    careSummary: string;
  }) => Promise<void>;
  onClose: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  profile,
  onSave,
  onClose,
}) => {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [age, setAge] = useState(String(profile.age));
  const [gender, setGender] = useState(profile.gender || '');
  const [city, setCity] = useState(profile.city || '');
  const [phone, setPhone] = useState(profile.phone || '');
  const [primaryDoctor, setPrimaryDoctor] = useState(profile.primaryDoctor || '');
  const [careSummary, setCareSummary] = useState(profile.careSummary || '');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSaving) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
    };
  }, [isSaving, onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    setErrorMsg(null);
    setSavedBanner(false);

    const parsedAge = Number(age);
    const validationErr = validateProfileInput({
      displayName,
      age: parsedAge,
      city,
      primaryDoctor,
      careSummary,
    });
    if (validationErr) {
      setErrorMsg(validationErr);
      return;
    }

    setIsSaving(true);
    try {
      await onSave({
        displayName: displayName.trim(),
        age: Math.round(parsedAge),
        gender: gender.trim(),
        city: city.trim(),
        phone: phone.trim(),
        primaryDoctor: primaryDoctor.trim() || 'Primary Care Physician',
        careSummary: careSummary.trim(),
      });
      setSavedBanner(true);
      closeTimerRef.current = setTimeout(() => {
        onClose();
      }, 600);
    } catch (err) {
      setErrorMsg(formatClientErrorMessage(err, 'Unable to save personal details.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F2438]/40 dark:bg-[#04080F]/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Edit personal health details"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSaving) {
          onClose();
        }
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="bg-white dark:bg-[#0F1A2B] border border-[#A7E2D6] dark:border-[#184F52] rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 md:p-7 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#DCEBF0] dark:border-[#16263A]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E8F8F4] dark:bg-[#0B2528] border border-[#A7E2D6] dark:border-[#184F52] flex items-center justify-center text-[#0F766E] dark:text-[#2DD4BF]">
              <UserRound className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#0F2438] dark:text-[#F0F6FC]">Your Personal Health Details</h2>
              <p className="text-xs text-[#58758E] dark:text-[#7B96B2]">
                Customize your name, age, and city so symptom risk checks and hospital referrals match you—even if your Google account uses different info.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close personal details"
            className="p-1.5 rounded-lg text-[#58758E] dark:text-[#7B96B2] hover:text-[#0F2438] dark:hover:text-[#F0F6FC] hover:bg-[#EAF4F8] dark:hover:bg-[#15253B] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 flex items-center gap-2 text-sm text-rose-900 dark:text-rose-200"
            >
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {savedBanner && (
            <div className="rounded-xl border border-emerald-300 dark:border-emerald-400/40 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 flex items-center gap-2 text-sm text-emerald-900 dark:text-emerald-200">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Personal details saved!</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-name" className="block text-xs font-semibold text-[#35536D] dark:text-[#B6CBE0]">
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={120}
                className="mt-1.5 w-full rounded-xl border border-[#D0E3EA] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] px-3.5 py-2.5 text-sm text-[#0F2438] dark:text-[#F0F6FC] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/40 focus:border-[#14B8A6]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="prof-age" className="block text-xs font-semibold text-[#35536D] dark:text-[#B6CBE0]">
                  Age
                </label>
                <input
                  id="prof-age"
                  type="number"
                  min={0}
                  max={130}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#D0E3EA] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] px-3.5 py-2.5 text-sm text-[#0F2438] dark:text-[#F0F6FC] font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/40 focus:border-[#14B8A6]"
                />
              </div>
              <div>
                <label htmlFor="prof-gender" className="block text-xs font-semibold text-[#35536D] dark:text-[#B6CBE0]">
                  Gender (optional)
                </label>
                <select
                  id="prof-gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#D0E3EA] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] px-2.5 py-2.5 text-sm text-[#0F2438] dark:text-[#F0F6FC] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/40 focus:border-[#14B8A6]"
                >
                  <option value="">Prefer not to say</option>
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Non-binary">Non-binary</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-city" className="block text-xs font-semibold text-[#35536D] dark:text-[#B6CBE0]">
                City / Neighborhood (for nearby hospitals)
              </label>
              <input
                id="prof-city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Example: San Francisco, CA"
                maxLength={120}
                className="mt-1.5 w-full rounded-xl border border-[#D0E3EA] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] px-3.5 py-2.5 text-sm text-[#0F2438] dark:text-[#F0F6FC] placeholder:text-[#7B96AE] dark:placeholder:text-[#6481A0] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/40 focus:border-[#14B8A6]"
              />
            </div>

            <div>
              <label htmlFor="prof-phone" className="block text-xs font-semibold text-[#35536D] dark:text-[#B6CBE0]">
                Phone / Emergency Contact (optional)
              </label>
              <input
                id="prof-phone"
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Example: (415) 555-0142"
                maxLength={40}
                className="mt-1.5 w-full rounded-xl border border-[#D0E3EA] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] px-3.5 py-2.5 text-sm text-[#0F2438] dark:text-[#F0F6FC] placeholder:text-[#7B96AE] dark:placeholder:text-[#6481A0] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/40 focus:border-[#14B8A6]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="prof-doctor" className="block text-xs font-semibold text-[#35536D] dark:text-[#B6CBE0]">
              Primary Doctor / Clinic Name
            </label>
            <input
              id="prof-doctor"
              type="text"
              value={primaryDoctor}
              onChange={(e) => setPrimaryDoctor(e.target.value)}
              placeholder="Example: Dr. Hannah Morales, MD"
              maxLength={120}
              className="mt-1.5 w-full rounded-xl border border-[#D0E3EA] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] px-3.5 py-2.5 text-sm text-[#0F2438] dark:text-[#F0F6FC] placeholder:text-[#7B96AE] dark:placeholder:text-[#6481A0] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/40 focus:border-[#14B8A6]"
            />
          </div>

          <div>
            <label htmlFor="prof-summary" className="block text-xs font-semibold text-[#35536D] dark:text-[#B6CBE0]">
              Allergies, Ongoing Conditions, or Personal Health Notes
            </label>
            <textarea
              id="prof-summary"
              rows={3}
              value={careSummary}
              onChange={(e) => setCareSummary(e.target.value)}
              placeholder="Example: Allergic to penicillin. Managing seasonal allergies."
              maxLength={500}
              className="mt-1.5 w-full rounded-xl border border-[#D0E3EA] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] px-3.5 py-2.5 text-sm text-[#0F2438] dark:text-[#F0F6FC] placeholder:text-[#7B96AE] dark:placeholder:text-[#6481A0] focus:outline-none focus:ring-2 focus:ring-[#14B8A6]/40 focus:border-[#14B8A6]"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-[#DCEBF0] dark:border-[#16263A]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[#D0E3EA] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] text-xs font-semibold text-[#35536D] dark:text-[#B6CBE0] hover:bg-[#EAF4F8] dark:hover:bg-[#15253B] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#059669] to-[#0D9488] hover:from-[#10B981] hover:to-[#14B8A6] text-white text-xs font-semibold flex items-center gap-2 disabled:opacity-60 transition-all"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Save Personal Details</span>
              )}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};
