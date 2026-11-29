import {
  STUDY_SIDES,
  STUDY_LAYERS,
  isStudySide,
  isStudyLayer,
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
  side = 'both',
  layer = 'bones',
  onChange,
  sl = false,
}: StudyFilters & {
  sl?: boolean;
  onChange: (patch: StudyFilters) => void;
}) {
  const locale = sl ? 'sl' : 'en';
  return (
    <div className="region-controls">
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
          {STUDY_SIDES.map((value) => (
            <option key={value} value={value}>
              {SIDE_LABELS[value][locale]}
            </option>
          ))}
        </select>
      </label>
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
          {STUDY_LAYERS.map((value) => (
            <option key={value} value={value}>
              {LAYER_LABELS[value][locale]}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
