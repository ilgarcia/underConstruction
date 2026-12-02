export interface ConfirmAccountFormProps {
  /** Token from the e-mail link, sent back to the server action. */
  token: string;
  /** E-mail being confirmed, shown to the person. */
  email: string;
}
