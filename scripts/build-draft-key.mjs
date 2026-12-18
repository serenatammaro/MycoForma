// Generates data/draft/diagrammi-p34-35.draft.json from the transcription below.
//   node scripts/build-draft-key.mjs
//
// The transcription follows the two diagrams verbatim (labels, names,
// qualifiers, brackets). The QUESTION SENTENCES are not in the diagrams: they
// were written for the app and must be reviewed. Everything is status "draft".
import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EN } from './draft-key.en.mjs';

/** Italian text + its English translation; fails the build if a translation is missing. */
function T(it) {
  if (!(it in EN)) throw new Error(`Missing English translation for: ${JSON.stringify(it)}`);
  return { it, en: EN[it] };
}

const P34 = 'Diagramma "Funghi a lamelle"';
const P35 = 'Diagramma "Funghi epigei senza lamelle"';
const src = (page, locator) => ({ document: page === 34 ? P34 : P35, page, locator });

const nodes = [];
const groups = new Map();

// ---- helpers -------------------------------------------------------------
const RANK = {
  species: ['gymnopilus-spectabilis', 'hebeloma-radicosum', 'cortinarius-caperatus', 'panaeolus-semiovatus', 'coprinus-comatus'],
  family: ['hydnaceae', 'polyporaceae', 'lycoperdaceae'],
  order: ['phallales'],
  morphological_group: ['generi-lepiotoidi'],
  other: ['ascomiceti'],
};
const rankOf = (id) => Object.entries(RANK).find(([, ids]) => ids.includes(id))?.[0] ?? 'genus';
const slug = (name) => name.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');

/** Group spec: "Name" | ["Name", {parenthesized, prefix, suffix}] */
function result(id, page, locator, specs, reviewNotes) {
  const ids = [];
  const annotations = {};
  for (const spec of specs) {
    const [name, ann] = Array.isArray(spec) ? spec : [spec];
    const gid = slug(name);
    if (!groups.has(gid)) {
      const g = { id: gid, name, rank: rankOf(gid), status: 'draft' };
      if (gid === 'polyporaceae') g.qualifier = 's.l.';
      groups.set(gid, g);
    }
    ids.push(gid);
    if (ann) annotations[gid] = ann;
  }
  const node = { kind: 'result', id, groups: ids, status: 'draft', source: src(page, locator) };
  if (Object.keys(annotations).length) node.annotations = annotations;
  if (reviewNotes) node.reviewNotes = reviewNotes;
  nodes.push(node);
}

function question(id, page, question, options, extra = {}) {
  const type = options.length === 2 ? 'binary' : 'multiple';
  nodes.push({
    kind: 'question',
    id,
    type,
    question: T(question),
    ...(extra.help ? { help: T(extra.help) } : {}),
    ...(extra.howToObserve ? { howToObserve: T(extra.howToObserve) } : {}),
    ...(extra.glossary ? { glossary: extra.glossary } : {}),
    source: src(page, extra.locator),
    status: 'draft',
    ...(extra.reviewNotes ? { reviewNotes: extra.reviewNotes } : {}),
    options: options.map(([oid, label, next, characteristic]) => ({
      id: oid,
      label: T(label),
      characteristic: T(characteristic ?? label),
      next,
    })),
  });
}

const paren = { parenthesized: true };
const pp = { suffix: 'p.p.' };

// ---- Root ----------------------------------------------------------------
question('radice-lamelle', 34, 'Il fungo presenta lamelle?', [
  ['si', 'Sì', 'a-carne', 'Funghi a lamelle'],
  ['no', 'No', 'b-cappello', 'Funghi epigei senza lamelle'],
], {
  locator: 'Titoli dei diagrammi p. 34 ("Funghi a lamelle") e p. 35 ("Funghi epigei senza lamelle")',
  howToObserve: "Osserva la parte inferiore del cappello: le lamelle sono sottili lamine disposte a raggiera. Pieghe basse, spesse e ramificate (imenoforo pliciforme) non sono lamelle.",
  glossary: ['lamelle', 'imenoforo', 'imenoforo-pliciforme'],
  reviewNotes: [
    'Domanda iniziale richiesta dal brief: nei diagrammi non compare come domanda ma come titolo delle due pagine.',
    'Il ramo "No" copre solo i funghi EPIGEI (p. 35): i funghi ipogei non sono trattati.',
    "Rischio di confusione tra lamelle e imenoforo pliciforme (Cantharellus): valutare se l'avvertenza nel testo è sufficiente.",
  ],
});

