export interface CategoryFormProps {
  /**
   * Optional id for user wallet.
   */
  idUserWallet?: string;
}

/** Which part of the card the modal shows below its settings. */
export type CardView = "invoices" | "recurring";
