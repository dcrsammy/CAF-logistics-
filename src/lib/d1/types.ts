// Types for the D1 client, shaped like the untyped Supabase client's: rows come back as
// `any[]`, single rows as `any`, so pages keep compiling exactly as before.
export type DbError = { message: string; code?: string; status?: number };
export type DbResult<T> =
  | { data: T; error: null; count: number | null }
  | { data: null; error: DbError; count: number | null };

export interface DbQuery extends PromiseLike<DbResult<any[]>> {
  select(columns?: string, options?: { count?: "exact" | "planned" | "estimated"; head?: boolean }): DbQuery;
  insert(values: any): DbQuery;
  upsert(values: any, options?: { onConflict?: string; ignoreDuplicates?: boolean }): DbQuery;
  update(values: any): DbQuery;
  delete(): DbQuery;
  eq(column: string, value: any): DbQuery;
  neq(column: string, value: any): DbQuery;
  gt(column: string, value: any): DbQuery;
  gte(column: string, value: any): DbQuery;
  lt(column: string, value: any): DbQuery;
  lte(column: string, value: any): DbQuery;
  like(column: string, pattern: string): DbQuery;
  ilike(column: string, pattern: string): DbQuery;
  is(column: string, value: any): DbQuery;
  in(column: string, values: readonly any[]): DbQuery;
  contains(column: string, values: any): DbQuery;
  or(filters: string): DbQuery;
  not(column: string, operator: string, value: any): DbQuery;
  match(query: Record<string, any>): DbQuery;
  order(column: string, options?: { ascending?: boolean }): DbQuery;
  limit(count: number): DbQuery;
  range(from: number, to: number): DbQuery;
  single(): PromiseLike<DbResult<any>>;
  maybeSingle(): PromiseLike<DbResult<any>>;
}

export interface DbBucket {
  upload(path: string, body: any, options?: { contentType?: string; upsert?: boolean }): PromiseLike<DbResult<{ path: string; fullPath: string }>>;
  remove(paths: string[]): PromiseLike<DbResult<{ name: string }[]>>;
  list(prefix?: string): PromiseLike<DbResult<{ name: string; id: string; created_at: string; metadata: { size: number } }[]>>;
  createSignedUrl(path: string, expiresIn: number): PromiseLike<DbResult<{ signedUrl: string }>>;
  createSignedUrls(paths: string[], expiresIn: number): PromiseLike<DbResult<{ path: string; signedUrl: string | null; error: string | null }[]>>;
  getPublicUrl(path: string): { data: { publicUrl: string } };
}

export type DbSession = { user: any; access_token: string; [key: string]: any } | null;
export type DbAuthEvent = "INITIAL_SESSION" | "SIGNED_IN" | "SIGNED_OUT" | "USER_UPDATED" | "PASSWORD_RECOVERY" | "TOKEN_REFRESHED";

export interface DbAuth {
  getUser(): Promise<{ data: { user: any }; error: DbError | null }>;
  getSession(): Promise<{ data: { session: DbSession }; error: DbError | null }>;
  onAuthStateChange(cb: (event: DbAuthEvent, session: DbSession) => void): { data: { subscription: { unsubscribe(): void } } };
  [method: string]: any;
}

export interface DbClient {
  from(table: string): DbQuery;
  rpc(fn: string, args?: Record<string, any>): PromiseLike<DbResult<any>>;
  auth: DbAuth;
  storage: { from(bucket: string): DbBucket };
  [key: string]: any;
}
