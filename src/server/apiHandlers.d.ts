import type { IncomingMessage, ServerResponse } from 'node:http';

export interface HandlerResult<T = Record<string, unknown>> {
  status: number;
  body: T;
}

export type MarketFetcher = (
  keywords: string,
  latitude: number,
  longitude: number
) => Promise<unknown[]>;

export function handleCustomizeMealPayload(rawBody: unknown): Promise<HandlerResult>;
export function handleLivePricesPayload(
  rawBody: unknown,
  fetcher?: MarketFetcher
): Promise<HandlerResult>;
export function getHealthPayload(): {
  ok: boolean;
  pricingProvider: string;
  aiConfigured: boolean;
  timestamp: string;
};
export function readNodeJsonBody(
  req: IncomingMessage & { body?: unknown },
  maxBytes?: number
): Promise<unknown>;
export function sendJsonResponse(
  res: ServerResponse,
  status: number,
  payload: unknown,
  extraHeaders?: Record<string, string>
): void;
