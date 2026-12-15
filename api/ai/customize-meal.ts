import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  handleCustomizeMealPayload,
  readNodeJsonBody,
  sendJsonResponse,
} from '../../src/server/apiHandlers.mjs';

export default async function handler(
  req: IncomingMessage & { body?: unknown },
  res: ServerResponse
) {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.setHeader('Allow', 'POST, OPTIONS');
    res.setHeader('Cache-Control', 'no-store');
    res.end();
    return;
  }

  if (req.method !== 'POST') {
    sendJsonResponse(res, 405, { error: 'Method not allowed.' }, { Allow: 'POST, OPTIONS' });
    return;
  }

  let body: unknown;
  try {
    body = await readNodeJsonBody(req);
  } catch (err) {
    const statusCode =
      typeof (err as { statusCode?: unknown })?.statusCode === 'number'
        ? ((err as { statusCode: number }).statusCode)
        : 400;
    const message = err instanceof Error ? err.message : 'Invalid request body.';
    sendJsonResponse(res, statusCode, { error: message });
    return;
  }

  const result = await handleCustomizeMealPayload(body);
  sendJsonResponse(res, result.status, result.body);
}
