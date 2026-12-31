import type { Anim } from '../anim/engine';

export const SECTIONS = ['Back', 'Biceps', 'Shoulders', 'Chest', 'Triceps', 'Legs', 'Core', 'Cardio'] as const;
export type Section = (typeof SECTIONS)[number];

export const EQUIPMENT = [
  'Bodyweight', 'Dumbbell', 'Barbell', 'EZ bar', 'Trap bar', 'Kettlebell', 'Plate', 'Cable', 'Machine', 'Smith machine', 'Landmine', 'Band', 'Suspension trainer',
  'Stability ball', 'Medicine ball', 'Cardio',
] as const;
export type Equipment = (typeof EQUIPMENT)[number];

export interface Variant {
  label: string;
  /** what this version needs; the first one is the group it is listed under */
  equipment: Equipment[];
  anim: Anim;
  /** replace the exercise's own steps or tips when this version is done differently */
  steps?: string[];
  tips?: string[];
}

export interface Exercise {
  id: string;
  name: string;
  /** name(s) as written in the original list, plus common synonyms — all searchable */
  aka: string[];
  sections: Section[];
  /** everything its versions use, collected from them */
  equipment: Equipment[];
  muscles: string[];
  summary: string;
  steps: string[];
  tips: string[];
  /** how to scale it down, or what to do instead */
  easier?: string;
  /** set-up or stopping rule that prevents the common injuries */
  safety?: string;
  variants: Variant[];
}

export const v = (label: string, equipment: Equipment | Equipment[], anim: Anim, text?: Pick<Variant, 'steps' | 'tips'>): Variant => ({ label, equipment: ([] as Equipment[]).concat(equipment), anim, ...text });

/** Further versions of an exercise, by exercise id: steps, then an optional list of tips */
export const x = (label: string, equipment: Equipment | Equipment[], anim: Anim, steps: string[], tips?: string[]) => v(label, equipment, anim, { steps, tips });
export type MoreVariants = Record<string, Variant[]>;
