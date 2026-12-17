import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequest as statusHandler } from '../edge-functions/api/status.js';
import { onRequest as reviewHandler, verified, allow } from '../edge-functions/api/review.js';

test('status reports review=false when key missing, true when set', async () => {
  const resOff = await statusHandler({ request: new Request('https://example.com/api/status'), env: {} });
  assert.equal(resOff.status, 200);
  assert.deepEqual(await resOff.json(), { review: false, limit: 'instance' });

  const resOn = await statusHandler({
    request: new Request('https://example.com/api/status'),
    env: { DEEPSEEK_API_KEY: 'test-key' },
  });
  assert.deepEqual(await resOn.json(), { review: true, limit: 'instance' });
});

test('review rejects non-POST and missing key gracefully', async () => {
  const resGet = await reviewHandler({ request: new Request('https://example.com/api/review'), env: {} });
  assert.equal(resGet.status, 405);
  assert.deepEqual(await resGet.json(), { mode: 'local', reason: 'method' });

  const req = new Request('https://example.com/api/review', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://example.com' },
    body: JSON.stringify({ topic: 'Work from home', transcript: 'I think working from home is very good for me.' }),
  });
  const resNoKey = await reviewHandler({ request: req, env: {} });
  assert.equal(resNoKey.status, 503);
  assert.deepEqual(await resNoKey.json(), { mode: 'local', reason: 'offline' });
});

test('verified keeps valid spoken upgrades and rejects essay/score leakage', () => {
  const transcript = 'I am very tired after work and my laptop is very useful for my study.';
  const ok = verified(
    {
      items: [
        {
          original: 'very tired after work',
          intent: '下班后很累',
          upgrade: 'worn out after work（口语，形容累极了）',
          why: '比 very tired 更自然。',
        },
        {
          original: 'very useful',
          intent: '很实用',
          upgrade: 'comes in handy（口语，派上用场）',
          why: '日常口语高频表达。',
        },
      ],
    },
    transcript
  );
  assert.equal(ok?.length, 2);

  const bad = verified(
    {
      items: [
        {
          original: 'very useful',
          intent: '重要',
          upgrade: 'indispensable（书面）',
          why: '雅思7分高分词。',
        },
        {
          original: 'very tired after work',
          intent: '很累',
          upgrade: 'worn out（口语）',
          why: '更地道。',
        },
      ],
    },
    transcript
  );
  assert.equal(bad, null);
});

test('rate limiter allows 10 per day per IP and blocks 11th', async () => {
  const env = { DEEPSEEK_API_KEY: 'unit-test-secret' };
  const now = Date.UTC(2026, 11, 17, 6, 0, 0);
  for (let i = 0; i < 10; i++) {
    assert.equal(await allow(env, '1.2.3.4', now), true);
  }
  assert.equal(await allow(env, '1.2.3.4', now), false);
  assert.equal(await allow(env, '5.6.7.8', now), true);
});
