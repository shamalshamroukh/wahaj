export interface BaseeraServerEnv {
  OPENROUTER_API_KEY?: string;
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_PUBLISHABLE_KEY?: string;
}

export interface BaseeraHttpResult {
  status: number;
  body: Record<string, unknown>;
  headers?: Record<string, string>;
}

export declare function handleBaseeraReport(options: {
  body: unknown;
  authorization?: string | null;
  env: BaseeraServerEnv;
}): Promise<BaseeraHttpResult>;
