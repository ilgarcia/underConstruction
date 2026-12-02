import { ReactNode } from "react";
import type { BreadcrumbEntry } from "@/components/custom/page-breadcrumb/types";

export interface PageProps {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  onOptionChange?: (selectedIds: string[]) => void;
  /** Shows the people picker on the right of the title (default true). */
  showOptions?: boolean;
  /** Path to this page, shown above the title on second-level pages. */
  breadcrumbs?: BreadcrumbEntry[];
}
