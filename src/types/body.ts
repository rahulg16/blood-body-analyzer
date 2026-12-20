/** Stylized body-system regions used by the 3D map. Not disease locations. */
export type BodyPartId =
  | 'heart'
  | 'liver'
  | 'kidneys'
  | 'thyroid'
  | 'blood'
  | 'metabolic';

export type BodySystemStatus =
  | 'good'
  | 'borderline'
  | 'needs_attention'
  | 'concerning'
  | 'no_data';
