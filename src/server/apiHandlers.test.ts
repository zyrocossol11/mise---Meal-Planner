import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import type { IncomingMessage } from 'node:http';
import {
  getHealthPayload,
  handleCustomizeMealPayload,
  handleLivePricesPayload,
  readNodeJsonBody,
} from './apiHandlers.mjs';

test('getHealthPayload exposes status without leaking credentials', () => {
  const health = getHealthPayload();
  assert.equal(health.ok, true);
  assert.equal(typeof health.pricingProvider, 'string');
  assert.equal(typeof health.aiConfigured, 'boolean');
  assert.equal(JSON.stringify(health).includes('AIza'), false);
});

test('handleLivePricesPayload validates items, aggregates live store feeds, and handles upstream outages', async () => {
  const emptyRes = await handleLivePricesPayload({ zipCode: '34710', items: [] });
  assert.equal(emptyRes.status, 400);

  const mockFetcher = async (keywords: string) => {
    if (keywords.includes('bonfile')) {
      return [
        {
          title: 'Erpiliç Piliç Bonfile 1 Kg',
          main_category: 'Beyaz Et',
          refinedVolumeOrWeight: '1 Kg',
          productDepotInfoList: [
            { marketAdi: 'migros', price: 250 },
            { marketAdi: 'bim', price: 220 },
          ],
        },
      ];
    }
    return [];
  };

  const okRes = await handleLivePricesPayload(
    {
      zipCode: '06420',
      region: 'Ankara',
      items: [{ key: 'chicken_breast', name: 'Tavuk Göğsü', packUnit: '600 g', fallbackPrice: 175 }],
    },
    mockFetcher
  );

  assert.equal(okRes.status, 200);
  const body = okRes.body as {
    zipCode: string;
    matchedItemsCount: number;
    pricesByStore: Record<string, Record<string, number>>;
    sources: { uri: string }[];
  };
  assert.equal(body.zipCode, '06420');
  assert.equal(body.matchedItemsCount, 1);
  assert.equal(body.pricesByStore.migros.chicken_breast, 150);
  assert.equal(body.pricesByStore.bim.chicken_breast, 132);
  assert.ok(body.sources.every((s) => s.uri.startsWith('https://')));

  const downRes = await handleLivePricesPayload(
    {
      zipCode: '34710',
      items: [{ key: 'chicken_breast', name: 'Tavuk Göğsü', packUnit: '600 g', fallbackPrice: 175 }],
    },
    async () => {
      throw new Error('Upstream unavailable');
    }
  );
  assert.equal(downRes.status, 502);
});

test('handleCustomizeMealPayload validates prompt presence and key configuration', async () => {
  const prevKey = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = '';
  try {
    const noKey = await handleCustomizeMealPayload({ prompt: 'Quick chicken soup' });
    assert.equal(noKey.status, 503);

    process.env.GEMINI_API_KEY = 'test-placeholder-only';
    const shortPrompt = await handleCustomizeMealPayload({ prompt: 'hi' });
    assert.equal(shortPrompt.status, 400);

    const longPrompt = await handleCustomizeMealPayload({ prompt: 'a'.repeat(650) });
    assert.equal(longPrompt.status, 400);
  } finally {
    if (prevKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = prevKey;
    }
  }
});

test('readNodeJsonBody parses streamed JSON and rejects malformed or oversized payloads', async () => {
  const streamOk = Readable.from([Buffer.from('{"zipCode":"34710"}')]) as unknown as IncomingMessage;
  const parsed = await readNodeJsonBody(streamOk);
  assert.deepEqual(parsed, { zipCode: '34710' });

  const streamBad = Readable.from([Buffer.from('{bad-json')]) as unknown as IncomingMessage;
  await assert.rejects(() => readNodeJsonBody(streamBad), { statusCode: 400 });

  const streamHuge = Readable.from([Buffer.alloc(2048, 97)]) as unknown as IncomingMessage;
  await assert.rejects(() => readNodeJsonBody(streamHuge, 512), { statusCode: 413 });
});
