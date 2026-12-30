export const pinFields = 'id,path,anchor,x,y,body,created_at,resolved_at' as const;
export const reviewPageSize = 50;
export const reviewPreferenceKey = 'garage-remade-review';
export const reviewSignOutKey = 'garage-remade-review-sign-out';

export function reviewOffset(value: unknown) {
  const offset = typeof value === 'string' && /^\d{1,7}$/.test(value) ? Number(value) : 0;
  return Number.isSafeInteger(offset) && offset % reviewPageSize === 0 ? offset : 0;
}

export type PinLocation = { anchor: string; x: number; y: number };
export type ReviewPin = PinLocation & {
  id: string;
  path: string;
  body: string;
  created_at: string;
  resolved_at: string | null;
};
