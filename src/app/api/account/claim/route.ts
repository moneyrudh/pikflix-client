// app/api/account/claim/route.ts
import { NextRequest } from 'next/server';
import { BACKEND_URL, backendHeaders } from '@/lib/backend';

export const runtime = 'edge';

// Move a guest's chats into the account just signed in to (the guest's token proves they were theirs)
export async function POST(req: NextRequest) {
  const authorization = req.headers.get('authorization');
  if (!authorization) {
    return Response.json({ error: 'Not signed in' }, { status: 401 });
  }
  try {
    const { guest_token } = await req.json();
    const response = await fetch(`${BACKEND_URL}/api/account/claim`, {
      method: 'POST',
      headers: backendHeaders(req, { 'Content-Type': 'application/json', Authorization: authorization }),
      body: JSON.stringify({ guest_token }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const detail = typeof data.detail === 'string' ? data.detail : null;
      return Response.json({ error: detail || "Couldn't move your chats" }, { status: response.status });
    }
    return Response.json(data);
  } catch (error) {
    console.error('Error in account claim API route:', error);
    return Response.json({ error: 'An unexpected error occurred' }, { status: 500 });
  }
}
