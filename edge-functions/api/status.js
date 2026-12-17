const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=UTF-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });

export async function onRequest(context) {
  try {
    const env = context?.env || {};
    const raw = env.DEEPSEEK_API_KEY;
    const token = typeof raw === 'string' ? raw.trim() : '';
    return json({
      review: !!token,
      limit: env.RATE_LIMIT_KV ? 'daily' : 'instance',
    });
  } catch (err) {
    return json({ review: false, limit: 'instance', err: String(err?.message || err) }, 200);
  }
}
