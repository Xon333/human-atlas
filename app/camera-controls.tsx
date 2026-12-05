import {Popover} from '@base-ui/react/popover';
import {Check, ChevronDown, Orbit, Pause, Play, RotateCcw, SlidersHorizontal} from 'lucide-react';
import {Slider} from '@/components/ui/slider';
import {cameraViewOptions, type View} from './camera-views';
import type {Atlas} from './anatomy';
import type {StudySide} from './study-region';
import {DEFAULT_HIGHLIGHT, HIGHLIGHTS, HIGHLIGHT_LABELS, type SceneState} from './scene-state';

const cameraText = {
  en: {
    controls: 'Camera controls',
    view: 'Perspective',
    play: 'Rotate body',
    pause: 'Pause rotation',
    rotateButton: 'Rotate',
    pauseButton: 'Pause',
    reset: 'Reset view and layers',
    resetButton: 'Reset',
    display: 'Display settings',
    displayButton: 'Display',
    highlight: 'Highlight color',
    explode: 'Explode view',
  },
  sl: {
    controls: 'Kamera',
    view: 'Perspektiva',
    play: 'Vrti model',
    pause: 'Zaustavi vrtenje',
    rotateButton: 'Vrti',
    pauseButton: 'Ustavi',
    reset: 'Ponastavi pogled in plasti',
    resetButton: 'Ponastavi',
    display: 'Nastavitve prikaza',
    displayButton: 'Prikaz',
    highlight: 'Barva poudarka',
    explode: 'Razmak',
  },
};

export function CameraControls({
  atlas,
  state,
  side,
  sl,
  objective,
  onView,
  onRotate,
  onReset,
  onHighlight,
  onExplode,
}: {
  atlas: Atlas | null;
  state: SceneState;
  side?: StudySide;
  sl: boolean;
  objective: boolean;
  onView: (view: View) => void;
  onRotate: () => void;
  onReset: () => void;
  onHighlight: (value: keyof typeof HIGHLIGHTS) => void;
  onExplode: (value: number) => void;
}) {
  const locale = sl ? 'sl' : 'en';
  const labels = cameraText[locale];
  const rotateName = state.rotate ? labels.pause : labels.play;
  return (
    <nav className="camera-controls" aria-label={labels.controls}>
      <label className="camera-view">
        <Orbit size={17} aria-hidden="true" />
        <select
          aria-label={labels.view}
          value={state.view}
          onChange={(e) => onView(e.target.value as View)}
        >
          {cameraViewOptions(atlas, state.scope ?? state.context, side).map((view) => (
            <option
              key={view.id}
              value={view.id}
              disabled={state.explode > 0.8 && view.id !== 'front'}
            >
              {view[locale]}
            </option>
          ))}
        </select>
        <ChevronDown size={13} aria-hidden="true" />
      </label>
      <button
        type="button"
        onClick={onRotate}
        aria-pressed={state.rotate}
        aria-label={rotateName}
        title={rotateName}
        disabled={state.explode >= 0.4 || state.isolate || !!state.context?.length}
      >
        {state.rotate ? <Pause size={15} /> : <Play size={15} />}
        <span>{state.rotate ? labels.pauseButton : labels.rotateButton}</span>
      </button>
      <button type="button" onClick={onReset} aria-label={labels.reset} title={labels.reset}>
        <RotateCcw size={16} />
        <span>{labels.resetButton}</span>
      </button>
      <Popover.Root>
        <Popover.Trigger
          className="display-trigger"
          aria-label={labels.display}
          title={labels.display}
        >
          <SlidersHorizontal size={17} />
          <span>{labels.displayButton}</span>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Positioner
            side="top"
            align="end"
            sideOffset={8}
            collisionPadding={8}
            className="display-positioner"
          >
            <Popover.Popup className="display-popup">
              <Popover.Title>{labels.display}</Popover.Title>
              <fieldset>
                <legend>{labels.highlight}</legend>
                <div className="swatch-list">
                  {(Object.keys(HIGHLIGHTS) as (keyof typeof HIGHLIGHTS)[]).map((key) => (
                    <button
                      type="button"
                      key={key}
                      aria-pressed={(state.highlight ?? DEFAULT_HIGHLIGHT) === key}
                      onClick={() => onHighlight(key)}
                    >
                      <i style={{background: `var(--highlight-${key}, ${HIGHLIGHTS[key]})`}}>
                        {(state.highlight ?? DEFAULT_HIGHLIGHT) === key && <Check size={12} />}
                      </i>
                      {HIGHLIGHT_LABELS[key][locale]}
                    </button>
                  ))}
                </div>
              </fieldset>
              <div className="explode-label">
                <label id="explode-label">{labels.explode}</label>
                <output>{Math.round(state.explode * 100)}%</output>
              </div>
              <Slider
                aria-labelledby="explode-label"
                min={0}
                max={100}
                step={1}
                value={[state.explode * 100]}
                disabled={state.isolate || objective}
                onValueChange={(v) => onExplode((Array.isArray(v) ? v[0] : v) / 100)}
              />
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </nav>
  );
}
