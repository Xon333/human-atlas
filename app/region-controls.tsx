import {useMemo} from 'react';
import type {Atlas} from './anatomy';
import {
  STUDY_SIDES,
  STUDY_LAYERS,
  isStudySide,
  isStudyLayer,
  regionElements,
  type StudyFilters,
} from './study-region';

const SIDE_LABELS = {
  right: {sl: 'Desno', en: 'Right'},
  left: {sl: 'Levo', en: 'Left'},
  both: {sl: 'Obe', en: 'Both'},
};
const LAYER_LABELS = {
  bones: {sl: 'Kosti', en: 'Bones'},
  muscles: {sl: 'Kosti in mišice', en: 'Bones + muscles'},
  all: {sl: 'Vse plasti', en: 'All layers'},
};

export function RegionControls({
  atlas,
  elements,
  side = 'both',
  layer = 'bones',
  onChange,
  sl = false,
}: StudyFilters & {
  atlas: Atlas;
  elements: string[];
  sl?: boolean;
  onChange: (patch: StudyFilters) => void;
}) {
  const locale = sl ? 'sl' : 'en';
  const {sides, layers} = useMemo(() => {
    const choices = <T extends string>(values: readonly T[], members: (value: T) => string[]) => {
      const sets = values
        .map((value) => ({value, ids: members(value)}))
        .filter((option) => option.ids.length);
      // A filter belongs here only if it can change which anatomy is on screen.
      return new Set(sets.map((option) => option.ids.join(','))).size > 1
        ? sets.map((option) => option.value)
        : [];
    };
    return {
      sides: choices(STUDY_SIDES, (value) => regionElements(atlas, elements, value, layer)),
      layers: choices(STUDY_LAYERS, (value) => regionElements(atlas, elements, side, value)),
    };
  }, [atlas, elements, side, layer]);
  if (!sides.length && !layers.length) return null;
  return (
    <div className="region-controls">
      {sides.length > 0 && (
        <label className="region-side">
          <span>{sl ? 'Stran' : 'Body side'}</span>
          <select
            aria-label={sl ? 'Stran telesa' : 'Body side'}
            value={side}
            onChange={(event) => {
              const value = event.target.value;
              if (isStudySide(value)) onChange({side: value});
            }}
          >
            {sides.map((value) => (
              <option key={value} value={value}>
                {SIDE_LABELS[value][locale]}
              </option>
            ))}
          </select>
        </label>
      )}
      {layers.length > 0 && (
        <label className="region-layer">
          <span>{sl ? 'Plasti' : 'Layers'}</span>
          <select
            aria-label={sl ? 'Plasti predela' : 'Region layers'}
            value={layer}
            onChange={(event) => {
              const value = event.target.value;
              if (isStudyLayer(value)) onChange({layer: value});
            }}
          >
            {layers.map((value) => (
              <option key={value} value={value}>
                {LAYER_LABELS[value][locale]}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}
