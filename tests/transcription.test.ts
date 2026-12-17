/**
 * Regression tests for the DRAFT transcription of the diagrams p. 34–35.
 * They check that the data matches the diagrams as transcribed, NOT that the
 * diagrams are scientifically correct (that is the reviewer's job).
 */
import { answer, createSession, formatGroupName, getGroup, getPosition, isProductionReady, validateKey } from '../engine';
import { ALL_DATASETS, GLOSSARY } from '../services/datasets';
import type { ResultNode } from '../types/key';

const key = ALL_DATASETS.find((d) => d.id === 'diagrammi-p34-35')!;

function walk(...answers: string[]): ResultNode {
  const s = answers.reduce((acc, a) => answer(key, acc, a), createSession(key));
  const pos = getPosition(key, s);
  if (pos.kind !== 'result') throw new Error(`Path ${answers.join(' → ')} ended at ${pos.kind}`);
  return pos.node;
}
const names = (r: ResultNode) => r.groups.map((g) => formatGroupName(getGroup(key, g)!, r.annotations?.[g]));

describe('draft key p. 34 — Funghi a lamelle', () => {
  it.each([
    [['si', 'gessosa', 'con'], ['Lactarius']],
    [['si', 'gessosa', 'senza'], ['Russula']],
    [['si', 'fibrosa', 'rosa', 'omogenei'], ['Entoloma', 'Clitopilus', 'Rhodocybe']],
    [['si', 'fibrosa', 'rosa', 'eterogenei', 'assente'], ['Pluteus (senza volva)']],
    [['si', 'fibrosa', 'rosa', 'eterogenei', 'presente'], ['Volvariella (con volva)']],
    [['si', 'fibrosa', 'bianca', 'eterogenei', 'presente'], ['Amanita', 'Limacella']],
    [['si', 'fibrosa', 'bianca', 'eterogenei', 'assente'], ['Generi lepiotoidi']],
    [['si', 'fibrosa', 'bianca', 'omogenei', 'ceracee'], ['Hygrophorus', 'Hygrocybe', 'Cuphophyllus', '(Laccaria)']],
    [['si', 'fibrosa', 'bianca', 'omogenei', 'sottili', 'decorrenti', 'terricoli'], ['Clitocybe', 'Lepista p.p.', 'Leucopaxillus', 'Catathelasma']],
    [['si', 'fibrosa', 'bianca', 'omogenei', 'sottili', 'decorrenti', 'lignicoli'], ['Pleurotus', 'Hohenbuehelia', 'Lentinus', 'Lentinellus', 'Omphalotus', 'Armillaria']],
    [['si', 'fibrosa', 'bianca', 'omogenei', 'sottili', 'non-decorrenti', 'carnosi'], ['Tricholoma', 'Lepista p.p.', 'Melanoleuca', 'Lyophyllum']],
    [['si', 'fibrosa', 'bianca', 'omogenei', 'sottili', 'non-decorrenti', 'esili'], ['Collybia', 'Marasmius', 'Mycena', 'Laccaria', 'Flammulina', 'Xerula']],
    [['si', 'fibrosa', 'bruna-ocra', 'decorrenti'], ['Paxillus', '(Tubaria)']],
    [['si', 'fibrosa', 'bruna-ocra', 'non-decorrenti', 'anello'], ['Pholiota', 'Agrocybe p.p.', 'Gymnopilus spectabilis', 'Hebeloma radicosum', 'Galerina', 'Cortinarius caperatus']],
    [['si', 'fibrosa', 'bruna-ocra', 'non-decorrenti', 'cortina'], ['Cortinarius', 'Inocybe', 'Hebeloma']],
    [['si', 'fibrosa', 'bruna-ocra', 'non-decorrenti', 'senza'], ['Inocybe', 'Hebeloma', 'Bolbitius', 'Conocybe', 'Gymnopilus', 'Agrocybe p.p.']],
    [['si', 'fibrosa', 'bruno-porpora-nera', 'decorrenti'], ['Gomphidius', 'Chroogomphus']],
    [['si', 'fibrosa', 'bruno-porpora-nera', 'non-decorrenti', 'con'], ['Agaricus', 'Stropharia', '(Panaeolus semiovatus)', '(Coprinus comatus)']],
    [['si', 'fibrosa', 'bruno-porpora-nera', 'non-decorrenti', 'senza'], ['Hypholoma', 'Psilocybe', 'Coprinus', 'Panaeolus', 'Psathyrella']],
  ])('%j → %j', (path, expected) => {
    expect(names(walk(...path))).toEqual(expected);
  });
});

