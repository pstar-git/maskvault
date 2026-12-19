import type { EntityCategory } from '../core/types.js';

export interface PastelStyle {
  bg: string;
  fg: string;
  border: string;
}

const RED: PastelStyle = { bg: '#FDEBEC', fg: '#9F2F2D', border: '#F7D2D5' };
const YELLOW: PastelStyle = { bg: '#FBF3DB', fg: '#8A5A00', border: '#EFE0B1' };
const BLUE: PastelStyle = { bg: '#E1F3FE', fg: '#1F6C9F', border: '#C5E4FA' };
const GREEN: PastelStyle = { bg: '#EDF3EC', fg: '#346538', border: '#D3E4D1' };

export const CATEGORY_PASTEL: Record<EntityCategory, PastelStyle> = {
  secret: YELLOW,
  conn_str: YELLOW,
  id_card: RED,
  bank_card: RED,
  phone: RED,
  custom: BLUE,
  org: BLUE,
  email: GREEN,
  ip: GREEN,
  credit_code: GREEN,
  amount: GREEN,
};
