import {
  Atom,
  Award,
  BarChart3,
  Calendar,
  FileText,
  Flag,
  Globe,
  Landmark,
  MapPin,
  Shield,
  Trophy,
  UserCheck,
  Users,
} from "lucide-react";
import type { Category } from "@/types";

const ICON_MAP = {
  MapPin,
  Users,
  FileText,
  Flag,
  Globe,
  Landmark,
  BarChart3,
  Atom,
  Shield,
  UserCheck,
  Award,
  Trophy,
  Calendar,
} as const;

export function CategoryIcon({
  name,
  className,
}: {
  name: Category["iconName"];
  className?: string;
}) {
  const Icon = ICON_MAP[name];
  return <Icon className={className} aria-hidden="true" />;
}
