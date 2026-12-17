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
  const env = context?.env || {};
  const token = (env.DEEPSEEK_API_KEY || '').trim();
  return json({
    review: !!token,
    limit: env.RATE_LIMIT_KV ? 'daily' : 'instance',
  });
}