// ---- Page 34: Funghi a lamelle -------------------------------------------
question('a-carne', 34, 'Com\'è la carne del fungo?', [
  ['gessosa', 'Carne gessosa', 'a-gessosa-lattice'],
  ['fibrosa', 'Carne ± fibrosa', 'a-fibrosa-sporata'],
], {
  locator: 'Primo bivio sotto "Funghi a lamelle"',
  help: 'Carne gessosa: si spezza in modo netto, come un gessetto. Carne ± fibrosa: si sfilaccia in fibre.',
  howToObserve: 'Spezza un piccolo frammento del gambo e osserva se la rottura è netta e granulosa oppure fibrosa.',
  glossary: ['carne-gessosa', 'carne-fibrosa'],
});

question('a-gessosa-lattice', 34, 'Spezzando la carne o le lamelle, fuoriesce lattice?', [
  ['con', 'Con lattice', 'r-lactarius'],
  ['senza', 'Senza lattice', 'r-russula'],
], {
  locator: 'Ramo "Carne gessosa"',
  howToObserve: 'Incidi o spezza delicatamente una lamella o il bordo del cappello e osserva se esce un liquido. In esemplari vecchi o secchi il lattice può essere scarso.',
  glossary: ['lattice'],
});
result('r-lactarius', 34, 'Carne gessosa → Con lattice', ['Lactarius']);
result('r-russula', 34, 'Carne gessosa → Senza lattice', ['Russula']);

question('a-fibrosa-sporata', 34, 'Di che colore è la polvere sporale (sporata)?', [
  ['bianca', 'Bianca o biancastra', 'a-bianca-struttura', 'Polvere sporale bianca o biancastra'],
  ['rosa', 'Rosa', 'a-rosa-struttura', 'Polvere sporale rosa'],
  ['bruna-ocra', 'Bruna o ocra', 'a-ocra-lamelle', 'Polvere sporale bruna o ocra'],
  ['bruno-porpora-nera', 'Bruno porpora o nera', 'a-porpora-lamelle', 'Polvere sporale bruno porpora o nera'],
], {
  locator: 'Quattro rami colorati sotto "Carne ± fibrosa"',
  help: 'Attenzione: il colore della polvere sporale può essere diverso dal colore delle lamelle.',
  howToObserve: 'Appoggia il cappello, lamelle in basso, su un foglio metà bianco e metà nero; copri e attendi alcune ore, poi osserva il deposito di spore.',
  glossary: ['sporata', 'lamelle'],
  reviewNotes: ['Il diagramma mostra per ogni colore una barra sfumata (es. dal bianco al giallo per "bianca o biancastra"): valutare come comunicare le tonalità intermedie.'],
});

// Bianca
question('a-bianca-struttura', 34, 'Il fungo è omogeneo o eterogeneo, e come sono le lamelle?', [
  ['eterogenei', 'Funghi eterogenei, lamelle libere', 'a-bianca-velo'],
  ['omogenei', 'Funghi omogenei, lamelle non libere', 'a-bianca-spessore'],
], {
  locator: 'Ramo "Polvere sporale bianca o biancastra"',
  glossary: ['eterogeneo', 'omogeneo', 'lamelle-libere'],
  reviewNotes: ['Ogni opzione combina due caratteri (struttura + inserzione delle lamelle). Se l\'utente osserva una combinazione diversa (es. eterogeneo con lamelle non libere) deve usare "Non so".'],
});
question('a-bianca-velo', 34, 'È presente il velo generale?', [
  ['presente', 'Velo generale presente', 'r-amanita-limacella'],
  ['assente', 'Velo generale assente', 'r-lepiotoidi'],
], {
  locator: 'Bianca → Funghi eterogenei, lamelle libere',
  howToObserve: 'Cerca i residui del velo generale: volva alla base del gambo (scava con cura: può restare nel terreno) o frammenti sul cappello.',
  glossary: ['velo-generale', 'volva'],
});
result('r-amanita-limacella', 34, 'Bianca → Eterogenei → Velo generale presente', ['Amanita', 'Limacella']);
result('r-lepiotoidi', 34, 'Bianca → Eterogenei → Velo generale assente', ['Generi lepiotoidi'],
  ['"Generi lepiotoidi" è un raggruppamento morfologico: nel diagramma non sono elencati i generi inclusi.']);

