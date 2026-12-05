import {EXPLANATIONS, type Atlas, type Concept, type Part} from './anatomy.ts';
import {partSide} from './study-region.ts';

export const OPENSTAX_BOOK_URL = 'https://openstax.org/details/books/anatomy-and-physiology-2e';

const textbook = (section: string) => ({
  label: 'OpenStax',
  href: 'https://openstax.org/books/anatomy-and-physiology-2e/pages/' + section,
});
const upperLimb = textbook('8-2-bones-of-the-upper-limb');
const thorax = textbook('7-4-the-thoracic-cage');
const accessoryOrgans = '23-6-accessory-organs-in-digestion-the-liver-pancreas-and-gallbladder';
const overviewChapters: Record<string, string> = {
  heart: '19-1-heart-anatomy',
  brain: '13-2-the-central-nervous-system',
  liver: accessoryOrgans,
  stomach: '23-4-the-stomach',
  spleen: '21-1-anatomy-of-the-lymphatic-and-immune-systems',
  pancreas: accessoryOrgans,
  'urinary bladder': '25-2-gross-anatomy-of-urine-transport',
  trachea: '22-1-organs-and-structures-of-the-respiratory-system',
  diaphragm: '22-3-the-process-of-breathing',
};
type StudyNote = {text: string; related: string[]; source: {label: string; href: string}};
const notes: Record<string, StudyNote> = {
  skin: {
    text: 'Follow the contours of the face and scalp. The eyebrows and scalp hairs grow from follicles in the skin.',
    related: ['FMA54237', 'FMA54241'],
    source: textbook('5-2-accessory-structures-of-the-skin'),
  },
  humerus: {
    text: 'Follow the bone from its rounded head at the shoulder to the elbow, where it meets the radius and ulna.',
    related: ['FMA13394', 'FMA23463', 'FMA23466'],
    source: upperLimb,
  },
  'second rib': {
    text: 'Trace the second rib forward to its costal cartilage. The cartilage meets the sternum at the sternal angle, a landmark for counting ribs.',
    related: ['FMA7703', 'FMA7485'],
    source: thorax,
  },
  'second costal cartilage': {
    text: 'This cartilage joins the second rib to the sternum where the manubrium meets the body of the sternum.',
    related: ['FMA7620', 'FMA7486', 'FMA7487'],
    source: thorax,
  },
  brachialis: {
    text: 'Follow the brachialis from the humerus to the ulna. With the upper arm still, it draws the forearm up at the elbow.',
    related: ['FMA13303', 'FMA23466'],
    source: {
      label: 'TeachMeAnatomy',
      href: 'https://teachmeanatomy.info/upper-limb/muscles/upper-arm/',
    },
  },
  ulna: {
    text: 'At the elbow, the C-shaped notch of the ulna fits around the trochlea of the humerus. The olecranon forms the point of the elbow.',
    related: ['FMA13303', 'FMA23463'],
    source: upperLimb,
  },
  radius: {
    text: 'The radius lies on the thumb side of the forearm. Its head meets the humerus and the radial notch of the ulna at the elbow.',
    related: ['FMA13303', 'FMA23466'],
    source: upperLimb,
  },
  scaphoid: {
    text: 'Find the scaphoid on the thumb side of the wrist. It sits beside the lunate, and both bones meet the distal radius.',
    related: ['FMA23712', 'FMA23463'],
    source: upperLimb,
  },
};

function unsided(name: string) {
  return name
    .toLowerCase()
    .replace(/\b(?:left|right)\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** A named connection comes from the teaching reference. Other connections are
 * exact catalogue memberships, which do not imply a joint or an attachment. */
export function studyContext(atlas: Atlas, concept: Concept, mesh?: Part) {
  const name = unsided(mesh?.name ?? concept.name);
  const note = notes[name];
  const elements = mesh ? [mesh.id] : concept.elements;
  const related = note
    ? note.related.flatMap((id) => atlas.concepts.find((item) => item.id === id) ?? [])
    : atlas.concepts
        .filter(
          (item) =>
            item.id !== concept.id &&
            item.elements.length > elements.length &&
            unsided(item.name) !== name &&
            elements.every((id) => item.elements.includes(id)),
        )
        .sort((a, b) => a.elements.length - b.elements.length || a.name.localeCompare(b.name))
        .slice(0, 2);
  const singlePart =
    mesh ??
    (elements.length === 1 ? atlas.parts.find((part) => part.id === elements[0]) : undefined);
  const side = singlePart && partSide(singlePart);
  return {
    text: note?.text ?? EXPLANATIONS[name],
    source: note?.source ?? (overviewChapters[name] ? textbook(overviewChapters[name]) : undefined),
    isConnection: !!note,
    related: related.map((item) => {
      // A paired connection stays on the selected side. Midline structures
      // and catalogue groups open as their complete source concepts.
      const sided =
        side && note && item.elements.length === 2
          ? atlas.parts.filter((part) => item.elements.includes(part.id) && partSide(part) === side)
          : [];
      return {concept: item, meshId: sided.length === 1 ? sided[0].id : undefined};
    }),
  };
}

export interface SavedStructure {
  structureId: string;
  meshId?: string;
}

export const STUDY_STORAGE_PREFIX = 'human-atlas.study.v1.';
const conceptId = /^FMA\d+$/;
const meshId = /^FJ\d+M?$/;

export function readStudySet(storage: Storage): SavedStructure[] {
  const entries: SavedStructure[] = [];
  for (let index = 0; index < storage.length; index++) {
    const key = storage.key(index);
    if (!key?.startsWith(STUDY_STORAGE_PREFIX)) continue;
    const id = key.slice(STUDY_STORAGE_PREFIX.length);
    const value = storage.getItem(key);
    if (!value || !conceptId.test(value)) continue;
    if (meshId.test(id)) entries.push({structureId: value, meshId: id});
    else if (id === value) entries.push({structureId: id});
  }
  return entries;
}

/** One key per structure keeps independent saves in different tabs independent.
 * A mesh can be reached through several FMA concepts and occupies one place in the set. */
export function setStudyBookmark(storage: Storage, entry: SavedStructure, saved: boolean) {
  if (
    !conceptId.test(entry.structureId) ||
    (entry.meshId !== undefined && !meshId.test(entry.meshId))
  ) {
    throw new Error('Invalid public catalogue identifier');
  }
  const key = STUDY_STORAGE_PREFIX + (entry.meshId ?? entry.structureId);
  if (saved) storage.setItem(key, entry.structureId);
  else storage.removeItem(key);
}
