import { NextRequest, NextResponse } from 'next/server';
import { GoogleAuth } from 'google-auth-library';
import { guardAiEntitlement } from '@/lib/server/aiEntitlementGate';
import {
  buildFreeWritePrompt,
  countFreeWriteChars,
  FREE_WRITE_MAX_CHARS,
  FREE_WRITE_MAX_OUTPUT_TOKENS,
  FREE_WRITE_MIN_CHARS,
  parseFreeWriteAiResponse,
} from '@/lib/eveningFreeWriteAi';
import { getAdminUserProfile } from '@/lib/server/adminUserProfile';
import { requireBearerUid } from '@/lib/server/bearerAuth';
import { recordAiUsageFromRequest } from '@/lib/server/aiUsageStore';

type FreeWriteRequestBody = {
  freeText?: unknown;
  /** 朝の行動目標・行動内容と晩の満足度（参照用） */
  actionReferenceText?: unknown;
};

export const runtime = 'nodejs';
export const maxDuration = 60;

const GCP_SA_KEY_JSON_ENV = 'GCP_SA_KEY_JSON';

function buildGoogleAuth(): GoogleAuth {
  const json = process.env[GCP_SA_KEY_JSON_ENV];
  if (!json || !json.trim()) {
    return new GoogleAuth({ scopes: ['https://www.googleapis.com/auth/cloud-platform'] });
  }
  let parsed: { client_email?: string; private_key?: string };
  try {
    parsed = JSON.parse(json) as typeof parsed;
  } catch {
    throw new Error(`${GCP_SA_KEY_JSON_ENV} は有効な JSON 文字列ではありません。`);
  }
  if (!parsed.client_email || !parsed.private_key) {
    throw new Error(`${GCP_SA_KEY_JSON_ENV} に必要なキー（client_email/private_key）が不足しています。`);
  }
  return new GoogleAuth({
    credentials: parsed,
    scopes: ['https://www.googleapis.com/auth/cloud-platform'],
  });
}

function isTimeout(e: unknown): boolean {
  return e instanceof Error && (e.name === 'TimeoutError' || e.name === 'AbortError');
}