question('a-bianca-spessore', 34, 'Come sono le lamelle?', [
  ['ceracee', 'Lamelle spesse e ceracee', 'r-igrofori'],
  ['sottili', 'Lamelle sottili, non particolarmente spesse', 'a-bianca-inserzione'],
], { locator: 'Bianca → Funghi omogenei, lamelle non libere', glossary: ['lamelle-ceracee'] });
result('r-igrofori', 34, 'Bianca → Omogenei → Lamelle spesse e ceracee', ['Hygrophorus', 'Hygrocybe', 'Cuphophyllus', ['Laccaria', paren]],
  ['Laccaria compare tra parentesi qui e senza parentesi nel ramo "Più esili e/o elastici/fibrosi".']);

question('a-bianca-inserzione', 34, 'Le lamelle sono decorrenti?', [
  ['decorrenti', 'Lamelle decorrenti', 'a-bianca-substrato'],
  ['non-decorrenti', 'Lamelle non decorrenti', 'a-bianca-taglia'],
], { locator: 'Bianca → Omogenei → Lamelle sottili', glossary: ['lamelle-decorrenti'] });
question('a-bianca-substrato', 34, 'Dove cresce il fungo?', [
  ['terricoli', 'Terricoli', 'r-bianca-terricoli', 'Terricolo'],
  ['lignicoli', 'Lignicoli', 'r-bianca-lignicoli', 'Lignicolo'],
], {
  locator: 'Bianca → Omogenei → Sottili → Decorrenti',
  howToObserve: 'Controlla se il fungo nasce dal terreno o dal legno (tronchi, ceppaie, rami). Il legno può essere interrato: scava con cura alla base.',
  glossary: ['terricolo', 'lignicolo'],
});
result('r-bianca-terricoli', 34, 'Bianca → … → Decorrenti → Terricoli', ['Clitocybe', ['Lepista', pp], 'Leucopaxillus', 'Catathelasma']);
result('r-bianca-lignicoli', 34, 'Bianca → … → Decorrenti → Lignicoli', ['Pleurotus', 'Hohenbuehelia', 'Lentinus', 'Lentinellus', 'Omphalotus', 'Armillaria']);
question('a-bianca-taglia', 34, 'Che consistenza e dimensioni ha lo sporoforo?', [
  ['carnosi', 'Carnosi, medio-grandi', 'r-bianca-carnosi'],
  ['esili', 'Più esili e/o elastici/fibrosi', 'r-bianca-esili'],
], {
  locator: 'Bianca → Omogenei → Sottili → Non decorrenti',
  glossary: ['sporoforo'],
  reviewNotes: ['Criterio dimensionale non quantificato nel diagramma ("medio-grandi"): valutare se aggiungere un riferimento.'],
});
result('r-bianca-carnosi', 34, 'Bianca → … → Non decorrenti → Carnosi, medio-grandi', ['Tricholoma', ['Lepista', pp], 'Melanoleuca', 'Lyophyllum']);
result('r-bianca-esili', 34, 'Bianca → … → Non decorrenti → Più esili', ['Collybia', 'Marasmius', 'Mycena', 'Laccaria', 'Flammulina', 'Xerula']);

