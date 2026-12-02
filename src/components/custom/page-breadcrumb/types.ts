export interface BreadcrumbEntry {
  label: string;
  /** Leave out for the current page (the last entry). */
  href?: string;
}

export interface PageBreadcrumbProps {
  items: BreadcrumbEntry[];
}
