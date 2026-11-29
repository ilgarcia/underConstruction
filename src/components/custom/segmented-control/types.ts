export interface SegmentedItem {
  id: string;
  label: string;
  /** Short summary shown under the label, e.g. a total. */
  description?: string;
}

export interface SegmentedControlProps {
  items: SegmentedItem[];
  selectedId: string;
  onSelect: (id: string) => void;
  /** Accessible name of the group, read by screen readers. */
  ariaLabel: string;
  className?: string;
}