export async function POST(request: NextRequest) {
  const gate = await guardAiEntitlement(request, 'kizuki.morning_evening.ai_comment');
  if (gate) return gate;

  let body: FreeWriteRequestBody;
  try {
    body = (await request.json()) as FreeWriteRequestBody;
  } catch {
    return NextResponse.json({ error: 'リクエスト形式が不正です。' }, { status: 400 });
  }

  const freeText = typeof body.freeText === 'string' ? body.freeText.trim() : '';
  const actionReferenceText =
    typeof body.actionReferenceText === 'string' ? body.actionReferenceText.trim() : '';
  const freeChars = countFreeWriteChars(freeText);
  if (freeChars < FREE_WRITE_MIN_CHARS) {
    return NextResponse.json(
      { error: `今日の振り返りは ${FREE_WRITE_MIN_CHARS} 文字以上書いてから実行してください（現在 ${freeChars} 文字）。` },
      { status: 400 }
    );
  }
  if (freeChars > FREE_WRITE_MAX_CHARS) {
    return NextResponse.json(
      { error: `今日の振り返りは ${FREE_WRITE_MAX_CHARS} 文字以内にしてください（現在 ${freeChars} 文字）。` },
      { status: 400 }
    );
  }

  const project = process.env.GOOGLE_CLOUD_PROJECT;
  const location = process.env.GOOGLE_CLOUD_LOCATION || 'asia-northeast1';
  const model = process.env.VERTEX_AI_GEMINI_MODEL || 'gemini-3.8-flash';
  if (!project) {
    return NextResponse.json(
      { error: 'サーバ設定不足: GOOGLE_CLOUD_PROJECT を設定してください。' },
      { status: 500 }
    );
  }

  let clientDisplayName: string | null = null;
  try {
    const auth = await requireBearerUid(request);
    if (auth.ok) {
      const profile = await getAdminUserProfile(auth.uid);
      clientDisplayName = profile?.displayName?.trim() || null;
    }
  } catch (e) {
    console.warn('ai/evening-free-write: displayName lookup failed', e);
  }

  const prompt = buildFreeWritePrompt({ freeText, actionReferenceText, clientDisplayName });

  try {
    const client = await buildGoogleAuth().getClient();
    const accessToken = (await client.getAccessToken()).token;
    if (!accessToken) {
      return NextResponse.json({ error: 'Google認証トークンの取得に失敗しました。' }, { status: 500 });
    }

    const modelResource = `projects/${project}/locations/${location}/publishers/google/models/${model}`;
    const endpoint = `https://aiplatform.googleapis.com/v1/${modelResource}:generateContent`;
    const callStarted = Date.now();
    const aiRes = await fetch(endpoint, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          maxOutputTokens: FREE_WRITE_MAX_OUTPUT_TOKENS,
          temperature: 0.4,
          topP: 0.9,
          responseMimeType: 'application/json',
        },
      }),
      signal: AbortSignal.timeout(55000),
      cache: 'no-store',
    });

    const rawBody = await aiRes.text();
    let aiJson: {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> }; finishReason?: string }>;
      promptFeedback?: { blockReason?: string };
      error?: { message?: string };
      usageMetadata?: {
        totalTokenCount?: number;
        promptTokenCount?: number;
        candidatesTokenCount?: number;
        thoughtsTokenCount?: number;
      };
    } = {};
    try {
      aiJson = rawBody ? (JSON.parse(rawBody) as typeof aiJson) : {};
    } catch {
      await recordAiUsageFromRequest(request, {
        feature: 'evening_free_write',
        model,
        status: 'error',
        durationMs: Date.now() - callStarted,
        inputChars: freeChars,
      });
      return NextResponse.json(
        { error: `Vertex AI からの応答を解釈できませんでした（HTTP ${aiRes.status}）。` },
        { status: 502 }
      );
    }
    if (!aiRes.ok) {
      const detail = aiJson.error?.message || 'Vertex AI API の呼び出しに失敗しました。';
      console.error('ai/evening-free-write: vertex error', aiRes.status, detail);
      await recordAiUsageFromRequest(request, {
        feature: 'evening_free_write',
        model,
        status: 'error',
        usage: aiJson.usageMetadata,
        durationMs: Date.now() - callStarted,
        inputChars: freeChars,
      });
      return NextResponse.json({ error: `Vertex AI エラー（${aiRes.status}）: ${detail}` }, { status: 502 });
    }
    const blockReason = aiJson.promptFeedback?.blockReason;
    if (blockReason) {
      await recordAiUsageFromRequest(request, {
        feature: 'evening_free_write',
        model,
        status: 'blocked',
        usage: aiJson.usageMetadata,
        durationMs: Date.now() - callStarted,
        inputChars: freeChars,
      });
      return NextResponse.json(
        { error: `入力がポリシーにより処理されませんでした（${blockReason}）。表現を変えて再試行してください。` },
        { status: 422 }
      );
    }

    const text =
      aiJson.candidates?.[0]?.content?.parts
        ?.map((p) => (typeof p.text === 'string' ? p.text : ''))
        .join('')
        .trim() || '';
    const result = parseFreeWriteAiResponse(text);
    if (!result || (!result.comment && Object.values(result.fields).every((v) => !v))) {
      console.error(
        'ai/evening-free-write: unparsable response',
        aiJson.candidates?.[0]?.finishReason,
        text.slice(0, 500)
      );
      await recordAiUsageFromRequest(request, {
        feature: 'evening_free_write',
        model,
        status: 'error',
        usage: aiJson.usageMetadata,
        durationMs: Date.now() - callStarted,
        inputChars: freeChars,
        outputChars: text.length,
      });
      return NextResponse.json(
        { error: 'Aiの整理結果を読み取れませんでした。時間をおいて再実行してください。' },
        { status: 502 }
      );
    }

    const usageTotalTokenCount =
      typeof aiJson.usageMetadata?.totalTokenCount === 'number'
        ? aiJson.usageMetadata.totalTokenCount
        : undefined;
    const comment =
      result.comment && usageTotalTokenCount
        ? `${result.comment}\n（使用トークン合計: ${usageTotalTokenCount}）`
        : result.comment;

    await recordAiUsageFromRequest(request, {
      feature: 'evening_free_write',
      model,
      status: 'success',
      usage: aiJson.usageMetadata,
      durationMs: Date.now() - callStarted,
      inputChars: freeChars,
      outputChars: text.length,
    });
    return NextResponse.json({ fields: result.fields, comment, usageTotalTokenCount });
  } catch (e) {
    console.error('ai/evening-free-write route error:', e);
    if (isTimeout(e)) {
      await recordAiUsageFromRequest(request, {
        feature: 'evening_free_write',
        model,
        status: 'timeout',
        durationMs: 0,
      });
      return NextResponse.json(
        { error: 'Aiの整理がタイムアウトしました。再実行してください。' },
        { status: 504 }
      );
    }
    const detail = e instanceof Error ? `${e.name}: ${e.message}` : '不明なエラー';
    return NextResponse.json({ error: `Aiの整理に失敗しました: ${detail}` }, { status: 502 });
  }
}
