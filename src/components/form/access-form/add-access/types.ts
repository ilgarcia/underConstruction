export interface AddAccessProps {
  /** Called after the e-mail got access. */
  onAdded?: (email: string) => void;
}
