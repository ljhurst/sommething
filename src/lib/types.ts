export enum WineType {
  RED = 'red',
  WHITE = 'white',
  ROSE = 'rose',
  DESSERT = 'dessert',
  OTHER = 'other',
}

export enum WineRatingValue {
  THUMBS_UP = 'thumbs_up',
  THUMBS_DOWN = 'thumbs_down',
}

export type WineRating = WineRatingValue;

export enum RemovalReason {
  CONSUMED = 'consumed',
  GIFT = 'gift',
  OTHER = 'other',
}

export interface Wine {
  id: string;
  created_by_user_id: string;
  winery: string;
  name: string;
  type: WineType;
  sparkling: boolean;
  year: number;
  price?: number;
  score?: number;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface Space {
  id: string;
  owner_user_id: string;
  name: string;
  description?: string;
  rows: number;
  columns: number;
  space_type: string;
  created_at: string;
  updated_at: string;
}

export interface SpaceMember {
  id: string;
  space_id: string;
  user_id: string;
  role: 'owner' | 'editor' | 'viewer';
  joined_at: string;
  user?: {
    id: string;
    email: string;
  };
}

export interface BottleInstance {
  id: string;
  wine_id: string;
  space_id: string;
  slot_position: number;
  added_at: string;
  added_by_user_id: string;
  wine?: Wine;
  added_by?: {
    id: string;
    email: string;
  };
}

export interface Consumption {
  id: string;
  wine_id: string;
  consumed_by_user_id: string;
  space_id: string;
  consumed_at: string;
  notes?: string;
  rating?: WineRating;
  removal_reason: RemovalReason;
  wine?: Wine;
}

export type NewWine = Omit<Wine, 'id' | 'created_at' | 'updated_at'>;
export type UpdateWine = Partial<NewWine>;

export type NewSpace = Omit<Space, 'id' | 'created_at' | 'updated_at'>;
export type UpdateSpace = Partial<NewSpace>;

export type NewBottleInstance = Omit<
  BottleInstance,
  'id' | 'added_at' | 'wine' | 'added_by' | 'added_by_user_id'
>;
export type UpdateBottleInstance = Partial<
  Omit<BottleInstance, 'id' | 'added_at' | 'wine' | 'added_by' | 'added_by_user_id'>
>;

export type NewConsumption = Omit<Consumption, 'id' | 'consumed_at' | 'wine'>;

export type BottleData = Pick<Wine, 'winery' | 'name' | 'type' | 'year' | 'price' | 'score'>;

export interface WineFormData {
  winery: string;
  name: string;
  type: WineType;
  sparkling: boolean;
  year: number;
  price: string;
  score: string;
  notes: string;
}
