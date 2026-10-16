import names from './oeis-names.zh.json';

export interface HandName {
  zh: string;
  /** The OEIS name at the time of translation, so a rename is noticed. */
  en: string;
  note: string;
}

/**
 * Reviewed translations of the OEIS names the site features: the gallery
 * sequences and the presets. They override the machine-translated index
 * everywhere. Kept as JSON so the Node build scripts can read the same file.
 */
export const HAND_NAMES_ZH: Record<string, HandName> = names;