// Rosa
question('a-rosa-struttura', 34, 'Il fungo è omogeneo o eterogeneo?', [
  ['omogenei', 'Omogenei', 'r-rosa-omogenei'],
  ['eterogenei', 'Eterogenei, lamelle libere', 'a-rosa-volva'],
], { locator: 'Ramo "Polvere sporale rosa"', glossary: ['omogeneo', 'eterogeneo', 'lamelle-libere'] });
result('r-rosa-omogenei', 34, 'Rosa → Omogenei', ['Entoloma', 'Clitopilus', 'Rhodocybe']);
question('a-rosa-volva', 34, 'Alla base del gambo è presente una volva?', [
  ['assente', 'Senza volva', 'r-pluteus'],
  ['presente', 'Con volva', 'r-volvariella'],
], {
  locator: 'Rosa → Eterogenei, lamelle libere (annotazioni tra parentesi)',
  howToObserve: 'Scava con cura alla base del gambo: la volva può restare nel terreno.',
  glossary: ['volva'],
  reviewNotes: ['Nel diagramma questo NON è un bivio: è un unico riquadro "Pluteus (senza volva) / Volvariella (con volva)". La domanda è stata ricavata dalle annotazioni tra parentesi. Scelta confermata dal committente (13/12/2026); resta da validare da parte del micologo.'],
});
result('r-pluteus', 34, 'Rosa → Eterogenei → "Pluteus (senza volva)"', [['Pluteus', { suffix: '(senza volva)' }]]);
result('r-volvariella', 34, 'Rosa → Eterogenei → "Volvariella (con volva)"', [['Volvariella', { suffix: '(con volva)' }]]);

// Bruna o ocra
question('a-ocra-lamelle', 34, 'Le lamelle sono decorrenti?', [
  ['decorrenti', 'Lamelle decorrenti', 'r-paxillus'],
  ['non-decorrenti', 'Lamelle non decorrenti', 'a-ocra-velo'],
], { locator: 'Ramo "Polvere sporale bruna o ocra"', glossary: ['lamelle-decorrenti'] });
result('r-paxillus', 34, 'Bruna o ocra → Lamelle decorrenti', ['Paxillus', ['Tubaria', paren]]);
question('a-ocra-velo', 34, 'Che resti di velo parziale sono presenti?', [
  ['anello', 'Con anello', 'r-ocra-anello'],
  ['cortina', 'Con cortina', 'r-ocra-cortina'],
  ['senza', 'Senza velo parziale', 'r-ocra-senza-velo'],
], {
  locator: 'Bruna o ocra → Lamelle non decorrenti',
  howToObserve: 'Osserva il gambo e il margine del cappello, meglio su esemplari giovani: un anello membranoso o una cortina fibrillosa possono sparire negli esemplari adulti.',
  glossary: ['velo-parziale', 'anello', 'cortina'],
  reviewNotes: ['Inocybe e Hebeloma compaiono sia in "Con cortina" sia in "Senza velo parziale"; Agrocybe p.p. sia in "Con anello" sia in "Senza velo parziale".'],
});
result('r-ocra-anello', 34, 'Bruna o ocra → Non decorrenti → Con anello',
  ['Pholiota', ['Agrocybe', pp], 'Gymnopilus spectabilis', 'Hebeloma radicosum', 'Galerina', 'Cortinarius caperatus'],
  ['Il riquadro cita tre specie come eccezioni dentro generi che altrove compaiono in altri rami (Gymnopilus, Hebeloma, Cortinarius).']);
result('r-ocra-cortina', 34, 'Bruna o ocra → Non decorrenti → Con cortina', ['Cortinarius', 'Inocybe', 'Hebeloma']);
result('r-ocra-senza-velo', 34, 'Bruna o ocra → Non decorrenti → Senza velo parziale',
  ['Inocybe', 'Hebeloma', 'Bolbitius', 'Conocybe', 'Gymnopilus', ['Agrocybe', pp]]);

