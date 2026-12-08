function waitMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isServerStartingSplash(html: string): boolean {
  const lower = html.toLowerCase();
  return lower.includes('<title>starting server') || lower.includes('starting server...');
}

const REQUEST_TIMEOUT_MS = 58_000;

export async function postJsonApi<T>(url: string, body: unknown): Promise<T> {
  const maxWakeAttempts = 4;

  for (let attempt = 1; attempt <= maxWakeAttempts; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    let response: Response;
    try {
      response = await fetch(url, {
        method: 'POST',
        credentials: 'same-origin',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(body),
      });
    } catch (err) {
      clearTimeout(timer);
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw new Error(
          'The request timed out while waiting for the AI server. Please try again.'
        );
      }
      throw new Error(
        'Unable to reach the MediMate server. Please check your connection and try again.'
      );
    } finally {
      clearTimeout(timer);
    }

    const contentType = response.headers.get('content-type') || '';
    const rawText = await response.text();
    const trimmed = rawText.trim();

    if (
      trimmed.startsWith('<') ||
      (!contentType.includes('application/json') && trimmed.startsWith('<!'))
    ) {
      // AI Studio preview proxy returns a "Starting Server..." HTML splash page (HTTP 200)
      // while the Node backend is waking up or restarting. Retry automatically before failing.
      if (isServerStartingSplash(trimmed) && attempt < maxWakeAttempts) {
        await waitMs(2500);
        continue;
      }

      if (isServerStartingSplash(trimmed)) {
        throw new Error(
          'The app server is still starting up. Please wait 5 seconds and click again.'
        );
      }

      console.error('[MediMate API Client] Received HTML instead of JSON:', {
        requestedUrl: url,
        resolvedUrl: response.url,
        redirected: response.redirected,
        status: response.status,
        contentType,
        bodyPreview: trimmed.slice(0, 300),
      });

      if (response.redirected) {
        throw new Error(
          `Your preview session redirected while calling ${url} (HTTP ${response.status}). Please refresh the page and try again.`
        );
      }

      throw new Error(
        `The API returned a web page instead of JSON (HTTP ${response.status}). Please refresh the page and try again.`
      );
    }

    let parsed: (T & { error?: string }) | null = null;
    if (trimmed) {
      try {
        parsed = JSON.parse(trimmed) as T & { error?: string };
      } catch (err) {
        console.error('[MediMate API Client] Failed to parse JSON response:', {
          requestedUrl: url,
          status: response.status,
          contentType,
          error: err instanceof Error ? err.message : String(err),
          bodyPreview: trimmed.slice(0, 300),
        });
        throw new Error(
          `Unable to read server response (HTTP ${response.status}). Please try again.`
        );
      }
    }

    if (!response.ok) {
      throw new Error(parsed?.error || `Request failed with status ${response.status}.`);
    }

    if (!parsed) {
      throw new Error('Server returned an empty response. Please try again.');
    }

    return parsed;
  }

  throw new Error('The app server is still starting up. Please wait a few seconds and try again.');
}
