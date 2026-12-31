import type { CategoryColorTheme, Language, OptionKey } from "@/types";

export interface PublicCategory {
  id: string;
  slug: string;
  nameTe: string;
  nameEn: string;
  sortOrder: number;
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
  total: number;
  solved: number;
}

export interface PublicSubcategory {
  id: string;
  categoryId: string;
  name: string;
  month: number | null;
  year: number | null;
  sortOrder: number;
  total: number;
  solved: number;
}

export interface AnsweredDetail {
  chosen: OptionKey;
  isCorrect: boolean;
  answer: OptionKey;
  explanation: string;
  sourceLine: string | null;
}

export interface LastPractisedInfo {
  subcategoryId: string;
  subcategoryLabel: string;
  categoryNameEn: string;
  solved: number;
  total: number;
}

export interface PracticeQuestionDTO {
  id: string;
  subcategoryId: string;
  language: Language;
  text: string;
  options: Record<OptionKey, string>;
  // Only populated AFTER the user has answered this question (never sent beforehand)
  answered?: AnsweredDetail;
}
