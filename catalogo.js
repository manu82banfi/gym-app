// ============================================
// CATALOGO ESERCIZI - DATI DI DEFAULT
// ============================================

// Gruppi muscolari
const MUSCOLI = ['Petto', 'Bicipiti', 'Tricipiti', 'Addominali', 'Gambe', 'Dorso', 'Spalle'];

// Colori per badge muscolo
const MUSCOLI_COLORI = {
  'Petto':      '#2582e6',
  'Bicipiti':   '#4CAF50',
  'Tricipiti':  '#f44336',
  'Addominali': '#fa8405',
  'Gambe':      '#8f0663',
  'Dorso':      '#cccccc',
  'Spalle':     '#FFEB3B'
};

// ============================================
// ESERCIZI DI DEFAULT (~55)
// Ogni esercizio ha "muscoli": array di 1 o più gruppi.
// (retrocompatibilità: se manca "muscoli" ma c'è "muscolo",
//  l'app lo converte automaticamente al primo caricamento)
// ============================================
const CATALOGO_DEFAULT = [
  // ---------- PETTO ----------
  { id: 'panca-piana',           nome: 'Panca piana',              muscoli: ['Petto'], foto: '', note: 'Bilanciere, presa media' },
  { id: 'panca-inclinata',       nome: 'Panca inclinata',          muscoli: ['Petto'], foto: '', note: '' },
  { id: 'panca-declinata',       nome: 'Panca declinata',          muscoli: ['Petto'], foto: '', note: '' },
  { id: 'panca-manubri',         nome: 'Panca con manubri',        muscoli: ['Petto'], foto: '', note: '' },
  { id: 'croci-cavi',            nome: 'Croci ai cavi',            muscoli: ['Petto'], foto: '', note: '' },
  { id: 'croci-manubri',         nome: 'Croci con manubri',        muscoli: ['Petto'], foto: '', note: '' },
  { id: 'pectoral-machine',      nome: 'Pectoral machine',         muscoli: ['Petto'], foto: '', note: '' },
  { id: 'push-up',               nome: 'Push-up',                  muscoli: ['Petto', 'Tricipiti'], foto: '', note: 'A corpo libero' },
  { id: 'dip-petto',             nome: 'Dip per petto',            muscoli: ['Petto', 'Tricipiti'], foto: '', note: 'Parallele' },

  // ---------- DORSO ----------
  { id: 'trazioni',              nome: 'Trazioni',                 muscoli: ['Dorso', 'Bicipiti'], foto: '', note: 'Sbarra, presa prona' },
  { id: 'lat-machine',           nome: 'Lat machine',              muscoli: ['Dorso', 'Bicipiti'], foto: '', note: '' },
  { id: 'rematore-bilanciere',   nome: 'Rematore bilanciere',      muscoli: ['Dorso'], foto: '', note: '' },
  { id: 'rematore-manubrio',     nome: 'Rematore manubrio',        muscoli: ['Dorso'], foto: '', note: 'Monolaterale' },
  { id: 'pulley-basso',          nome: 'Pulley basso',             muscoli: ['Dorso'], foto: '', note: '' },
  { id: 'pulldown-braccia-tesa', nome: 'Pulldown braccia tese',    muscoli: ['Dorso'], foto: '', note: '' },
  { id: 'hyperextension',        nome: 'Hyperextension',           muscoli: ['Dorso'], foto: '', note: 'Lombari' },
  { id: 't-bar-row',             nome: 'T-bar row',                muscoli: ['Dorso'], foto: '', note: '' },
  { id: 'seated-row',            nome: 'Seated row machine',       muscoli: ['Dorso'], foto: '', note: '' },
  { id: 'stacco-da-terra',       nome: 'Stacco da terra',          muscoli: ['Dorso', 'Gambe'], foto: '', note: 'Full body' },

  // ---------- GAMBE ----------
  { id: 'squat',                 nome: 'Squat',                    muscoli: ['Gambe'], foto: '', note: 'Bilanciere' },
  { id: 'squat-frontale',        nome: 'Squat frontale',           muscoli: ['Gambe'], foto: '', note: '' },
  { id: 'leg-press',             nome: 'Leg press',                muscoli: ['Gambe'], foto: '', note: '' },
  { id: 'affondi',               nome: 'Affondi',                  muscoli: ['Gambe'], foto: '', note: '' },
  { id: 'affondi-camminati',     nome: 'Affondi camminati',        muscoli: ['Gambe'], foto: '', note: '' },
  { id: 'leg-extension',         nome: 'Leg extension',            muscoli: ['Gambe'], foto: '', note: 'Quadricipiti' },
  { id: 'leg-curl',              nome: 'Leg curl',                 muscoli: ['Gambe'], foto: '', note: 'Femorali' },
  { id: 'stacco-rumeno',         nome: 'Stacco rumeno',            muscoli: ['Gambe', 'Dorso'], foto: '', note: 'Femorali' },
  { id: 'calf-raise',            nome: 'Calf raise',               muscoli: ['Gambe'], foto: '', note: 'Polpacci' },
  { id: 'hip-thrust',            nome: 'Hip thrust',               muscoli: ['Gambe'], foto: '', note: 'Glutei' },
  { id: 'bulgarian-split-squat', nome: 'Bulgarian split squat',    muscoli: ['Gambe'], foto: '', note: '' },

  // ---------- SPALLE ----------
  { id: 'military-press',        nome: 'Military press',           muscoli: ['Spalle', 'Tricipiti'], foto: '', note: 'Bilanciere' },
  { id: 'lento-avanti-manubri',  nome: 'Lento avanti manubri',     muscoli: ['Spalle', 'Tricipiti'], foto: '', note: '' },
  { id: 'alzate-laterali',       nome: 'Alzate laterali',          muscoli: ['Spalle'], foto: '', note: 'Deltoide laterale' },
  { id: 'alzate-frontali',       nome: 'Alzate frontali',          muscoli: ['Spalle'], foto: '', note: 'Deltoide anteriore' },
  { id: 'alzate-posteriori',     nome: 'Alzate posteriori',        muscoli: ['Spalle'], foto: '', note: 'Deltoide posteriore' },
  { id: 'reverse-fly',           nome: 'Reverse fly',              muscoli: ['Spalle'], foto: '', note: '' },
  { id: 'shoulder-press-machine',nome: 'Shoulder press machine',   muscoli: ['Spalle', 'Tricipiti'], foto: '', note: '' },
  { id: 'face-pull',             nome: 'Face pull',                muscoli: ['Spalle', 'Dorso'], foto: '', note: '' },
  { id: 'tirate-al-mento',       nome: 'Tirate al mento',          muscoli: ['Spalle'], foto: '', note: '' },

  // ---------- BICIPITI ----------
  { id: 'curl-bilanciere',       nome: 'Curl bilanciere',          muscoli: ['Bicipiti'], foto: '', note: '' },
  { id: 'curl-manubri',          nome: 'Curl manubri',             muscoli: ['Bicipiti'], foto: '', note: '' },
  { id: 'curl-martello',         nome: 'Curl martello',            muscoli: ['Bicipiti'], foto: '', note: 'Bracciale' },
  { id: 'curl-concentrato',      nome: 'Curl concentrato',         muscoli: ['Bicipiti'], foto: '', note: '' },
  { id: 'curl-cavi',             nome: 'Curl ai cavi',             muscoli: ['Bicipiti'], foto: '', note: '' },
  { id: 'curl-scott',            nome: 'Curl Scott',               muscoli: ['Bicipiti'], foto: '', note: 'Panca Scott' },

  // ---------- TRICIPITI ----------
  { id: 'french-press',          nome: 'French press',             muscoli: ['Tricipiti'], foto: '', note: '' },
  { id: 'pushdown-cavi',         nome: 'Pushdown ai cavi',         muscoli: ['Tricipiti'], foto: '', note: '' },
  { id: 'dip-tricipiti',         nome: 'Dip per tricipiti',        muscoli: ['Tricipiti'], foto: '', note: '' },
  { id: 'kickback',              nome: 'Kickback',                 muscoli: ['Tricipiti'], foto: '', note: '' },
  { id: 'estensioni-sopra-testa',nome: 'Estensioni sopra la testa',muscoli: ['Tricipiti'], foto: '', note: '' },

  // ---------- ADDOMINALI ----------
  { id: 'crunch',                nome: 'Crunch',                   muscoli: ['Addominali'], foto: '', note: '' },
  { id: 'plank',                 nome: 'Plank',                    muscoli: ['Addominali'], foto: '', note: 'Isometrico' },
  { id: 'russian-twist',         nome: 'Russian twist',            muscoli: ['Addominali'], foto: '', note: '' },
  { id: 'leg-raise',             nome: 'Leg raise',                muscoli: ['Addominali'], foto: '', note: 'Sollevamento gambe' },
  { id: 'ab-wheel',              nome: 'Ab wheel',                 muscoli: ['Addominali'], foto: '', note: '' },
  { id: 'mountain-climber',      nome: 'Mountain climber',         muscoli: ['Addominali'], foto: '', note: '' }
];