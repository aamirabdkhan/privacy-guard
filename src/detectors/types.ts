export type Category = 'indian' | 'universal';
export type Confidence = 'validated' | 'pattern';

export interface Detector {
  id: string;
  label: string;
  category: Category;
  regex: RegExp;
  validate?: (match: string) => boolean;
}

export interface Finding {
  detectorId: string;
  label: string;
  category: Category;
  text: string;
  start: number;
  end: number;
  confidence: Confidence;
}
