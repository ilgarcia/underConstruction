export interface CategoryFormProps {
  /**
   * Optional id for user wallet.
   */
  idUserWallet?: string;
  /** Only shows the items (someone else's data with "Só visualizar"). */
  readOnly?: boolean;
}

/** Which part of the card the modal shows below its settings. */
export type CardView = "invoices" | "recurring";
