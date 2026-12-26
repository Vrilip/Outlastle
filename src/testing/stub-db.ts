import { TestBed } from '@angular/core/testing';
import { createClient } from '@supabase/supabase-js';
import { SUPABASE } from '../app/core/supabase.client';

export interface SentRequest {
  method: string;
  /** The table, or `rpc/<function>`. */
  target: string;
  /** Filters and columns, as PostgREST gets them, e.g. `user_id` → `eq.u1`. */
  params: Record<string, string>;
  body: unknown;
}

/**
 * Provides the real Supabase client with its network swapped out: every request
 * gets `reply`, and what would have been sent is returned for checking.
 */
export function stubDb(reply: unknown, status = 200): SentRequest[] {
  const sent: SentRequest[] = [];
  const fetchStub: typeof fetch = async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : input);
    sent.push({
      method: init?.method ?? 'GET',
      target: url.pathname.replace('/rest/v1/', ''),
      params: Object.fromEntries(url.searchParams),
      body: typeof init?.body === 'string' ? JSON.parse(init.body) : null,
    });
    return new Response(status === 204 ? null : JSON.stringify(reply), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  };
  const db = createClient('http://db.test', 'test-key', {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: fetchStub },
  });
  TestBed.configureTestingModule({ providers: [{ provide: SUPABASE, useValue: db }] });
  return sent;
}

/** An error reply the way PostgREST sends it. */
export const dbError = (message: string, code = 'XX000') => ({
  message,
  code,
  details: null,
  hint: null,
});
