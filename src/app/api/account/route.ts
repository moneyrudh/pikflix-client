// app/api/account/route.ts
import { NextRequest } from 'next/server';
import { BACKEND_URL, backendHeaders } from '@/lib/backend';

export const runtime = 'edge';

// Delete the signed-in account and all its chats
export async function DELETE(req: NextRequest) {
  const authorization = req.headers.get('authorization');
  if (!authorization) {
    return Response.json({ error: 'Not signed in' }, { status: 401 });
  }
  try {
    const response = await fetch(`${BACKEND_URL}/api/account`, { method: 'DELETE', headers: backendHeaders(req, { Authorization: authorization }) });
    if (!response.ok) {
      return Response.json({ error: "Couldn't delete your account" }, { status: response.status });
    }
    return new Response(null, { status: 204 });
  } catch (error) {
    console.error('Error in account API route:', error);
    return Response.json({ error: 'An unexpected error occurred' }, { status: 500 });
  }
}
