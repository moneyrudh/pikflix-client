// app/api/library/[ref]/route.ts
import { NextRequest } from 'next/server';
import { BACKEND_URL, backendHeaders } from '@/lib/backend';

export const runtime = 'edge';

const REF = /^(movie|show|book|paper):[A-Za-z0-9._-]{1,64}$/; // anything else never reaches the backend

// Save/unsave, mark seen/unseen, or rate an item
export async function PUT(req: NextRequest, { params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  const decoded = decodeURIComponent(ref);
  if (!REF.test(decoded)) {
    return Response.json({ error: 'Not an item' }, { status: 400 });
  }
  const authorization = req.headers.get('authorization');
  if (!authorization) {
    return Response.json({ error: 'Not signed in' }, { status: 401 });
  }
  try {
    const body = await req.json();
    const response = await fetch(`${BACKEND_URL}/api/library/${encodeURIComponent(decoded)}`, {
      method: 'PUT',
      headers: backendHeaders(req, { 'Content-Type': 'application/json', Authorization: authorization }),
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const detail = typeof data.detail === 'string' ? data.detail : null;
      return Response.json({ error: detail || "Couldn't update your library" }, { status: response.status });
    }
    return Response.json(data);
  } catch (error) {
    console.error('Error in library item API route:', error);
    return Response.json({ error: 'An unexpected error occurred' }, { status: 500 });
  }
}
