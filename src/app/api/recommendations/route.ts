// app/api/recommendations/route.ts
import { NextRequest } from 'next/server';
import { BACKEND_URL, backendHeaders } from '@/lib/backend';
import { MediaType } from '@/types/content';

export const runtime = 'edge';

// Proxies the backend's NDJSON stream unchanged; the page parses the events (see StreamEvent).
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { query, history, media_types = [MediaType.MOVIE], web_search = false, include_seen = false } = body;

    if (!query) {
      return new Response(
        JSON.stringify({ error: 'Query parameter is required' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const requestBody: Record<string, unknown> = { query, media_types, web_search, include_seen };
    if (history && history.length > 0) {
      requestBody.history = history;
    }

    const response = await fetch(`${BACKEND_URL}/api/recommendations/`, {
      method: 'POST',
      // The sign-in token, when there is one, lets the backend label results and skip seen items
      headers: backendHeaders(req, {
        'Content-Type': 'application/json',
        ...(req.headers.get('authorization') ? { Authorization: req.headers.get('authorization') as string } : {}),
      }),
      body: JSON.stringify(requestBody),
      signal: req.signal, // stop the backend work when the user navigates away
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      // A string detail is meant for users; FastAPI validation errors (a list) are internal
      const detail = typeof errorData.detail === 'string' ? errorData.detail : null;
      return new Response(
        JSON.stringify({ error: detail || 'Failed to fetch recommendations' }),
        { status: response.status, headers: { 'Content-Type': 'application/json' } }
      );
    }

    return new Response(response.body, {
      headers: { 'Content-Type': 'application/x-ndjson' }
    });
  } catch (error) {
    console.error('Error in recommendations API route:', error);
    return new Response(
      JSON.stringify({ error: 'An unexpected error occurred' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