describe('draft key p. 35 — Funghi epigei senza lamelle', () => {
  it.each([
    [['no', 'si', 'pliciforme'], ['Cantharellus', 'Craterellus p.p.']],
    [['no', 'si', 'chiodo'], ['Leotia', 'Cudonia', '(Cordyceps)']],
    [['no', 'si', 'mitra-cerebriforme'], ['Gyromitra']],
    [['no', 'si', 'mitra-alveoli'], ['Morchella', 'Mitrophora']],
    [['no', 'si', 'sella'], ['Helvella', 'Verpa', 'Phallus']],
    [['no', 'si', 'aculei'], ['Hydnaceae', 'Pseudohydnum']],
    [['no', 'si', 'tubuli', 'carnosa', 'con'], ['Suillus', 'Strobilomyces']],
    [['no', 'si', 'tubuli', 'carnosa', 'senza'], ['Boletus', 'Xerocomus', 'Suillus', 'Leccinum', 'Tylopilus', 'Porphyrellus', 'Gyroporus', 'Gyrodon', 'Chalciporus', 'Buchwaldoboletus']],
    [['no', 'si', 'tubuli', 'coriacea'], ['Polyporaceae s.l.']],
    [['no', 'no', 'coralloide'], ['Ramaria', 'Clavulina', 'Clavulinopsis', 'Calocera (gelatinoso)']],
    [['no', 'no', 'gelatinoso'], ['Tremella', 'Exidia']],
    [['no', 'no', 'stella'], ['Geastrum', 'Astraeus']],
    [['no', 'no', 'chiodo'], ['Leotia', 'Cudonia', 'Spathularia', 'Geoglossum', 'Cordyceps']],
    [['no', 'no', 'clava'], ['Clavariadelphus', 'Gomphus', 'Clavaria', 'Cordyceps', 'Craterellus p.p.']],
    [['no', 'no', 'coppa', 'gelatinosa'], ['Auricularia']],
    [['no', 'no', 'coppa', 'ceracea'], ['Ascomiceti (Peziza, Otidea, Tarzetta…)']],
    [['no', 'no', 'globosa', 'gleba-bianca'], ['Lycoperdaceae']],
    [['no', 'no', 'globosa', 'gleba-scura'], ['Scleroderma', 'Pisolithus (a cellette)']],
    [['no', 'no', 'globosa', 'peridio-gelatinoso'], ['cfr. Phallales (esemplari giovani)']],
  ])('%j → %j', (path, expected) => {
    expect(names(walk(...path))).toEqual(expected);
  });

  it('preserves the dotted cross-connections as shared nodes', () => {
    expect(walk('no', 'no', 'aculei')).toBe(walk('no', 'si', 'aculei'));
    expect(walk('no', 'no', 'tubuli')).toBe(walk('no', 'si', 'tubuli', 'coriacea'));
  });
});

describe('draft key integrity', () => {
  it('is structurally valid with no warnings', () => {
    const r = validateKey(key, { glossary: GLOSSARY });
    expect(r.errors).toEqual([]);
    expect(r.warnings).toEqual([]);
  });

  it('is draft everywhere and never production ready', () => {
    expect(key.status).toBe('draft');
    expect(key.nodes.every((n) => n.status === 'draft')).toBe(true);
    expect(key.groups.every((g) => g.status === 'draft')).toBe(true);
    expect(isProductionReady(key)).toBe(false);
  });

  it('cites the diagram page for every node', () => {
    for (const n of key.nodes) expect([34, 35]).toContain(n.source?.page);
  });

  it('contains only the species named in the diagrams', () => {
    expect(key.groups.filter((g) => g.rank === 'species').map((g) => g.name).sort()).toEqual(
      ['Coprinus comatus', 'Cortinarius caperatus', 'Gymnopilus spectabilis', 'Hebeloma radicosum', 'Panaeolus semiovatus'],
    );
  });

  it('every result box lists at least one group (no pending transcription)', () => {
    for (const n of key.nodes) if (n.kind === 'result') expect(n.groups.length).toBeGreaterThan(0);
  });
});
