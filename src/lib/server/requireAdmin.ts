import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { apiJsonError } from '@/lib/api/apiJsonError';
import { getAdminUserProfile } from '@/lib/server/adminUserProfile';
import { requireBearerUid } from '@/lib/server/bearerAuth';

export async function requireAdmin(
  request: NextRequest
): Promise<{ ok: true; uid: string } | { ok: false; response: NextResponse }> {
  const auth = await requireBearerUid(request);
  if (!auth.ok) return auth;
  const profile = await getAdminUserProfile(auth.uid);
  if (!profile || profile.role !== 'admin') {
    return { ok: false, response: apiJsonError(403, 'FORBIDDEN', '管理者のみ利用できます') };
  }
  return { ok: true, uid: auth.uid };
}
