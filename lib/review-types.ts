export const pinFields = 'id,path,anchor,x,y,body,created_at,resolved_at' as const;

export type PinLocation = { anchor: string; x: number; y: number };
export type ReviewPin = PinLocation & {
  id: string;
  path: string;
  body: string;
  created_at: string;
  resolved_at: string | null;
};