// Bruno porpora o nera
question('a-porpora-lamelle', 34, 'Le lamelle sono decorrenti?', [
  ['decorrenti', 'Lamelle decorrenti', 'r-gomphidius'],
  ['non-decorrenti', 'Lamelle non decorrenti', 'a-porpora-anello'],
], { locator: 'Ramo "Polvere sporale bruno porpora o nera"', glossary: ['lamelle-decorrenti'] });
result('r-gomphidius', 34, 'Bruno porpora o nera → Lamelle decorrenti', ['Gomphidius', 'Chroogomphus']);
question('a-porpora-anello', 34, "Sul gambo è presente l'anello?", [
  ['con', 'Con anello', 'r-porpora-anello'],
  ['senza', 'Senza anello', 'r-porpora-senza-anello'],
], { locator: 'Bruno porpora o nera → Lamelle non decorrenti', glossary: ['anello'] });
result('r-porpora-anello', 34, 'Bruno porpora o nera → Non decorrenti → Con anello',
  ['Agaricus', 'Stropharia', ['Panaeolus semiovatus', paren], ['Coprinus comatus', paren]]);
result('r-porpora-senza-anello', 34, 'Bruno porpora o nera → Non decorrenti → Senza anello',
  ['Hypholoma', 'Psilocybe', 'Coprinus', 'Panaeolus', 'Psathyrella'],
  ['"Coprinus" è qui inteso in senso tradizionale (ampio): verificare la nomenclatura attuale.']);

// ---- Page 35: Funghi epigei senza lamelle --------------------------------
question('b-cappello', 35, 'Lo sporoforo ha un cappello ben distinto?', [
  ['si', 'Sporoforo con cappello ben distinto', 'b-cap-tipo'],
  ['no', 'Assenza di un vero e proprio cappello', 'b-nocap-forma'],
], {
  locator: 'Primo bivio sotto "Funghi epigei senza lamelle"',
  glossary: ['sporoforo'],
  reviewNotes: ['Alcuni gruppi sono raggiungibili da entrambi i rami (Leotia, Cudonia, Cordyceps, Craterellus p.p.; imenoforo ad aculei e a tubuli e pori tramite le linee tratteggiate).'],
});

question('b-cap-tipo', 35, 'Com\'è il cappello (o lo sporoforo)?', [
  ['pliciforme', 'Cappello con imenoforo pliciforme', 'r-cantharellus'],
  ['chiodo', 'Sporoforo a forma di chiodo', 'r-cap-chiodo'],
  ['mitra-cerebriforme', 'Cappello (mitra) cerebriforme', 'r-gyromitra'],
  ['mitra-alveoli', 'Cappello (mitra) formato da alveoli', 'r-morchella'],
  ['sella', 'Cappello a forma di sella, coppa o ditale', 'r-helvella'],
  ['aculei', 'Cappello con imenoforo ad aculei', 'r-aculei'],
  ['tubuli', 'Cappello con imenoforo a tubuli e pori', 'b-tubuli-consistenza'],
], {
  locator: 'Sette rami attorno a "Sporoforo con cappello ben distinto"',
  howToObserve: 'Guarda la forma del cappello e la sua parte inferiore: pieghe, aculei, tubuli e pori, oppure una mitra a cervello o ad alveoli.',
  glossary: ['imenoforo-pliciforme', 'aculei', 'tubuli', 'pori', 'mitra'],
  reviewNotes: ['Domanda a 7 opzioni ricavata dalla disposizione a raggiera: l\'ordine delle opzioni non è indicato nel diagramma.'],
});
result('r-cantharellus', 35, 'Con cappello → Imenoforo pliciforme', ['Cantharellus', ['Craterellus', pp]]);
result('r-cap-chiodo', 35, 'Con cappello → A forma di chiodo', ['Leotia', 'Cudonia', ['Cordyceps', paren]]);
result('r-gyromitra', 35, 'Con cappello → Mitra cerebriforme', ['Gyromitra']);
result('r-morchella', 35, 'Con cappello → Mitra formata da alveoli', ['Morchella', 'Mitrophora']);
result('r-helvella', 35, 'Con cappello → Sella, coppa o ditale', ['Helvella', 'Verpa', 'Phallus']);
result('r-aculei', 35, 'Cappello con imenoforo ad aculei (raggiungibile anche dal ramo senza cappello, linea tratteggiata)', ['Hydnaceae', 'Pseudohydnum']);

