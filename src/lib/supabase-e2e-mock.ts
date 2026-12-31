import type { SupabaseClient } from "@supabase/supabase-js";

type Row = Record<string, unknown>;

interface MockDb {
  users: Row[];
  categories: Row[];
  subcategories: Row[];
  questions: Row[];
  resets: Row[];
  attempts: Row[];
  streak_days: Row[];
  reports: Row[];
  bookmarks: Row[];
  upload_batches: Row[];
}

function createInitialDb(): MockDb {
  return {
    users: [
      {
        id: "11111111-1111-4111-8111-111111111111",
        username: "test_user",
        display_name: "Test User",
        role: "user",
        preferred_language: "en",
        created_at: "2026-01-01T00:00:00.000Z",
      },
      {
        id: "22222222-2222-4222-8222-222222222222",
        username: "friend_user",
        display_name: "Friend User",
        role: "user",
        preferred_language: "te",
        created_at: "2026-01-01T00:00:00.000Z",
      },
    ],
    categories: [
      {
        id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        slug: "telangana-special",
        name_te: "తెలంగాణ ప్రత్యేకం",
        name_en: "Telangana Special",
        sort_order: 1,
      },
    ],
    subcategories: [
      {
        id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
        category_id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        name: "January",
        month: 1,
        year: 2026,
        sort_order: 1,
      },
    ],
    questions: [
      {
        id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
        subcategory_id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
        language: "en",
        text: "Which river flows through Hyderabad?",
        option_a: "Musi",
        option_b: "Godavari",
        option_c: "Krishna",
        option_d: "Tungabhadra",
        answer: "A",
        explanation: "SECRET_EXPLANATION_Musi_River_Flows_Through_Hyderabad",
        source_line: "SECRET_SOURCE_LINE_Hyd_Musi",
        source_page: 1,
        note: null,
        upload_batch_id: null,
        is_deleted: false,
        created_at: "2026-01-02T00:00:00.000Z",
      },
      {
        id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
        subcategory_id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
        language: "en",
        text: "What is the capital of Telangana?",
        option_a: "Warangal",
        option_b: "Hyderabad",
        option_c: "Nizamabad",
        option_d: "Karimnagar",
        answer: "B",
        explanation: "SECRET_EXPLANATION_Hyderabad_Is_Capital",
        source_line: null,
        source_page: 2,
        note: null,
        upload_batch_id: null,
        is_deleted: false,
        created_at: "2026-01-03T00:00:00.000Z",
      },
    ],
    resets: [],
    attempts: [],
    streak_days: [],
    reports: [],
    bookmarks: [],
    upload_batches: [],
  };
}

function getDb(): MockDb {
  const g = globalThis as unknown as { __untilHiredE2EMockDb?: MockDb };
  if (!g.__untilHiredE2EMockDb) {
    g.__untilHiredE2EMockDb = createInitialDb();
  }
  return g.__untilHiredE2EMockDb;
}

function nextUuid(prefix: string, n: number): string {
  const hex = n.toString(16).padStart(12, "0");
  return `${prefix}-0000-4000-8000-${hex}`;
}

class MockQueryBuilder {
  private table: keyof MockDb;
  private filters: ((row: Row) => boolean)[] = [];
  private orders: { col: string; ascending: boolean }[] = [];
  private maxRows: number | null = null;
  private mode: "select" | "insert" | "upsert" | "update" | "delete" = "select";
  private payload: Row | Row[] | null = null;

  constructor(table: keyof MockDb) {
    this.table = table;
  }

  select(_cols?: string) {
    if (this.mode === "select") return this;
    return this;
  }

  eq(col: string, val: unknown) {
    this.filters.push((r) => r[col] === val);
    return this;
  }

  ilike(col: string, val: string) {
    const target = val.toLowerCase();
    this.filters.push((r) => String(r[col] ?? "").toLowerCase() === target);
    return this;
  }

  in(col: string, vals: unknown[]) {
    const set = new Set(vals);
    this.filters.push((r) => set.has(r[col]));
    return this;
  }

