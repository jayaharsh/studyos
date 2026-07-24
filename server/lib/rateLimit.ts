import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Daily AI request allowance per user. Applies to the three expensive LLM
 * routes: /chat, /analyze-pdf, /generate-quiz.
 *
 * Override with AI_DAILY_LIMIT — raise it locally so development doesn't burn
 * the production allowance.
 *
 * There is no paid tier yet: `profiles` has no plan/tier column and payments
 * are unbuilt (see the Razorpay item in TODO.md P4). Once that ships, read the
 * tier here and return an unlimited quota for Pro users.
 */
const DEFAULT_DAILY_LIMIT = 5;

function dailyLimit(): number {
  const raw = Number(process.env.AI_DAILY_LIMIT);
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : DEFAULT_DAILY_LIMIT;
}

export interface QuotaResult {
  allowed: boolean;
  used: number;
  quota: number;
}

/**
 * Consume one unit of the caller's daily AI quota.
 *
 * Counting and enforcement both happen inside a single Postgres function so
 * concurrent requests can't race past the limit. If the quota check itself
 * fails (RPC missing, database unreachable) we fail OPEN and let the request
 * through — a metering outage should degrade billing accuracy, not take the
 * whole product down.
 */
export async function consumeAiQuota(
  supabase: SupabaseClient,
  userId: string
): Promise<QuotaResult> {
  const quota = dailyLimit();

  const { data, error } = await supabase.rpc('consume_ai_quota', {
    p_user_id: userId,
    p_limit: quota,
  });

  if (error) {
    console.error('[rateLimit] quota check failed, allowing request:', error.message);
    return { allowed: true, used: 0, quota };
  }

  // The RPC returns a single-row table.
  const row = Array.isArray(data) ? data[0] : data;
  if (!row || typeof row.allowed !== 'boolean') {
    console.error('[rateLimit] unexpected RPC shape, allowing request');
    return { allowed: true, used: 0, quota };
  }

  return { allowed: row.allowed, used: Number(row.used) || 0, quota: Number(row.quota) || quota };
}

/** Body returned to the client on a 429. */
export function quotaExceededBody(result: QuotaResult) {
  return {
    error: `You've used all ${result.quota} AI requests for today. Your quota resets tomorrow.`,
    used: result.used,
    quota: result.quota,
    limitReached: true,
  };
}
