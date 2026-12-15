// app/api/library/route.ts
import { NextRequest } from 'next/server';
import { BACKEND_URL, backendHeaders } from '@/lib/backend';

export const runtime = 'edge';

// One page of the saved or seen list (list, media_types, rating, q, offset, limit pass through)
export async function GET(req: NextRequest) {
  const authorization = req.headers.get('authorization');
  if (!authorization) {
    return Response.json({ error: 'Not signed in' }, { status: 401 });
  }
  try {
    const response = await fetch(`${BACKEND_URL}/api/library?${req.nextUrl.searchParams.toString()}`, {
      headers: backendHeaders(req, { Authorization: authorization }),
    });
    if (!response.ok) {
      return Response.json({ error: "Couldn't load your library" }, { status: response.status });
    }
    return Response.json(await response.json());
  } catch (error) {
    console.error('Error in library API route:', error);
    return Response.json({ error: 'An unexpected error occurred' }, { status: 500 });
  }
}
