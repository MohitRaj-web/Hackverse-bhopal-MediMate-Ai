import type { Request, Response } from 'express';
import { ThinkingLevel, Type } from '@google/genai';
import {
  ALLOWED_RISK_LEVELS,
  ALLOWED_SEVERITIES,
  type ActiveMedicineInput,
  formatReadableError,
  generateWithResilience,
  getBlockedReasonMessage,
  getGeminiClient,
  getRawErrorMessage,
  stripJsonFences,
} from '../lib/gemini';
import { checkRateLimit, isPlainObject } from '../lib/security';

export async function handleSymptomsAnalyze(req: Request, res: Response): Promise<void> {
  try {
    if (!checkRateLimit(req)) {
      res.status(429).json({
        error: 'Too many requests in a short window. Please wait a minute and try again.',
      });
      return;
    }

    const body = req.body;
    if (!isPlainObject(body)) {
      res.status(400).json({ error: 'Invalid JSON object in request body.' });
      return;
    }

    const symptoms = typeof body.symptoms === 'string' ? body.symptoms.trim() : '';
    const duration = typeof body.duration === 'string' ? body.duration.trim() : '';
    const severity = typeof body.severity === 'string' ? body.severity.trim() : '';
    const additionalDetails =
      typeof body.additionalDetails === 'string' ? body.additionalDetails.trim() : '';
    const language = body.language === 'hi' ? 'hi' : 'en';

    if (symptoms.length < 2 || symptoms.length > 1500) {
      res.status(400).json({
        error: 'Please describe your symptoms (between 2 and 1,500 characters).',
      });
      return;
    }
    if (duration.length < 1 || duration.length > 120) {
      res.status(400).json({
        error: 'Please enter how long the symptoms have lasted (1 to 120 characters).',
      });
      return;
    }
    if (!ALLOWED_SEVERITIES.has(severity)) {
      res.status(400).json({
        error: 'Severity must be Mild, Moderate, or Severe.',
      });
      return;
    }
    if (additionalDetails.length > 1500) {
      res.status(400).json({
        error: 'Additional details must be 1,500 characters or fewer.',
      });
      return;
    }

    const patientObj =
      body.patientContext && typeof body.patientContext === 'object'
        ? (body.patientContext as Record<string, unknown>)
        : {};
    const patientName =
      typeof patientObj.name === 'string' ? patientObj.name.trim().slice(0, 120) : 'Patient';
    const patientAge =
      typeof patientObj.age === 'number' && Number.isFinite(patientObj.age)
        ? Math.max(0, Math.min(130, Math.round(patientObj.age)))
        : null;
    const patientGender =
      typeof patientObj.gender === 'string' ? patientObj.gender.trim().slice(0, 40) : '';
    const patientCity =
      typeof patientObj.city === 'string' ? patientObj.city.trim().slice(0, 120) : '';
    const careSummary =
      typeof patientObj.careSummary === 'string' ? patientObj.careSummary.trim().slice(0, 500) : '';

    const rawMeds = Array.isArray(body.activeMedicines) ? body.activeMedicines.slice(0, 30) : [];
    const activeMedicines: ActiveMedicineInput[] = rawMeds
      .filter((m): m is Record<string, unknown> => Boolean(m && typeof m === 'object'))
      .map((m) => ({
        name: typeof m.name === 'string' ? m.name.trim().slice(0, 120) : '',
        dosage: typeof m.dosage === 'string' ? m.dosage.trim().slice(0, 120) : '',
        slot: typeof m.slot === 'string' ? m.slot.trim().slice(0, 40) : '',
      }))
      .filter((m) => m.name.length > 0);

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Gemini API key is not configured on the server. Please add GEMINI_API_KEY in environment settings.',
      });
      return;
    }

    const medicationContext =
      activeMedicines.length > 0
        ? activeMedicines.map((m) => `- ${m.name} (${m.dosage}, ${m.slot})`).join('\n')
        : 'No active medications listed.';

    const patientLine = [
      `Name: ${patientName}`,
      patientAge !== null ? `Age: ${patientAge}` : null,
      patientGender ? `Gender: ${patientGender}` : null,
      patientCity ? `City/Area: ${patientCity}` : null,
      careSummary ? `Background/Allergies: ${careSummary}` : null,
    ]
      .filter(Boolean)
      .join(' | ');

    const prompt = [
      'Prepare a structured, concise doctor visit preparation brief, risk assessment, and specialist referral guide based ONLY on the following patient-provided details:',
      `Patient Profile: ${patientLine}`,
      `Reported Symptoms: ${symptoms}`,
      `Duration: ${duration}`,
      `Self-Reported Severity: ${severity}`,
      `Additional Details: ${additionalDetails || 'None provided'}`,
      `Patient Active Medication List (read-only context — do NOT suggest changing dosages):\n${medicationContext}`,
    ].join('\n\n');

    const response = await generateWithResilience(ai, (model) => ({
      model,
      contents: prompt,
      config: {
        thinkingConfig: {
          thinkingLevel:
            model === 'gemini-3.1-flash-lite' ? ThinkingLevel.MINIMAL : ThinkingLevel.LOW,
        },
        systemInstruction: [
          'You are MediMate AI, a medical visit preparation assistant helping patients organize notes, understand risk urgency, and choose the right type of clinic or specialist referral.',
          'STRICT MEDICAL SAFETY RULES:',
          '1. NEVER diagnose any disease, illness, or medical condition.',
          '2. NEVER prescribe medications, supplements, or treatments.',
          '3. NEVER recommend changing, stopping, or adjusting any prescribed dosage.',
          '4. NEVER invent or assume missing patient facts (vital signs, test results, medical history not explicitly stated).',
          '5. Clearly identify missing or uncertain information that the patient should clarify with their doctor.',
          '6. Prioritize urgent/emergency medical care instructions whenever emergency warning signs (such as chest pain, breathing trouble, sudden weakness/numbness, confusion, fainting, severe allergic swelling, or uncontrolled bleeding) are present or relevant.',
          '7. Assign riskLevel strictly as one of: "Low Risk", "Moderate Risk", "High Risk", or "Emergency Risk", and match urgencyLevel ("routine", "prompt", "urgent").',
          '8. Suggest the most appropriate type of specialist or care setting in recommendedSpecialist and 2-3 practical referralSuggestions.',
          '9. Write in calm, plain, concise English: keep symptomSummary and riskRationale under 50 words each, each list item under 18 words, and include 5 to 6 practical questions in doctorQuestions.',
          language === 'hi'
            ? '10. LANGUAGE REQUIREMENT: Write all human-readable string fields (symptomSummary, riskRationale, recommendedSpecialist, recommendedAppointmentWindow, referralSuggestions, missingInformation, uncertainDetails, doctorQuestions, urgentWarningSigns, safetyDisclaimer) in clear, natural everyday Hindi (Devanagari script), while keeping riskLevel strictly one of the English enum values ("Low Risk", "Moderate Risk", "High Risk", "Emergency Risk") and urgencyLevel strictly one of ("routine", "prompt", "urgent").'
            : '',
        ]
          .filter(Boolean)
          .join(' '),
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            symptomSummary: {
              type: Type.STRING,
              description:
                'Concise plain-language summary reflecting what the patient reported, without diagnosing.',
            },
            riskLevel: {
              type: Type.STRING,
              enum: ['Low Risk', 'Moderate Risk', 'High Risk', 'Emergency Risk'],
              description: 'Overall symptom urgency risk tier for appointment scheduling.',
            },
            riskRationale: {
              type: Type.STRING,
              description:
                'Brief plain-English reason for this risk level based strictly on reported symptoms, age, and severity.',
            },
            recommendedSpecialist: {
              type: Type.STRING,
              description:
                'Type of doctor or clinic to visit first (e.g., Primary Care Physician, Urgent Care Clinic, ENT Specialist).',
            },
            recommendedAppointmentWindow: {
              type: Type.STRING,
              description:
                'Recommended timing to be seen (e.g., Seek emergency care immediately, Within 24-48 hours, Within 1-2 weeks).',
            },
            referralSuggestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '2 to 4 brief referral and visit-booking tips.',
            },
            missingInformation: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '3 to 4 brief pieces of context a doctor may ask about.',
            },
            uncertainDetails: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '2 to 3 brief unclear parts of patient notes needing clarification.',
            },
            doctorQuestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '5 to 6 concise questions the patient can ask their doctor.',
            },
            urgentWarningSigns: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '3 to 4 concise warning signs requiring urgent/emergency attention.',
            },
            urgencyLevel: {
              type: Type.STRING,
              enum: ['routine', 'prompt', 'urgent'],
              description: 'Triage urgency indicator: urgent, prompt, or routine.',
            },
            safetyDisclaimer: {
              type: Type.STRING,
              description: 'Short non-diagnostic reminder.',
            },
          },
          required: [
            'symptomSummary',
            'riskLevel',
            'riskRationale',
            'recommendedSpecialist',
            'recommendedAppointmentWindow',
            'referralSuggestions',
            'missingInformation',
            'uncertainDetails',
            'doctorQuestions',
            'urgentWarningSigns',
            'urgencyLevel',
            'safetyDisclaimer',
          ],
        },
      },
    }));

    let rawText = '';
    try {
      rawText = (response.text ?? '').trim();
    } catch (textReadErr) {
      console.error('[MediMate /api/symptoms/analyze] Failed reading response.text:', {
        error: getRawErrorMessage(textReadErr),
        promptFeedback: response.promptFeedback,
        finishReason: response.candidates?.[0]?.finishReason,
      });
    }

    const blockedMessage = getBlockedReasonMessage(response);
    if (!rawText) {
      console.error('[MediMate /api/symptoms/analyze] Empty Gemini response:', {
        promptFeedback: response.promptFeedback,
        candidates: response.candidates?.map((c) => ({
          finishReason: c.finishReason,
          finishMessage: c.finishMessage,
        })),
      });
      res.status(502).json({
        error:
          blockedMessage ||
          'Gemini returned an empty response for these symptoms. Please try again or rephrase your notes.',
      });
      return;
    }

    let parsed: Record<string, unknown>;
    try {
      const cleanedJson = stripJsonFences(rawText);
      parsed = JSON.parse(cleanedJson) as Record<string, unknown>;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('Parsed value is not a JSON object.');
      }
    } catch (parseErr) {
      console.error('[MediMate /api/symptoms/analyze] Invalid JSON from Gemini:', {
        parseError: getRawErrorMessage(parseErr),
        finishReason: response.candidates?.[0]?.finishReason,
        promptFeedback: response.promptFeedback,
        rawResponsePreview: rawText.slice(0, 1500),
      });
      res.status(502).json({
        error:
          blockedMessage ||
          'The AI model returned an unstructured response instead of the expected visit report format. Please click Analyze Symptoms again.',
      });
      return;
    }

    const sanitizeList = (val: unknown, max: number): string[] =>
      Array.isArray(val)
        ? val
            .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
            .map((item) => item.trim().slice(0, 300))
            .slice(0, max)
        : [];

    const riskRaw = typeof parsed.riskLevel === 'string' ? parsed.riskLevel.trim() : 'Low Risk';
    const riskLevel = ALLOWED_RISK_LEVELS.has(riskRaw) ? riskRaw : 'Low Risk';

    const urgencyRaw = typeof parsed.urgencyLevel === 'string' ? parsed.urgencyLevel : 'routine';
    const urgencyLevel =
      urgencyRaw === 'urgent' || urgencyRaw === 'prompt' || urgencyRaw === 'routine'
        ? urgencyRaw
        : riskLevel === 'Emergency Risk' || riskLevel === 'High Risk'
        ? 'urgent'
        : riskLevel === 'Moderate Risk'
        ? 'prompt'
        : 'routine';

    res.json({
      symptomSummary:
        typeof parsed.symptomSummary === 'string' && parsed.symptomSummary.trim()
          ? parsed.symptomSummary.trim().slice(0, 2000)
          : `Patient reported ${symptoms} lasting ${duration} (${severity} severity).`,
      riskLevel,
      riskRationale:
        typeof parsed.riskRationale === 'string' && parsed.riskRationale.trim()
          ? parsed.riskRationale.trim().slice(0, 1000)
          : `Assigned ${riskLevel} based on ${severity} self-reported severity over ${duration}.`,
      recommendedSpecialist:
        typeof parsed.recommendedSpecialist === 'string' && parsed.recommendedSpecialist.trim()
          ? parsed.recommendedSpecialist.trim().slice(0, 120)
          : 'Primary Care Physician',
      recommendedAppointmentWindow:
        typeof parsed.recommendedAppointmentWindow === 'string' &&
        parsed.recommendedAppointmentWindow.trim()
          ? parsed.recommendedAppointmentWindow.trim().slice(0, 160)
          : 'Schedule a clinic visit to review these symptoms.',
      referralSuggestions: sanitizeList(parsed.referralSuggestions, 6),
      missingInformation: sanitizeList(parsed.missingInformation, 10),
      uncertainDetails: sanitizeList(parsed.uncertainDetails, 10),
      doctorQuestions: sanitizeList(parsed.doctorQuestions, 7),
      urgentWarningSigns: sanitizeList(parsed.urgentWarningSigns, 10),
      urgencyLevel,
      safetyDisclaimer:
        typeof parsed.safetyDisclaimer === 'string' && parsed.safetyDisclaimer.trim()
          ? parsed.safetyDisclaimer.trim().slice(0, 500)
          : 'MediMate AI helps you organize notes for your appointment. It does not diagnose conditions, prescribe treatment, or replace medical care.',
    });
  } catch (err) {
    const formatted = formatReadableError(err);
    if (formatted.status >= 500) {
      console.error('Error in /api/symptoms/analyze:', err);
    } else {
      console.warn(`[MediMate /api/symptoms/analyze] (${formatted.status}): ${formatted.message}`);
    }
    res.status(formatted.status).json({ error: formatted.message });
  }
}
