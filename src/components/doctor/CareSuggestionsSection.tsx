import React, { useEffect, useState } from 'react';
import { CheckCircle2, Edit3, Lightbulb, Loader2, Send } from 'lucide-react';
import type { DoctorSuggestion } from '../../types';
import { formatClientErrorMessage, validateSuggestionInput } from '../../utils/validation';
import type { PatientRecordBundle } from './types';

const SUGGESTION_TEMPLATES = [
  {
    label: 'Continue Plan & Track Readings',
    title: 'Continue Current Schedule & Log Daily Notes',
    suggestionText:
      'Thank you for keeping your medication and symptom records up to date. Please continue taking your prescribed medicines exactly as written on your pharmacy bottles and track any changes before our upcoming visit.',
    nextSteps:
      '1. Continue your current morning and evening schedule.\n2. Write down the time of day if symptoms return.\n3. Bring your medication list to the clinic.',
    followUpWindow: 'Review at next scheduled visit (3–5 days)',
  },
  {
    label: 'Schedule Timely Clinic Follow-Up',
    title: 'Recommended Timely Clinic Check-In',
    suggestionText:
      'Based on your recent symptom notes, we recommend scheduling a clinic check-in so we can review your symptoms and vital signs together in person.',
    nextSteps:
      '1. Confirm your approved or shifted appointment slot.\n2. Do not change any prescribed doses on your own.\n3. Seek urgent care immediately if warning signs appear.',
    followUpWindow: 'Within 24–48 hours',
  },
  {
    label: 'Medication Timing Tip',
    title: 'Helpful Reminder on Daily Dose Timing',
    suggestionText:
      'Your daily adherence log looks consistent. Keeping each dose paired with a regular daily habit (like breakfast or brushing your teeth) helps avoid missed doses.',
    nextSteps:
      '1. Keep using your daily reminders.\n2. Mention any side effects at your next checkup.',
    followUpWindow: 'Routine follow-up',
  },
];

const FOLLOWUP_PRESETS = ['Within 24–48 hours', 'Within 3–5 days', 'Routine follow-up'];

interface CareSuggestionsSectionProps {
  patient: PatientRecordBundle;
  onSaveSuggestion: (
    patientId: string,
    input: {
      id?: string;
      title: string;
      suggestionText: string;
      nextSteps: string;
      followUpWindow: string;
      relatedReportId: string;
    }
  ) => Promise<void>;
}

