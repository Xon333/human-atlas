import type {SystemId} from './anatomy';
import type {View} from './camera-views';

export const HIGHLIGHTS = {cyan: '#00e5ff', magenta: '#ff3df2', lime: '#c6ff00'} as const;
export interface SceneState {
  highlight?: keyof typeof HIGHLIGHTS;
  inspectorOpen?: boolean;
  scope?: string[];
  context?: string[];
  explode: number;
  visible: SystemId[];
  selected: string[];
  isolate: boolean;
  view: View;
  rotate: boolean;
  reset: number;
}
export const DEFAULT_VISIBLE: SystemId[] = [
  'cardiac',
  'sensory',
  'skeletal',
  'muscular',
  'arterial',
  'venous',
  'nervous',
  'respiratory',
  'digestive',
  'urinary',
  'lymphatic',
  'endocrine',
  'reproductive',
  'connective',
];
