import {Combobox, ComboboxInput, ComboboxList, ComboboxItem} from '@/components/ui/combobox';
import type {Concept} from './anatomy';
import type {CourseConcept} from './course';

export default function AnatomySearch({
  sl,
  results,
  query,
  courseTerms,
  onChoose,
  onQuery,
}: {
  sl: boolean;
  results: Concept[];
  query: string;
  courseTerms: ReadonlyMap<string, CourseConcept>;
  onChoose: (concept: Concept) => void;
  onQuery: (value: string) => void;
}) {
  return (
    <section className="search-panel" aria-labelledby="atlas-search-title">
      <h2 className="pane-title" id="atlas-search-title">
        {sl ? 'Iskanje po atlasu' : 'Search the atlas'}
      </h2>
      <Combobox<Concept>
        inline
        items={results}
        value={null}
        onValueChange={(value) => {
          if (value) onChoose(value);
        }}
        inputValue={query}
        onInputValueChange={onQuery}
        itemToStringLabel={(c) => c.name}
        filter={null}
      >
        <ComboboxInput
          autoFocus
          placeholder={sl ? 'Slovensko, latinsko, English…' : 'Name or catalogue ID…'}
          aria-label={sl ? 'Iskanje po atlasu' : 'Search named anatomical structures'}
          showTrigger={false}
        />
        {results.length === 0 && (
          <p className="empty-list" role="status">
            {sl ? 'Ni zadetkov.' : 'No structures match your search.'}
          </p>
        )}
        <ComboboxList className="anatomy-search-results">
          {(c: Concept) => (
            <ComboboxItem key={c.id} value={c}>
              <span className="search-result-name">
                {sl && courseTerms.has(c.id) ? (
                  <>
                    <strong>{courseTerms.get(c.id)!.labels.sl}</strong>
                    <small>
                      {courseTerms.get(c.id)!.labels.la} · {c.name}
                    </small>
                  </>
                ) : (
                  c.name
                )}
              </span>
              <small>{c.id}</small>
            </ComboboxItem>
          )}
        </ComboboxList>
      </Combobox>
    </section>
  );
}