export const CareSuggestionsSection: React.FC<CareSuggestionsSectionProps> = ({
  patient,
  onSaveSuggestion,
}) => {
  const [editingSuggestionId, setEditingSuggestionId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState('');
  const [suggestionText, setSuggestionText] = useState('');
  const [nextSteps, setNextSteps] = useState('');
  const [followUpWindow, setFollowUpWindow] = useState('Within 3–5 days');
  const [relatedReportId, setRelatedReportId] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    setEditingSuggestionId(undefined);
    setTitle('');
    setSuggestionText('');
    setNextSteps('');
    setFollowUpWindow('Within 3–5 days');
    setRelatedReportId('');
    setErrorMsg(null);
    setSuccessMsg(null);
  }, [patient.profile.uid]);

  const applyTemplate = (tpl: (typeof SUGGESTION_TEMPLATES)[number]) => {
    setEditingSuggestionId(undefined);
    setTitle(tpl.title);
    setSuggestionText(tpl.suggestionText);
    setNextSteps(tpl.nextSteps);
    setFollowUpWindow(tpl.followUpWindow);
    setSuccessMsg(null);
    setErrorMsg(null);
  };

  const handleLoadSuggestionForEdit = (sug: DoctorSuggestion) => {
    setEditingSuggestionId(sug.id);
    setTitle(sug.title);
    setSuggestionText(sug.suggestionText);
    setNextSteps(sug.nextSteps);
    setFollowUpWindow(sug.followUpWindow || 'Within 3–5 days');
    setRelatedReportId(sug.relatedReportId || '');
    setSuccessMsg(null);
    setErrorMsg(null);
  };

  const handleSubmitSuggestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    const validationError = validateSuggestionInput({
      title,
      suggestionText,
      nextSteps,
      followUpWindow,
    });
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setIsSaving(true);
    try {
      await onSaveSuggestion(patient.profile.uid, {
        id: editingSuggestionId,
        title: title.trim(),
        suggestionText: suggestionText.trim(),
        nextSteps: nextSteps.trim(),
        followUpWindow: followUpWindow.trim(),
        relatedReportId,
      });
      setSuccessMsg(
        editingSuggestionId
          ? `Updated suggestion for ${patient.profile.displayName}.`
          : `Published new suggestion for ${patient.profile.displayName}.`
      );
      setEditingSuggestionId(undefined);
      setTitle('');
      setSuggestionText('');
      setNextSteps('');
      setRelatedReportId('');
    } catch (err) {
      setErrorMsg(formatClientErrorMessage(err, 'Unable to save doctor suggestion.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmitSuggestion}
        className="bg-white dark:bg-[#0F1A2B] border border-[#B8DCF7] dark:border-[#1C4B76] shadow-xs dark:shadow-none rounded-2xl p-6 space-y-5"
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#DCEBF0] dark:border-[#16263A]">
          <div>
            <h3 className="text-lg font-bold text-[#0F2438] dark:text-[#F0F6FC]">
              {editingSuggestionId ? 'Update Existing Doctor Suggestion' : 'Write a Clear Care Suggestion'}
            </h3>
            <p className="text-xs text-[#58758E] dark:text-[#7B96B2] mt-0.5">
              Need a quick start? Click any starter template below and customize it in plain English.
            </p>
          </div>
          {editingSuggestionId && (
            <button
              type="button"
              onClick={() => {
                setEditingSuggestionId(undefined);
                setTitle('');
                setSuggestionText('');
                setNextSteps('');
              }}
              className="text-xs font-semibold text-[#0284C7] dark:text-[#38BDF8] underline whitespace-nowrap"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="rounded-xl bg-[#F5FAFC] dark:bg-[#09111E] border border-[#A7E2D6] dark:border-[#184F52] p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] mb-2.5">
            <Lightbulb className="w-4 h-4" />
            <span>Beginner-Friendly Suggestion Starters (1-click fill)</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {SUGGESTION_TEMPLATES.map((tpl) => (
              <button
                key={tpl.label}
                type="button"
                onClick={() => applyTemplate(tpl)}
                className="px-3 py-1.5 rounded-lg bg-[#E8F8F4] dark:bg-[#0B2528] hover:bg-[#D4F3EB] dark:hover:bg-[#15253B] text-[#0F2438] dark:text-[#E2EDF8] border border-[#A7E2D6] dark:border-[#184F52] text-xs font-medium transition-colors"
              >
                + {tpl.label}
              </button>
            ))}
          </div>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-xl border border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/50 px-4 py-3 text-sm text-rose-900 dark:text-rose-100"
          >
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div className="rounded-xl border border-emerald-300 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 flex items-center gap-2 text-sm text-emerald-900 dark:text-emerald-200">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-300 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="sug-title"
              className="block text-xs font-semibold text-[#35536D] dark:text-[#B6CBE0]"
            >
              Suggestion Title
            </label>
            <input
              id="sug-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Example: Morning Blood Pressure Log"
              maxLength={160}
              className="mt-1.5 w-full rounded-xl border border-[#D0E3EA] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] px-3.5 py-2.5 text-sm text-[#0F2438] dark:text-[#F0F6FC] placeholder:text-[#7B96AE] dark:placeholder:text-[#6481A0] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]/40 focus:border-[#38BDF8]"
            />
          </div>

          <div>
            <label
              htmlFor="sug-report"
              className="block text-xs font-semibold text-[#35536D] dark:text-[#B6CBE0]"
            >
              Related Symptom Report (optional)
            </label>
            <select
              id="sug-report"
              value={relatedReportId}
              onChange={(e) => setRelatedReportId(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#D0E3EA] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] px-3.5 py-2.5 text-sm text-[#0F2438] dark:text-[#F0F6FC] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]/40 focus:border-[#38BDF8]"
            >
              <option value="">General guidance (all visits)</option>
              {patient.reports.map((rep) => (
                <option key={rep.id} value={rep.id}>
                  {rep.date} — {rep.symptoms.slice(0, 42)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="sug-text"
            className="block text-xs font-semibold text-[#35536D] dark:text-[#B6CBE0]"
          >
            Guidance for Patient (plain everyday language)
          </label>
          <textarea
            id="sug-text"
            rows={4}
            value={suggestionText}
            onChange={(e) => setSuggestionText(e.target.value)}
            placeholder="Write clear, friendly advice for the patient to follow before their visit..."
            maxLength={2500}
            className="mt-1.5 w-full rounded-xl border border-[#D0E3EA] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] px-3.5 py-2.5 text-sm text-[#0F2438] dark:text-[#F0F6FC] placeholder:text-[#7B96AE] dark:placeholder:text-[#6481A0] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]/40 focus:border-[#38BDF8]"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="sug-steps"
              className="block text-xs font-semibold text-[#35536D] dark:text-[#B6CBE0]"
            >
              Simple Action Checklist (optional)
            </label>
            <textarea
              id="sug-steps"
              rows={3}
              value={nextSteps}
              onChange={(e) => setNextSteps(e.target.value)}
              placeholder="1. Step one&#10;2. Step two"
              maxLength={1000}
              className="mt-1.5 w-full rounded-xl border border-[#D0E3EA] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] px-3.5 py-2.5 text-sm text-[#0F2438] dark:text-[#F0F6FC] placeholder:text-[#7B96AE] dark:placeholder:text-[#6481A0] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]/40 focus:border-[#38BDF8]"
            />
          </div>

          <div>
            <label
              htmlFor="sug-followup"
              className="block text-xs font-semibold text-[#35536D] dark:text-[#B6CBE0]"
            >
              Follow-Up Timing
            </label>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {FOLLOWUP_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setFollowUpWindow(preset)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium border ${
                    followUpWindow === preset
                      ? 'bg-[#0284C7] text-white border-[#38BDF8]'
                      : 'bg-[#F5FAFC] dark:bg-[#09111E] text-[#35536D] dark:text-[#B6CBE0] border-[#D0E3EA] dark:border-[#1C2F47]'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            <input
              id="sug-followup"
              type="text"
              value={followUpWindow}
              onChange={(e) => setFollowUpWindow(e.target.value)}
              maxLength={120}
              className="mt-2 w-full rounded-xl border border-[#D0E3EA] dark:border-[#1C2F47] bg-[#F5FAFC] dark:bg-[#09111E] px-3.5 py-2 text-sm text-[#0F2438] dark:text-[#F0F6FC] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]/40 focus:border-[#38BDF8]"
            />
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={isSaving}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#0D9488] hover:from-[#0EA5E9] hover:to-[#14B8A6] text-white text-sm font-semibold flex items-center gap-2 transition-all disabled:opacity-60"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Saving Suggestion...</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span>{editingSuggestionId ? 'Update Suggestion' : 'Publish Suggestion'}</span>
              </>
            )}
          </button>
        </div>
      </form>

      <div className="bg-white dark:bg-[#0F1A2B] border border-[#D5E6EC] dark:border-[#1C2F47] shadow-xs dark:shadow-none rounded-2xl p-6 space-y-4">
        <h3 className="text-base font-bold text-[#0F2438] dark:text-[#F0F6FC]">
          Posted Suggestions for {patient.profile.displayName}
        </h3>
        {patient.suggestions.length === 0 ? (
          <p className="text-sm text-[#58758E] dark:text-[#7B96B2]">
            No suggestions have been posted for this patient yet.
          </p>
        ) : (
          <div className="space-y-3">
            {patient.suggestions.map((sug) => (
              <div
                key={sug.id}
                className="rounded-xl bg-[#EAF4FD] dark:bg-[#0B2038]/80 border border-[#B8DCF7] dark:border-[#1C4B76] p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#0369A1] dark:text-[#38BDF8]">
                    <span>{sug.doctorName}</span>
                    {sug.updatedAt && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{sug.updatedAt}</span>
                      </>
                    )}
                    {sug.followUpWindow && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{sug.followUpWindow}</span>
                      </>
                    )}
                  </div>
                  <p className="text-sm font-bold text-[#0F2438] dark:text-[#F0F6FC]">{sug.title}</p>
                  <p className="text-sm text-[#1E3B54] dark:text-[#E2EDF8]">{sug.suggestionText}</p>
                  {sug.nextSteps && (
                    <p className="text-xs text-[#0284C7] dark:text-[#7DD3FC] whitespace-pre-line pt-1">
                      <strong>Next steps:</strong> {sug.nextSteps}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleLoadSuggestionForEdit(sug)}
                  className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#09111E] hover:bg-[#DCEEFB] dark:hover:bg-[#15253B] text-[#0369A1] dark:text-[#7DD3FC] border border-[#B8DCF7] dark:border-[#1C4B76] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start transition-colors"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
