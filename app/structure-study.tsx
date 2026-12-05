import {useEffect, useMemo, useRef, useState, type ReactNode} from 'react';
import {
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  ChevronRight,
  Focus,
  FolderOpen,
  Trash2,
  X,
} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import {SYSTEMS, type Atlas, type Concept, type Part} from './anatomy';
import {CopySceneLink} from './copy-scene-link';
import type {CourseConcept} from './course';
import {hasSourceSideConflict} from './study-region';
import {
  OPENSTAX_BOOK_URL,
  readStudySet,
  setStudyBookmark,
  studyContext,
  STUDY_STORAGE_PREFIX,
  type SavedStructure,
} from './structure-study-data';
import './structure-study.css';

const changed = 'atlas-study-set-change';
const datasetUrl = 'https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html';

const copy = {
  en: {
    card: 'Structure study card',
    clear: 'Clear selection',
    save: 'Save',
    saved: 'Saved',
    bookmark: 'Save to study set',
    remove: 'Remove from study set',
    set: 'Study set',
    isolate: 'Isolate',
    restore: 'Show context',
    connections: 'Connections',
    groups: 'Atlas groups',
    regions: 'Atlas regions',
    members: 'Model parts',
    note: 'Note',
    reference: 'Reference',
    systems: 'systems',
    sideConflict: 'The side in the source name differs from the mesh position.',
    empty: 'Select a structure and choose Save to add it here.',
    description: 'Structures saved in this browser.',
    failed: 'This browser could not update your study set.',
  },
  sl: {
    card: 'Študijska kartica',
    clear: 'Odstrani oznako',
    save: 'Shrani',
    saved: 'Shranjeno',
    bookmark: 'Shrani v zbirko',
    remove: 'Odstrani iz zbirke',
    set: 'Študijska zbirka',
    isolate: 'Izoliraj',
    restore: 'Pokaži okolico',
    connections: 'Povezave',
    groups: 'Skupine v atlasu',
    regions: 'Predeli atlasa',
    members: 'Deli modela',
    note: 'Opis',
    reference: 'Vir',
    systems: 'sistemov',
    sideConflict: 'Oznaka strani v viru se ne ujema z lego modela.',
    empty: 'Izberi strukturo in pritisni Shrani.',
    description: 'Strukture, shranjene v tem brskalniku.',
    failed: 'Brskalnik ne more posodobiti zbirke.',
  },
};
function currentStudySet() {
  try {
    return readStudySet(window.localStorage);
  } catch {
    return [];
  }
}

function useStudySet() {
  const [entries, setEntries] = useState(currentStudySet);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const refresh = () => setEntries(currentStudySet());
    const storage = (event: StorageEvent) => {
      if (event.key === null || event.key.startsWith(STUDY_STORAGE_PREFIX)) refresh();
    };
    refresh();
    window.addEventListener('storage', storage);
    window.addEventListener(changed, refresh);
    return () => {
      window.removeEventListener('storage', storage);
      window.removeEventListener(changed, refresh);
    };
  }, []);
  const setSaved = (target: SavedStructure, save: boolean) => {
    try {
      setStudyBookmark(window.localStorage, target, save);
      window.dispatchEvent(new Event(changed));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  };
  return {entries, setSaved, failed};
}

type Choose = (item: Concept, meshId?: string) => void;