question('b-tubuli-consistenza', 35, 'Che consistenza ha il fungo e si separa l\'imenoforo?', [
  ['carnosa', 'Consistenza ± carnosa, imenoforo separabile (Boletaceae)', 'b-boletaceae-anello', 'Consistenza ± carnosa, imenoforo separabile'],
  ['coriacea', 'Consistenza ± coriacea, imenoforo non separabile', 'r-polyporaceae'],
], {
  locator: 'Con cappello → Imenoforo a tubuli e pori',
  howToObserve: 'Prova a staccare delicatamente lo strato di tubuli dalla carne del cappello con un dito o un coltellino.',
  glossary: ['tubuli', 'pori', 'imenoforo-separabile'],
});
question('b-boletaceae-anello', 35, "Sul gambo è presente l'anello?", [
  ['con', 'Con anello', 'r-boletaceae-anello'],
  ['senza', 'Senza anello', 'r-boletaceae-senza-anello'],
], { locator: 'Con cappello → Tubuli e pori → ± carnosa (Boletaceae)', glossary: ['anello'] });
result('r-boletaceae-anello', 35, 'Boletaceae → Con anello', ['Suillus', 'Strobilomyces']);
result('r-boletaceae-senza-anello', 35, 'Boletaceae → Senza anello',
  ['Boletus', 'Xerocomus', 'Suillus', 'Leccinum', 'Tylopilus', 'Porphyrellus', 'Gyroporus', 'Gyrodon', 'Chalciporus', 'Buchwaldoboletus'],
  ['Suillus compare sia "Con anello" sia "Senza anello". Diversi generi sono oggi inquadrati in famiglie diverse da Boletaceae (es. Suillus, Gyroporus): verificare.']);
result('r-polyporaceae', 35, 'Consistenza ± coriacea, imenoforo non separabile (raggiungibile anche dal ramo senza cappello, linea tratteggiata "(imenoforo a tubuli e pori)")', ['Polyporaceae']);

question('b-nocap-forma', 35, 'Che forma ha lo sporoforo?', [
  ['coralloide', 'Sporoforo ± coralloide', 'r-coralloide'],
  ['gelatinoso', 'Sporoforo gelatinoso, cerebriforme', 'r-tremella'],
  ['stella', 'Sporoforo a forma di stella', 'r-stella'],
  ['chiodo', 'Sporoforo a forma di chiodo o spatola', 'r-nocap-chiodo'],
  ['clava', 'Sporoforo a forma di clava o di trombetta', 'r-clava'],
  ['coppa', 'Sporoforo a forma di coppa o di orecchio', 'b-coppa-consistenza'],
  ['globosa', 'Sporoforo di forma ± globosa', 'b-globosa'],
  ['aculei', 'Imenoforo ad aculei', 'r-aculei'],
  ['tubuli', 'Imenoforo a tubuli e pori', 'r-polyporaceae'],
], {
  locator: 'Rami attorno a "Assenza di un vero e proprio cappello" (le ultime due opzioni corrispondono alle linee tratteggiate)',
  glossary: ['sporoforo', 'aculei', 'tubuli', 'pori'],
  reviewNotes: [
    'Le opzioni "Imenoforo ad aculei" e "Imenoforo a tubuli e pori" traducono le linee tratteggiate del diagramma e portano agli stessi riquadri del ramo con cappello.',
    'Domanda a 9 opzioni: l\'ordine non è indicato nel diagramma.',
  ],
});
result('r-coralloide', 35, 'Senza cappello → ± coralloide', ['Ramaria', 'Clavulina', 'Clavulinopsis', ['Calocera', { suffix: '(gelatinoso)' }]]);
result('r-tremella', 35, 'Senza cappello → Gelatinoso, cerebriforme', ['Tremella', 'Exidia']);
result('r-stella', 35, 'Senza cappello → A forma di stella', ['Geastrum', 'Astraeus']);
result('r-nocap-chiodo', 35, 'Senza cappello → A forma di chiodo o spatola', ['Leotia', 'Cudonia', 'Spathularia', 'Geoglossum', 'Cordyceps']);
result('r-clava', 35, 'Senza cappello → A forma di clava o di trombetta', ['Clavariadelphus', 'Gomphus', 'Clavaria', 'Cordyceps', ['Craterellus', pp]]);
question('b-coppa-consistenza', 35, 'Che consistenza ha lo sporoforo?', [
  ['gelatinosa', 'Consistenza gelatinosa', 'r-auricularia'],
  ['ceracea', 'Consistenza ± ceracea', 'r-ascomiceti'],
], { locator: 'Senza cappello → A forma di coppa o di orecchio' });
result('r-auricularia', 35, 'Coppa o orecchio → Consistenza gelatinosa', ['Auricularia']);
result('r-ascomiceti', 35, 'Coppa o orecchio → Consistenza ± ceracea', [['Ascomiceti', { suffix: '(Peziza, Otidea, Tarzetta…)' }]],
  ['"Ascomiceti" è un raggruppamento molto ampio; i generi tra parentesi sono esempi ("…" nel diagramma).']);
