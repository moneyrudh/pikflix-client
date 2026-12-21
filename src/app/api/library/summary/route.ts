// app/api/library/summary/route.ts
import { NextRequest } from 'next/server';
import { BACKEND_URL, backendHeaders } from '@/lib/backend';

export const runtime = 'edge';

// How many saved and seen items the user has
export async function GET(req: NextRequest) {
  const authorization = req.headers.get('authorization');
  if (!authorization) {
    return Response.json({ error: 'Not signed in' }, { status: 401 });
  }
  try {
    const response = await fetch(`${BACKEND_URL}/api/library/summary`, { headers: backendHeaders(req, { Authorization: authorization }) });
    if (!response.ok) {
      return Response.json({ error: "Couldn't load your library" }, { status: response.status });
    }
    return Response.json(await response.json());
  } catch (error) {
    console.error('Error in library summary API route:', error);
    return Response.json({ error: 'An unexpected error occurred' }, { status: 500 });
  }
}