  gt(col: string, val: string) {
    this.filters.push((r) => String(r[col] ?? "") > val);
    return this;
  }

  gte(col: string, val: string) {
    this.filters.push((r) => String(r[col] ?? "") >= val);
    return this;
  }

  lt(col: string, val: string) {
    this.filters.push((r) => String(r[col] ?? "") < val);
    return this;
  }

  or(expr: string) {
    // Supports simple Supabase OR expressions like "year.eq.2026,year.is.null"
    const parts = expr.split(",");
    this.filters.push((r) =>
      parts.some((p) => {
        const [col, op, rawVal] = p.split(".");
        if (op === "is" && rawVal === "null") return r[col] === null;
        if (op === "eq") return String(r[col]) === rawVal;
        return false;
      })
    );
    return this;
  }

  order(col: string, opts?: { ascending?: boolean }) {
    this.orders.push({ col, ascending: opts?.ascending !== false });
    return this;
  }

  limit(n: number) {
    this.maxRows = n;
    return this;
  }

  insert(rows: Row | Row[]) {
    this.mode = "insert";
    this.payload = rows;
    return this;
  }

  upsert(rows: Row | Row[], _opts?: { onConflict?: string }) {
    this.mode = "upsert";
    this.payload = rows;
    return this;
  }

  update(patch: Row) {
    this.mode = "update";
    this.payload = patch;
    return this;
  }

  delete() {
    this.mode = "delete";
    return this;
  }

  private exec(): { data: Row[] | null; error: null } {
    const db = getDb();
    const list = db[this.table];

    if (this.mode === "insert" && this.payload) {
      const items = Array.isArray(this.payload) ? this.payload : [this.payload];
      const inserted = items.map((item) => {
        const row: Row = {
          id: item.id ?? nextUuid("eeeeeeee", list.length + 1),
          created_at: item.created_at ?? new Date().toISOString(),
          ...item,
        };
        if (this.table === "resets" && !row.reset_at) {
          row.reset_at = new Date().toISOString();
        }
        list.push(row);
        return row;
      });
      return { data: inserted, error: null };
    }

    if (this.mode === "upsert" && this.payload) {
      const items = Array.isArray(this.payload) ? this.payload : [this.payload];
      for (const item of items) {
        list.push({ ...item });
      }
      return { data: items, error: null };
    }

    if (this.mode === "update" && this.payload) {
      const patch = this.payload as Row;
      for (const row of list) {
        if (this.filters.every((f) => f(row))) {
          Object.assign(row, patch);
        }
      }
      return { data: [], error: null };
    }

    if (this.mode === "delete") {
      db[this.table] = list.filter((row) => !this.filters.every((f) => f(row)));
      return { data: [], error: null };
    }

    let result = list.filter((row) => this.filters.every((f) => f(row)));
    if (this.orders.length > 0) {
      result = [...result].sort((a, b) => {
        for (const ord of this.orders) {
          const av = a[ord.col];
          const bv = b[ord.col];
          if (av === bv) continue;
          const cmp = String(av ?? "").localeCompare(String(bv ?? ""));
          return ord.ascending ? cmp : -cmp;
        }
        return 0;
      });
    }
    if (this.maxRows !== null) {
      result = result.slice(0, this.maxRows);
    }
    return { data: result, error: null };
  }

  async maybeSingle() {
    const res = this.exec();
    return { data: res.data?.[0] ?? null, error: null };
  }

  async single() {
    const res = this.exec();
    return { data: res.data?.[0] ?? null, error: null };
  }

  then<TResult1 = { data: Row[] | null; error: null }>(
    onfulfilled?: (value: { data: Row[] | null; error: null }) => TResult1
  ) {
    return Promise.resolve(this.exec()).then(onfulfilled);
  }
}

export function getE2EMockSupabaseClient(): SupabaseClient {
  return {
    from: (table: keyof MockDb) => new MockQueryBuilder(table),
  } as unknown as SupabaseClient;
}