function StructureMembers({
  parts,
  label,
  onPart,
}: {
  parts: Part[];
  label: string;
  onPart: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  return (
    <details className="study-members" onToggle={(event) => setExpanded(event.currentTarget.open)}>
      <summary>
        {label} <span>{parts.length}</span>
      </summary>
      {expanded && (
        <ul>
          {parts.map((part) => (
            <li key={part.id}>
              <button onClick={() => onPart(part.id)} lang="en">
                {part.name}
                <ChevronRight size={13} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </details>
  );
}

export function StructureStudyCard({
  atlas,
  target,
  meshId,
  selectedParts,
  isolate,
  onIsolate,
  onClear,
  onPart,
  onChoose,
  term,
  sl = false,
  courseNotes,
}: {
  atlas: Atlas;
  target: Concept;
  meshId?: string;
  selectedParts: Part[];
  isolate: boolean;
  onIsolate: () => void;
  onClear: () => void;
  onPart: (id: string) => void;
  onChoose: Choose;
  term?: CourseConcept;
  sl?: boolean;
  courseNotes?: ReactNode;
}) {
  const lang = sl ? 'sl' : 'en';
  const labels = copy[lang];
  const {entries, setSaved, failed} = useStudySet();
  const mesh = meshId ? selectedParts.find((part) => part.id === meshId) : undefined;
  const context = useMemo(() => studyContext(atlas, target, mesh), [atlas, target, mesh]);
  const systems = new Set(selectedParts.map((part) => part.system));
  const system =
    systems.size === 1 ? SYSTEMS.find((item) => item.id === selectedParts[0].system) : undefined;
  const sourceName = mesh?.name ?? target.name;
  const title = term?.labels.sl ?? sourceName;
  const entry = {structureId: target.id, meshId};
  const saved = entries.some((item) => (item.meshId ?? item.structureId) === (meshId ?? target.id));
  const saveLabel = saved ? labels.remove : labels.bookmark;
  const regions = atlas.regions
    ?.filter(
      (region) =>
        selectedParts.length > 0 &&
        selectedParts.every((part) => part.regionIds?.includes(region.id)),
    )
    .map((region) => region.label);
  return (
    <aside className="structure-study-card" aria-label={labels.card} lang={lang}>
      <div className="study-card-heading">
        <div className="study-card-meta">
          <span lang={system ? 'en' : lang}>
            {system?.name ?? `${systems.size} ${labels.systems}`}
          </span>
          <span className="study-reference">
            {target.id}
            {mesh ? ` · ${mesh.id}` : ''}
          </span>
        </div>
        <Button
          className="study-card-dismiss"
          size="icon-sm"
          variant="ghost"
          onClick={onClear}
          aria-label={labels.clear}
          title={labels.clear}
        >
          <X size={16} />
        </Button>
        <h2 className="study-card-name" lang={term ? 'sl' : 'en'}>
          {title}
        </h2>
        {term && (
          <p className="study-card-latin">
            <span lang="la">{term.labels.la}</span>
            {mesh && (
              <>
                {' '}
                · <span lang="en">{mesh.name}</span>
              </>
            )}
          </p>
        )}
      </div>
      <div className="study-card-body" key={meshId ?? target.id}>
        {context.text ? (
          <p className="study-card-note" lang="en">
            {context.text}
          </p>
        ) : regions?.length ? (
          <p className="study-card-locations">
            <span>{labels.regions}</span> <span lang="en">{regions.join(' · ')}</span>
          </p>
        ) : null}
        {context.related.length > 0 && (
          <div className="study-connections">
            <h3>{context.isConnection ? labels.connections : labels.groups}</h3>
            <div>
              {context.related.map(({concept, meshId: relatedMesh}) => (
                <button key={concept.id} onClick={() => onChoose(concept, relatedMesh)} lang="en">
                  {concept.name}
                  <ChevronRight size={12} aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
        )}
        {hasSourceSideConflict(target.elements) && (
          <p className="study-card-note">{labels.sideConflict}</p>
        )}
        {selectedParts.length > 1 && (
          <StructureMembers parts={selectedParts} label={labels.members} onPart={onPart} />
        )}
        {courseNotes && (
          <details className="study-course-notes" lang="sl">
            <summary>{term ? 'Zapisek in viri' : 'Viri predela'}</summary>
            {courseNotes}
          </details>
        )}
        <div className="study-card-sources">
          <span>Model</span>
          <a href={datasetUrl} target="_blank" rel="noreferrer">
            BodyParts3D <ArrowUpRight size={11} />
          </a>
          <span>{labels.reference}</span>
          <a
            href={context.source?.label === 'OpenStax' ? context.source.href : OPENSTAX_BOOK_URL}
            target="_blank"
            rel="noreferrer"
          >
            OpenStax <ArrowUpRight size={11} />
          </a>
          {context.source && context.source.label !== 'OpenStax' && (
            <>
              <span>{labels.note}</span>
              <a href={context.source.href} target="_blank" rel="noreferrer">
                {context.source.label} <ArrowUpRight size={11} />
              </a>
            </>
          )}
        </div>
      </div>
      <div className="study-card-actions">
        <CopySceneLink key={meshId ?? target.id} sl={sl} />
        <Button
          className="study-isolate"
          variant="outline"
          aria-pressed={isolate}
          onClick={onIsolate}
        >
          <Focus size={15} />
          {isolate ? labels.restore : labels.isolate}
        </Button>
        <Button
          variant="ghost"
          className="study-bookmark"
          aria-label={saveLabel}
          title={saveLabel}
          aria-pressed={saved}
          onClick={() => setSaved(entry, !saved)}
        >
          {saved ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}
          {saved ? labels.saved : labels.save}
        </Button>
      </div>
      {failed && (
        <p className="study-storage-notice" role="alert">
          {labels.failed}
        </p>
      )}
    </aside>
  );
}

export function StudySetButton({
  atlas,
  onChoose,
  sl = false,
}: {
  atlas: Atlas | null;
  onChoose: Choose;
  sl?: boolean;
}) {
  const lang = sl ? 'sl' : 'en';
  const labels = copy[lang];
  const {entries, setSaved, failed} = useStudySet();
  const [open, setOpen] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const list = useMemo(() => {
    if (!atlas) return [];
    return entries
      .flatMap((entry) => {
        const concept = atlas.concepts.find((item) => item.id === entry.structureId);
        const mesh = entry.meshId
          ? atlas.parts.find((part) => part.id === entry.meshId)
          : undefined;
        if (!concept || (entry.meshId && (!mesh || !concept.elements.includes(mesh.id)))) return [];
        return [{entry, concept, name: mesh?.name ?? concept.name}];
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'en', {numeric: true}));
  }, [atlas, entries]);
  const title = labels.set;
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button
            className="study-set-trigger"
            variant="ghost"
            disabled={!atlas}
            aria-label={title}
            title={title}
          />
        }
      >
        <Bookmark size={17} />
        <span>{title}</span>
        {list.length > 0 && <span className="study-set-count">{list.length}</span>}
      </SheetTrigger>
      <SheetContent initialFocus={titleRef} className="study-set-sheet" lang={lang}>
        <SheetTitle ref={titleRef} tabIndex={-1}>
          {title}
        </SheetTitle>
        <SheetDescription>{labels.description}</SheetDescription>
        {list.length > 0 ? (
          <ul className="saved-structures">
            {list.map(({entry, name, concept}) => (
              <li key={entry.meshId ?? entry.structureId}>
                <button
                  className="study-set-open"
                  onClick={() => {
                    setOpen(false);
                    onChoose(concept, entry.meshId);
                  }}
                >
                  <span>
                    <strong lang="en">{name}</strong>
                    <small>
                      {entry.structureId}
                      {entry.meshId && ` · ${entry.meshId}`}
                    </small>
                  </span>
                  <ChevronRight size={15} />
                </button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`${labels.remove} · ${name}`}
                  onClick={() => setSaved(entry, false)}
                >
                  <Trash2 size={15} />
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="study-set-empty">
            <FolderOpen size={24} strokeWidth={1.4} />
            <p>{labels.empty}</p>
          </div>
        )}
        {failed && (
          <p className="study-storage-notice" role="alert">
            {labels.failed}
          </p>
        )}
      </SheetContent>
    </Sheet>
  );
}