question('b-globosa', 35, 'Come sono la gleba e il peridio?', [
  ['gleba-bianca', 'Gleba bianca, poi giallo verdastra, tenera', 'r-lycoperdaceae'],
  ['gleba-scura', 'Gleba presto bruna o nera, compatta; peridio coriaceo', 'r-scleroderma'],
  ['peridio-gelatinoso', 'Peridio gelatinoso, parte interna compatta, con gleba verdastra', 'r-phallales'],
], {
  locator: 'Senza cappello → Di forma ± globosa',
  howToObserve: "Taglia l'esemplare a metà dall'alto in basso e osserva il colore e la consistenza dell'interno (gleba) e dell'involucro (peridio).",
  glossary: ['gleba', 'peridio'],
});
result('r-lycoperdaceae', 35, 'Globosa → Gleba bianca, poi giallo verdastra', ['Lycoperdaceae']);
result('r-scleroderma', 35, 'Globosa → Gleba presto bruna o nera; peridio coriaceo', ['Scleroderma', ['Pisolithus', { suffix: '(a cellette)' }]]);
result('r-phallales', 35, 'Globosa → Peridio gelatinoso, gleba verdastra', [['Phallales', { prefix: 'cfr.', suffix: '(esemplari giovani)' }]],
  ['Riferimento indicativo ("cfr.") a esemplari giovani, allo stadio di "uovo". Phallus compare anche nel ramo con cappello (sella, coppa o ditale).']);

// ---- Write ------------------------------------------------------------------
const key = {
  schemaVersion: 1,
  id: 'diagrammi-p34-35',
  version: '0.1.0-draft',
  title: T('Da “Primi passi in micologia” – AA. VV., Gruppo Micologico G. Bresadola, Trento, nuova serie 51–53 – pp. 34–35'),
  description: T(
    'Trascrizione in bozza dei diagrammi "Funghi a lamelle" (p. 34) e "Funghi epigei senza lamelle" (p. 35). Le frasi delle domande sono state scritte per l\'app; etichette e nomi seguono il diagramma. Non usare per riconoscimenti reali.',
  ),
  status: 'draft',
  root: 'radice-lamelle',
  sources: [
    { document: 'AA. VV., Primi passi in micologia, Gruppo Micologico G. Bresadola, Trento, nuova serie 51–53. ' + P34, page: 34, note: 'Anno di pubblicazione da indicare' },
    { document: 'AA. VV., Primi passi in micologia, Gruppo Micologico G. Bresadola, Trento, nuova serie 51–53. ' + P35, page: 35, note: 'Anno di pubblicazione da indicare' },
  ],
  nodes,
  groups: [...groups.values()],
  images: [],
};

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'data', 'draft', 'diagrammi-p34-35.draft.json');
writeFileSync(out, JSON.stringify(key, null, 2) + '\n');
console.log(`Wrote ${nodes.length} nodes, ${groups.size} groups → ${out}`);
