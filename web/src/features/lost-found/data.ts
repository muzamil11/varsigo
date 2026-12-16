export type LostFoundKind = 'lost' | 'found';

export interface LostFoundItem {
  id: string;
  kind: LostFoundKind;
  itemName: string;
  description: string;
  university: string;
  campus: string | null;
  location: string;
  contactName: string;
  whatsapp: string | null;
  email: string;
  photoUrl: string | null;
  createdAt: string;
}

export interface LostFoundInput {
  kind: LostFoundKind;
  itemName: string;
  description: string;
  university: string;
  campus: string;
  location: string;
  contactName: string;
  whatsapp: string;
  email: string;
  photoUrl: string;
}

export const LOST_FOUND_KIND_LABELS: Record<LostFoundKind, string> = {
  lost: 'Lost item',
  found: 'Found item',
};

/** Opens a WhatsApp chat. Local numbers (03xx…) get Pakistan's code. Returns
 *  null for anything that isn't a plausible phone number. */
export function whatsappUrl(number: string): string | null {
  let digits = number.replace(/\D/g, '').replace(/^00/, '');
  if (/^03\d{9}$/.test(digits)) digits = `92${digits.slice(1)}`;
  else if (/^3\d{9}$/.test(digits)) digits = `92${digits}`;
  return /^[1-9]\d{9,14}$/.test(digits) ? `https://wa.me/${digits}` : null;
}
