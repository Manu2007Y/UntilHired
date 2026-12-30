import type { Language, OptionKey, UserRole } from "@/types";

export interface DbUser {
  id: string;
  username: string;
  display_name: string;
  role: UserRole;
  preferred_language?: Language;
  created_at: string;
}

export interface DbCategory {
  id: string;
  slug: string;
  name_te: string;
  name_en: string;
  sort_order: number;
  created_at: string;
}

export interface DbSubcategory {
  id: string;
  category_id: string;
  name: string;
  month: number | null;
  year: number | null;
  sort_order: number;
  created_at: string;
}

export interface DbQuestion {
  id: string;
  subcategory_id: string;
  language: Language;
  text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  answer: OptionKey;
  explanation: string;
  source_line: string | null;
  source_page: number | null;
  note: string | null;
  upload_batch_id: string | null;
  is_deleted: boolean;
  created_at: string;
}

export interface DbUploadBatch {
  id: string;
  category_id: string;
  language: Language;
  file_names: string[];
  created_at: string;
  question_count?: number;
}

export interface DbReport {
  id: string;
  user_id: string;
  question_id: string;
  note: string | null;
  status: "open" | "resolved";
  created_at: string;
  reporter_username?: string;
  question?: DbQuestion;
}

export interface UploadPreviewRow {
  subcategoryId: string;
  label: string;
  newCount: number;
  duplicateCount: number;
  errorCount: number;
}

export interface ValidUploadItem {
  subcategoryId: string;
  language: Language;
  text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  answer: OptionKey;
  explanation: string;
  source_line: string | null;
  source_page: number | null;
  note: string | null;
}

export interface UploadPreviewResult {
  ok: boolean;
  rows: UploadPreviewRow[];
  validItems: ValidUploadItem[];
  errors: string[];
  languageWarnings: string[];
  totalNew: number;
  totalDuplicates: number;
  totalErrors: number;
}
