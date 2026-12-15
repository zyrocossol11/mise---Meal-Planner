import type { IncomingMessage, ServerResponse } from 'node:http';
import { getHealthPayload, sendJsonResponse } from '../src/server/apiHandlers.mjs';

export default function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    sendJsonResponse(res, 405, { error: 'Method not allowed.' }, { Allow: 'GET, HEAD' });
    return;
  }
  sendJsonResponse(res, 200, getHealthPayload());
}
