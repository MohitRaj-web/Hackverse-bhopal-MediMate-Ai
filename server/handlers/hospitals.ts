import type { Request, Response } from 'express';
import { ThinkingLevel, Type } from '@google/genai';
import {
  formatReadableError,
  generateWithResilience,
  getBlockedReasonMessage,
  getGeminiClient,
  getRawErrorMessage,
  isQuotaOrRateLimitError,
  isTransientHighDemandError,
  stripJsonFences,
} from '../lib/gemini';
import { checkRateLimit, isPlainObject, sanitizeExternalUrl } from '../lib/security';

let mapsGroundingCooldownUntil = 0;

export async function handleHospitalsNearby(req: Request, res: Response): Promise<void> {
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

    const locationText = typeof body.location === 'string' ? body.location.trim().slice(0, 140) : '';
    const language = body.language === 'hi' ? 'hi' : 'en';
    const careType =
      typeof body.careType === 'string' && body.careType.trim()
        ? body.careType.trim().slice(0, 100)
        : 'hospitals and urgent care clinics';
    const riskLevel = typeof body.riskLevel === 'string' ? body.riskLevel.trim().slice(0, 40) : '';
    const rawLat =
      typeof body.lat === 'number' && Number.isFinite(body.lat) && body.lat >= -90 && body.lat <= 90
        ? body.lat
        : null;
    const rawLng =
      typeof body.lng === 'number' &&
      Number.isFinite(body.lng) &&
      body.lng >= -180 &&
      body.lng <= 180
        ? body.lng
        : null;
    const lat = rawLat !== null && rawLng !== null ? rawLat : null;
    const lng = rawLat !== null && rawLng !== null ? rawLng : null;

    if (!locationText && (lat === null || lng === null)) {
      res.status(400).json({
        error: 'Please enter a city/neighborhood or allow browser location to find nearby hospitals.',
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Gemini API key is not configured on the server. Please add GEMINI_API_KEY in environment settings.',
      });
      return;
    }

    const locationPrompt =
      lat !== null && lng !== null
        ? `near my current coordinates (${lat.toFixed(4)}, ${lng.toFixed(4)})${
            locationText ? ` around ${locationText}` : ''
          }`
        : `in or near ${locationText}`;

    const riskContext = riskLevel ? ` The patient's current symptom risk level is ${riskLevel}.` : '';
    const langInstruction =
      language === 'hi'
        ? ' Respond in clear, everyday Hindi (Devanagari script) for the summary and service notes while keeping exact official clinic/hospital names.'
        : '';
    const prompt = `Find real nearby ${careType} ${locationPrompt}.${riskContext} List up to 6 verified hospitals or medical clinics with brief helpful notes on what type of care each offers (such as 24/7 emergency department, urgent care, or outpatient specialist clinic). Keep descriptions concise and plain-language.${langInstruction}`;

    let summaryText = '';
    const seenUris = new Set<string>();
    const places: { title: string; uri: string; snippet?: string }[] = [];
    let groundingNote: string | null = null;
    let shouldUseStandardFallback = Date.now() < mapsGroundingCooldownUntil;

    if (!shouldUseStandardFallback) {
      try {
        const response = await generateWithResilience(ai, (model) => ({
          model,
          contents: prompt,
          config: {
            tools: [{ googleMaps: {} }],
            ...(lat !== null && lng !== null
              ? {
                  toolConfig: {
                    retrievalConfig: {
                      latLng: {
                        latitude: lat,
                        longitude: lng,
                      },
                    },
                  },
                }
              : {}),
          },
        }));

        try {
          summaryText = (response.text ?? '').trim();
        } catch (readErr) {
          console.error('[MediMate /api/hospitals/nearby] Failed reading response.text:', {
            error: getRawErrorMessage(readErr),
            promptFeedback: response.promptFeedback,
          });
        }

        const blockedHospitalMsg = getBlockedReasonMessage(response);
        const rawChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];

        for (const chunk of rawChunks) {
          const mapsChunk = (chunk as {
            maps?: {
              uri?: string;
              title?: string;
              placeAnswerSources?: { reviewSnippets?: { content?: string }[] };
            };
          }).maps;
          const safeUri = sanitizeExternalUrl(mapsChunk?.uri);
          const safeTitle =
            typeof mapsChunk?.title === 'string' ? mapsChunk.title.trim().slice(0, 200) : '';
          if (safeUri && safeTitle && !seenUris.has(safeUri)) {
            seenUris.add(safeUri);
            const firstSnippet =
              typeof mapsChunk?.placeAnswerSources?.reviewSnippets?.[0]?.content === 'string'
                ? mapsChunk.placeAnswerSources.reviewSnippets[0].content.trim().slice(0, 300)
                : undefined;
            places.push({
              title: safeTitle,
              uri: safeUri,
              snippet: firstSnippet,
            });
          }
        }

        if (!summaryText && places.length === 0 && blockedHospitalMsg) {
          console.error('[MediMate /api/hospitals/nearby] Blocked or empty response:', {
            promptFeedback: response.promptFeedback,
            finishReason: response.candidates?.[0]?.finishReason,
          });
          res.status(502).json({ error: blockedHospitalMsg });
          return;
        }
      } catch (mapsErr) {
        if (isQuotaOrRateLimitError(mapsErr) || isTransientHighDemandError(mapsErr)) {
          mapsGroundingCooldownUntil = Date.now() + 2 * 60_000;
          shouldUseStandardFallback = true;
          console.warn(
            '[MediMate /api/hospitals/nearby] Google Maps grounding unavailable/quota-limited; falling back to standard Gemini directory generation.'
          );
        } else {
          throw mapsErr;
        }
      }
    }

    if (shouldUseStandardFallback) {
      const fallbackPrompt = [
        `List up to 6 well-known real ${careType} ${locationPrompt}.${riskContext}`,
        'Provide a brief 2-sentence overview plus each facility name, neighborhood/address hint, and care services offered.',
        'Do NOT invent phone numbers or claim live open/closed status.',
        language === 'hi'
          ? 'Write overview and servicesNote in clear everyday Hindi (Devanagari script); keep official facility names recognizable.'
          : '',
      ]
        .filter(Boolean)
        .join(' ');

      const fallbackResponse = await generateWithResilience(ai, (model) => ({
        model,
        contents: fallbackPrompt,
        config: {
          thinkingConfig: {
            thinkingLevel:
              model === 'gemini-3.1-flash-lite' ? ThinkingLevel.MINIMAL : ThinkingLevel.LOW,
          },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              overview: {
                type: Type.STRING,
                description: 'Brief plain-language guidance on choosing local care options.',
              },
              facilities: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    areaHint: { type: Type.STRING },
                    servicesNote: { type: Type.STRING },
                  },
                  required: ['name', 'servicesNote'],
                },
              },
            },
            required: ['overview', 'facilities'],
          },
        },
      }));

      const rawFallback = stripJsonFences((fallbackResponse.text ?? '').trim());
      if (!rawFallback) {
        const blockedMsg = getBlockedReasonMessage(fallbackResponse);
        res.status(502).json({
          error:
            blockedMsg ||
            'Unable to retrieve nearby medical centers right now. Please try again shortly.',
        });
        return;
      }

      let parsedFallback: {
        overview?: unknown;
        facilities?: unknown[];
      };
      try {
        parsedFallback = JSON.parse(rawFallback) as {
          overview?: unknown;
          facilities?: unknown[];
        };
      } catch (parseErr) {
        console.warn('[MediMate /api/hospitals/nearby] Fallback JSON parse failed:', parseErr);
        res.status(502).json({
          error:
            'The AI service returned an unreadable hospital list format. Please try searching again.',
        });
        return;
      }

      summaryText =
        typeof parsedFallback.overview === 'string' && parsedFallback.overview.trim()
          ? parsedFallback.overview.trim().slice(0, 1200)
          : `Suggested ${careType} ${locationPrompt}. Open Maps on any card to verify hours and distance.`;

      const facilityList = Array.isArray(parsedFallback.facilities)
        ? parsedFallback.facilities.slice(0, 6)
        : [];
      for (const item of facilityList) {
        if (!isPlainObject(item)) continue;
        const name = typeof item.name === 'string' ? item.name.trim().slice(0, 160) : '';
        if (!name) continue;
        const areaHint =
          typeof item.areaHint === 'string' ? item.areaHint.trim().slice(0, 120) : '';
        const servicesNote =
          typeof item.servicesNote === 'string' ? item.servicesNote.trim().slice(0, 260) : '';
        const mapsQuery = [name, areaHint || locationText].filter(Boolean).join(', ');
        const searchUri = sanitizeExternalUrl(
          `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}`
        );
        if (searchUri && !seenUris.has(searchUri)) {
          seenUris.add(searchUri);
          places.push({
            title: name,
            uri: searchUri,
            snippet: [areaHint, servicesNote].filter(Boolean).join(' — '),
          });
        }
      }

      groundingNote =
        'Live Google Maps grounding quota is currently unavailable on your API key, so MediMate AI generated local care suggestions with Gemini. Tap Maps on any clinic to confirm live hours and directions.';
    }

    res.json({
      summaryText: summaryText || 'Here are nearby medical centers found for your area.',
      places,
      groundingNote,
    });
  } catch (err) {
    const formatted = formatReadableError(err);
    if (formatted.status >= 500) {
      console.error('Error in /api/hospitals/nearby:', err);
    } else {
      console.warn(`[MediMate /api/hospitals/nearby] (${formatted.status}): ${formatted.message}`);
    }
    res.status(formatted.status).json({ error: formatted.message });
  }
}
