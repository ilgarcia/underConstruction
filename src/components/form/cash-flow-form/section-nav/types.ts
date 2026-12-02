export interface SectionNavItem {
  /** Id of the section element the link scrolls to. */
  id: string;
  label: string;
  /** Short value shown next to the label (e.g. the meal voucher per day). */
  badge?: string;
}

export interface SectionNavProps {
  items: SectionNavItem[];
}
