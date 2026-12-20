/** Basic, non-sensitive profile details captured before analysis. */
export type Sex = 'male' | 'female' | 'other' | 'prefer_not_to_say';

export type Profile = {
  name?: string;
  age?: number;
  sex?: Sex;
  /** ISO date string (YYYY-MM-DD). */
  reportDate?: string;
};
