import { ReactNode } from "react";

export interface PageProps {
  title: string;
  subtitle: ReactNode;
  children: ReactNode;
  onOptionChange?: (selectedIds: string[]) => void;
  /** Shows the people picker on the right of the title (default true). */
  showOptions?: boolean;
}
