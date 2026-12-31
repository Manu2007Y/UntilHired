export type Language = "en" | "te";

export type OptionKey = "A" | "B" | "C" | "D";

export type UserRole = "user" | "admin";

export interface SampleUser {
  id: string;
  username: string;
  displayName: string;
  role: UserRole;
  preferredLanguage?: Language;
}

export interface CategoryColorTheme {
  cardBg: string;
  cardBorder: string;
  iconBg: string;
  iconText: string;
  ringColor: string;
}

export interface Category {
  id: string;
  order: number;
  nameTe: string;
  nameEn: string;
  iconName:
    | "MapPin"
    | "Users"
    | "FileText"
    | "Flag"
    | "Globe"
    | "Landmark"
    | "BarChart3"
    | "Atom"
    | "Shield"
    | "UserCheck"
    | "Award"
    | "Trophy"
    | "Calendar";
  theme: CategoryColorTheme;
}

export interface Subcategory {
  id: string;
  categoryId: string;
  year: number;
  month: number | null; // 1..12 for months, null for custom
  name: string;
  order: number;
}

export interface Question {
  id: string;
  subcategoryId: string;
  categoryId: string;
  year: number;
  language: Language;
  text: string;
  options: Record<OptionKey, string>;
  answer: OptionKey;
  explanation: string;
  sourceLine?: string;
}

export interface CategoryBreakdownItem {
  categoryId: string;
  slug: string;
  nameEn: string;
  sortOrder: number;
  solved: number;
  total: number;
  accuracy: number; // 0..100
}

export interface LeaderboardEntry {
  userId: string;
  username: string;
  displayName: string;
  solved: number;
  accuracy: number; // 0..100
  streak: number;
  categoryBreakdown?: CategoryBreakdownItem[];
}

export interface AttemptRecord {
  questionId: string;
  chosen: OptionKey;
  isCorrect: boolean;
  timestamp: number;
}
