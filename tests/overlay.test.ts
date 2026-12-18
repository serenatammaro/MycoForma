import { applyGlossaryOverlay, applyKeyOverlay, EMPTY_OVERLAY, optionTargetId, remoteImageId, type ContentOverlay } from '../engine/overlay';
import { createSession, answer, getPosition } from '../engine';
import { ALL_DATASETS, GLOSSARY, availableDatasets } from '../services/datasets';
import { makeKey } from './fixtures';

const key = makeKey();
const q = key.nodes.find((n) => n.kind === 'question' && n.id === key.root)!;
if (q.kind !== 'question') throw new Error('fixture root must be a question');
const opt = q.options[0];

const overlay = (o: Partial<ContentOverlay>): ContentOverlay => ({ ...EMPTY_OVERLAY, ...o });

describe('content overlay (reviewers\' edits and photos)', () => {
  it('returns the same key when there is nothing to apply', () => {
    expect(applyKeyOverlay(key, EMPTY_OVERLAY)).toBe(key);
  });

  it('replaces texts per language without touching the bundled key', () => {
    const out = applyKeyOverlay(
      key,
      overlay({
        edits: [
          { datasetId: key.id, targetKind: 'question', targetId: q.id, field: 'question', locale: 'it', value: 'Domanda corretta' },
          { datasetId: key.id, targetKind: 'option', targetId: optionTargetId(q.id, opt.id), field: 'label', locale: 'en', value: 'Fixed label' },
        ],
      }),
    );
    const q2 = out.nodes.find((n) => n.id === q.id)!;
    expect(q2.kind === 'question' && q2.question.it).toBe('Domanda corretta');
    expect(q2.kind === 'question' && q2.options[0].label).toEqual({ ...opt.label, en: 'Fixed label' });
    // bundled data unchanged
    expect(q.question.it).not.toBe('Domanda corretta');
  });

  it('ignores edits for other keys, unknown elements and non-editable fields', () => {
    const out = applyKeyOverlay(
      key,
      overlay({
        edits: [
          { datasetId: 'other', targetKind: 'question', targetId: q.id, field: 'question', locale: 'it', value: 'X' },
          { datasetId: key.id, targetKind: 'question', targetId: 'missing', field: 'question', locale: 'it', value: 'X' },
          { datasetId: key.id, targetKind: 'option', targetId: optionTargetId(q.id, opt.id), field: 'next', locale: 'it', value: 'hijack' },
        ],
      }),
    );
    const o2 = out.nodes.find((n) => n.id === q.id);
    expect(o2?.kind === 'question' && o2.options[0].next).toBe(opt.next);
    expect(JSON.stringify(out.nodes)).toBe(JSON.stringify(key.nodes));
  });

  it('keeps the path of the key: a session runs the same way', () => {
    const out = applyKeyOverlay(
      key,
      overlay({ edits: [{ datasetId: key.id, targetKind: 'option', targetId: optionTargetId(q.id, opt.id), field: 'label', locale: 'it', value: 'Nuova etichetta' }] }),
    );
    const s1 = answer(key, createSession(key), opt.id);
    const s2 = answer(out, createSession(out), opt.id);
    expect(getPosition(out, s2).kind).toBe(getPosition(key, s1).kind);
  });

  it('adds photos to answers and groups with author and licence', () => {
    const group = key.groups[0];
    const out = applyKeyOverlay(
      key,
      overlay({
        images: [
          { id: 'a', datasetId: key.id, targetKind: 'option', targetId: optionTargetId(q.id, opt.id), uri: 'https://x/a.jpg', author: 'M. Rossi', licence: 'CC BY 4.0', sort: 1, caption: { it: 'Lamelle' } },
          { id: 'b', datasetId: key.id, targetKind: 'group', targetId: group.id, uri: 'https://x/b.jpg', author: 'M. Rossi', licence: 'CC BY 4.0', sort: 2 },
        ],
      }),
    );
    const o2 = out.nodes.find((n) => n.id === q.id);
    expect(o2?.kind === 'question' && o2.options[0].images).toContain(remoteImageId('a'));
    expect(out.groups[0].images).toContain(remoteImageId('b'));
    expect(out.images?.find((i) => i.id === remoteImageId('a'))).toMatchObject({ uri: 'https://x/a.jpg', author: 'M. Rossi', licence: 'CC BY 4.0' });
  });

  it('edits group names as plain text, in Italian only', () => {
    const g = key.groups[0];
    const out = applyKeyOverlay(
      key,
      overlay({
        edits: [
          { datasetId: key.id, targetKind: 'group', targetId: g.id, field: 'name', locale: 'it', value: 'Nome corretto' },
          { datasetId: key.id, targetKind: 'group', targetId: g.id, field: 'name', locale: 'en', value: 'Ignored' },
        ],
      }),
    );
    expect(out.groups[0].name).toBe('Nome corretto');
  });

  it('edits the glossary and adds photos to entries', () => {
    const entry = GLOSSARY.entries[0];
    const out = applyGlossaryOverlay(
      GLOSSARY,
      overlay({
        edits: [{ datasetId: 'glossary', targetKind: 'glossary', targetId: entry.id, field: 'definition', locale: 'it', value: 'Definizione rivista' }],
        images: [{ id: 'g1', datasetId: 'glossary', targetKind: 'glossary', targetId: entry.id, uri: 'https://x/g.jpg', author: 'A', licence: 'CC BY 4.0', sort: 0 }],
      }),
    );
    expect(out.entries[0].definition.it).toBe('Definizione rivista');
    expect(out.entries[0].images).toContain(remoteImageId('g1'));
    expect(GLOSSARY.entries[0].definition.it).not.toBe('Definizione rivista');
  });
});

describe('publication by an admin', () => {
  const draft = ALL_DATASETS.find((d) => d.status === 'draft')!;

  it('a draft key stays hidden from the public until published', () => {
    expect(availableDatasets(ALL_DATASETS, 'production', 'user')).toEqual([]);
    expect(availableDatasets(ALL_DATASETS, 'production', null, [draft.id]).map((d) => d.id)).toEqual([draft.id]);
  });

  it('a published key is marked validated by the overlay', () => {
    expect(applyKeyOverlay(draft, overlay({ published: [draft.id] })).status).toBe('validated');
  });
});
