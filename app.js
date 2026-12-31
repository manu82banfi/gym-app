// VARIABILI GLOBALI
let schede = [];
let catalogo = [];
let attiva = null;
let currentMode = 'edit';
let filtroMuscolo = 'Tutti';
let filtroTesto = '';
let esercizioInModifica = null;
let ordinamentoInterno = 'az';
let _searchWasFocused = false;
let _searchSelectionStart = null;
let _searchSelectionEnd = null;

// ============================================
// CONFIGURAZIONE MARKER
// ============================================
const MARKERS = [
  { color: '#2582e6', nome: 'Petto',       textColor: 'white' },
  { color: '#4CAF50', nome: 'Bicipiti',    textColor: 'white' },
  { color: '#f44336', nome: 'Tricipiti',   textColor: 'white' },
  { color: '#fa8405', nome: 'Addominali',  textColor: 'white' },
  { color: '#8f0663', nome: 'Gambe',       textColor: 'white' },
  { color: '#cccccc', nome: 'Dorso',       textColor: 'black' },
  { color: '#FFEB3B', nome: 'Spalle',      textColor: 'black' }
];

// ============================================
// UTILITY
// ============================================
function escapeHtml(text) {
  if (text === null || text === undefined) return '';
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function isMobile() {
  return window.matchMedia && window.matchMedia('(max-width: 900px)').matches;
}

function getTextColorForBg(bg) {
  if (!bg || bg[0] !== '#') return '#fff';
  const c = bg.replace('#', '');
  if (c.length !== 6) return '#fff';
  const r = parseInt(c.substr(0, 2), 16);
  const g = parseInt(c.substr(2, 2), 16);
  const b = parseInt(c.substr(4, 2), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.6 ? '#000' : '#fff';
}

function getFotoPrincipale(ex) {
  if (!ex) return '';
  return ex.fotoStart || ex.foto || ex.fotoPeak || '';
}

function normalizzaEsercizio(ex) {
  if (!ex) return ex;
  if (!Array.isArray(ex.muscoli) || ex.muscoli.length === 0) {
    if (ex.muscolo) {
      ex.muscoli = [ex.muscolo];
    } else {
      ex.muscoli = [];
    }
  }
  if ('muscolo' in ex) delete ex.muscolo;
  return ex;
}

function normalizzaCatalogo() {
  if (!Array.isArray(catalogo)) return;
  catalogo.forEach(normalizzaEsercizio);
}

function ordinaCatalogo() {
  if (!Array.isArray(catalogo)) return;

  const indiceGruppo = (ex) => {
    const muscoli = ex.muscoli || [];
    for (const m of muscoli) {
      const idx = MUSCOLI.indexOf(m);
      if (idx !== -1) return idx;
    }
    return MUSCOLI.length;
  };

  const confrontoInterno = (a, b) => {
    if (ordinamentoInterno === 'az') {
      return a.ex.nome.localeCompare(b.ex.nome, 'it', { sensitivity: 'base' });
    } else if (ordinamentoInterno === 'za') {
      return b.ex.nome.localeCompare(a.ex.nome, 'it', { sensitivity: 'base' });
    } else if (ordinamentoInterno === 'inserimento-cima') {
      return b.i - a.i;
    } else {
      return a.i - b.i;
    }
  };

  catalogo = catalogo
    .map((ex, i) => ({ ex, i }))
    .sort((a, b) => {
      const ga = indiceGruppo(a.ex);
      const gb = indiceGruppo(b.ex);
      if (ga !== gb) return ga - gb;
      return confrontoInterno(a, b);
    })
    .map(o => o.ex);
}

// ============================================
// FILTRO COMBINATO (muscolo + testo)
// ============================================
function filtraEsercizi() {
  let lista = catalogo;
  if (filtroMuscolo !== 'Tutti') {
    lista = lista.filter(e => (e.muscoli || []).includes(filtroMuscolo));
  }
  const q = (filtroTesto || '').trim().toLowerCase();
  if (q) {
    lista = lista.filter(e => (e.nome || '').toLowerCase().includes(q));
  }
  return lista;
}

function salvaStatoFocusRicerca() {
  const el = document.getElementById('searchEsercizi');
  _searchWasFocused = !!(el && document.activeElement === el);
  if (_searchWasFocused) {
    try {
      _searchSelectionStart = el.selectionStart;
      _searchSelectionEnd = el.selectionEnd;
    } catch (e) {
      _searchSelectionStart = null;
      _searchSelectionEnd = null;
    }
  } else {
    _searchSelectionStart = null;
    _searchSelectionEnd = null;
  }
}

function ripristinaFocusRicerca(opzioni) {
  const opts = opzioni || {};
  const mobile = isMobile();
  const el = document.getElementById('searchEsercizi');
  if (!el) return;

  // Su mobile: focus solo se prima era focused (l'utente sta digitando)
  // Su desktop: focus sempre (autofocus all'apertura + mantenimento)
  const daFocalizzare = mobile ? _searchWasFocused : true;
  if (!daFocalizzare) return;

  // Evita di rubare il focus se l'utente ha già cliccato altrove
  // (es. ha cliccato su una card). Controlliamo che il focus sia
  // ancora "libero" (body o nessun elemento attivo particolare).
  const attivo = document.activeElement;
  const puoFocalizzare = !attivo ||
    attivo === document.body ||
    attivo === document.documentElement ||
    attivo.id === 'searchEsercizi' ||
    (opts.force === true);

  if (!puoFocalizzare) return;

  el.focus({ preventScroll: true });

  if (_searchSelectionStart !== null && _searchSelectionEnd !== null) {
    try {
      el.setSelectionRange(_searchSelectionStart, _searchSelectionEnd);
    } catch (e) {
      // fallback: cursore in fondo
      const len = el.value.length;
      el.setSelectionRange(len, len);
    }
  } else {
    const len = el.value.length;
    el.setSelectionRange(len, len);
  }
}

function setFiltroTesto(v) {
  salvaStatoFocusRicerca();
  filtroTesto = v || '';

  const inSelettore = document.querySelector('.esercizi-header h2') &&
                      document.querySelector('.esercizi-header h2').textContent.includes('Seleziona esercizio');
  if (inSelettore) {
    const nRighe = window._selettoreNRighe || 1;
    apriSelettoreEsercizio(nRighe, filtroMuscolo || 'Tutti');
  } else {
    renderEsercizi();
  }

  // Ripristina focus e cursore dopo il render
  setTimeout(() => ripristinaFocusRicerca({ force: true }), 0);
}

function azzeraFiltroTesto() {
  salvaStatoFocusRicerca();
  filtroTesto = '';
  const inSelettore = document.querySelector('.esercizi-header h2') &&
                      document.querySelector('.esercizi-header h2').textContent.includes('Seleziona esercizio');
  if (inSelettore) {
    const nRighe = window._selettoreNRighe || 1;
    apriSelettoreEsercizio(nRighe, filtroMuscolo || 'Tutti');
  } else {
    renderEsercizi();
  }
  setTimeout(() => ripristinaFocusRicerca({ force: true }), 0);
}

// ============================================
// ORDINAMENTO INTERNO (ciclo sul titolo)
// ============================================
function getOrdinamentoLabel() {
  if (ordinamentoInterno === 'az') return '↑';
  if (ordinamentoInterno === 'za') return '↓';
  if (ordinamentoInterno === 'inserimento-cima') return '⏱↑';
  return '⏱↓';
}

function ciclaOrdinamentoInterno() {
  if (ordinamentoInterno === 'az') ordinamentoInterno = 'za';
  else if (ordinamentoInterno === 'za') ordinamentoInterno = 'inserimento-fondo';
  else if (ordinamentoInterno === 'inserimento-fondo') ordinamentoInterno = 'inserimento-cima';
  else ordinamentoInterno = 'az';

  try {
    localStorage.setItem('ordinamentoInterno', ordinamentoInterno);
  } catch (e) {}

  ordinaCatalogo();
  saveLocal();

  const inSelettore = document.querySelector('.esercizi-header h2') &&
                      document.querySelector('.esercizi-header h2').textContent.includes('Seleziona esercizio');

  if (inSelettore) {
    const nRighe = window._selettoreNRighe || 1;
    apriSelettoreEsercizio(nRighe, filtroMuscolo || 'Tutti');
  } else if (attiva && document.querySelector('.container')) {
    renderScheda();
  } else {
    renderEsercizi();
  }
}

// ============================================
// MARKER DROPDOWN
// ============================================
function renderMarkerDropdown() {
  const box = document.getElementById('markerDropdown');
  if (!box) return;
  box.innerHTML = MARKERS.map(m => `
    <div onclick="addMarkerFromDropdown('${m.color}', '${m.nome}')"
         style="background:${m.color}; color:${m.textColor}">${m.nome}</div>
  `).join('');
}

function renderMobileMarkerItems() {
  const box = document.getElementById('mobileMarkerItems');
  if (!box) return;
  box.innerHTML = MARKERS.map(m => `
    <div onclick="addMarkerFromDropdown('${m.color}', '${m.nome}'); closeMobileInsert()"
         style="background:${m.color}; color:${m.textColor}">${m.nome}</div>
  `).join('');
}

// ============================================
// ALTEZZA HEADER DINAMICA
// ============================================
function aggiornaAltezzaHeader() {
  const header = document.querySelector('header');
  const main = document.querySelector('main');
  if (!header || !main) return;
  const h = header.offsetHeight || 0;
  main.style.marginTop = (h + 8) + 'px';
}

// ============================================
// INIT
// ============================================
async function init() {
  renderMarkerDropdown();
  renderMobileMarkerItems();

  try {
    let saved = localStorage.getItem('ordinamentoInterno');
    if (saved === 'inserimento') saved = 'inserimento-fondo';
    if (saved === 'az' || saved === 'za' || saved === 'inserimento-fondo' || saved === 'inserimento-cima') {
      ordinamentoInterno = saved;
    }
  } catch (e) {}

  const cloud = await caricaCloud();

  const cloudIsOldFormat = Array.isArray(cloud);
  const cloudHasData = cloud && (
    (cloudIsOldFormat && cloud.length > 0) ||
    (!cloudIsOldFormat && (cloud.schede || cloud.catalogo))
  );

  if (cloudHasData) {
    if (cloudIsOldFormat) {
      schede = cloud;
      catalogo = JSON.parse(JSON.stringify(CATALOGO_DEFAULT));
    } else {
      schede = cloud.schede || [];
      catalogo = cloud.catalogo || JSON.parse(JSON.stringify(CATALOGO_DEFAULT));
    }
    schede.forEach(s => {
      if (s.showJammer === undefined) s.showJammer = false;
      if (s.showDX === undefined) s.showDX = false;
      if (s.showSX === undefined) s.showSX = false;
    });
    saveLocal();
  } else {
    const local = localStorage.getItem("schede");
    if (local) {
      const parsed = JSON.parse(local);
      if (Array.isArray(parsed)) {
        schede = parsed;
      } else {
        schede = parsed.schede || [];
        if (parsed.catalogo && parsed.catalogo.length) catalogo = parsed.catalogo;
      }
      schede.forEach(s => {
        if (s.showJammer === undefined) s.showJammer = false;
        if (s.showDX === undefined) s.showDX = false;
        if (s.showSX === undefined) s.showSX = false;
      });
    }
    if (!catalogo || catalogo.length === 0) {
      catalogo = JSON.parse(JSON.stringify(CATALOGO_DEFAULT));
    }
  }

  normalizzaCatalogo();
  ordinaCatalogo();
  saveLocal();

  aggiornaAltezzaHeader();
  window.addEventListener('resize', aggiornaAltezzaHeader);
  if (window.ResizeObserver) {
    try {
      const ro = new ResizeObserver(aggiornaAltezzaHeader);
      const header = document.querySelector('header');
      if (header) ro.observe(header);
    } catch (e) {}
  }

  const sharedId = getSharedSchedaIdFromUrl();
  if (sharedId !== null) {
    const s = schede.find(x => String(x.id) === String(sharedId));
    if (s) {
      attiva = s.id;
      setMode('read');
      updateModeUI();
      updateMobileModeUI();
      renderScheda();
      aggiornaAltezzaHeader();
      return;
    } else {
      renderHome();
      updateModeUI();
      updateMobileModeUI();
      const app = document.getElementById('app');
      if (app) {
        const msg = document.createElement('div');
        msg.style.cssText = 'color:var(--text-light); text-align:center; padding:40px 20px; font-size:16px;';
        msg.innerHTML = '⚠️ Scheda non trovata.<br><small style="opacity:0.7">Potrebbe essere stata eliminata o il link non è più valido.</small>';
        app.appendChild(msg);
      }
      aggiornaAltezzaHeader();
      return;
    }
  }

  renderHome();
  updateModeUI();
  updateMobileModeUI();
  aggiornaAltezzaHeader();
}

// ============================================
// LINK CONDIVISIBILE
// ============================================
function getSharedSchedaIdFromUrl() {
  const hash = window.location.hash || '';
  const match = hash.match(/scheda=([^&]+)/);
  if (!match) return null;
  return decodeURIComponent(match[1]);
}

function buildSharedLink(schedaId) {
  const base = window.location.origin + window.location.pathname;
  return `${base}#scheda=${encodeURIComponent(schedaId)}`;
}

async function copiaLinkScheda(schedaId) {
  if (schedaId === null || schedaId === undefined) {
    alert('Apri prima una scheda');
    return;
  }
  const s = schede.find(x => x.id === schedaId);
  if (!s) {
    alert('Scheda non trovata');
    return;
  }
  const link = buildSharedLink(schedaId);

  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(link);
      alert('🔗 Link copiato negli appunti!\n\n' + link);
    } else {
      const ta = document.createElement('textarea');
      ta.value = link;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      alert('🔗 Link copiato negli appunti!\n\n' + link);
    }
  } catch (err) {
    prompt('Copia questo link manualmente:', link);
  }
}

// ============================================
// HOME
// ============================================
function renderHome() {
  toolbar(false);
  mobileInsertToolbar(false);

  const app = document.getElementById("app");
  app.innerHTML = `
    <div class="home-screen">
      <button class="home-tile" onclick="vaiAllenamento()">
        <img src="img/allenamento.png" alt="Allenamento"
             onerror="this.style.display='none'; this.parentElement.classList.add('no-img')">
        <span class="home-tile-label">Allenamento</span>
      </button>
      <button class="home-tile" onclick="vaiCreaScheda()">
        <img src="img/crea-scheda.png" alt="Crea scheda"
             onerror="this.style.display='none'; this.parentElement.classList.add('no-img')">
        <span class="home-tile-label">Crea scheda</span>
      </button>
      <button class="home-tile" onclick="vaiEsercizi()">
        <img src="img/esercizi.png" alt="Esercizi"
             onerror="this.style.display='none'; this.parentElement.classList.add('no-img')">
        <span class="home-tile-label">Esercizi</span>
      </button>
    </div>
  `;
}

function vaiAllenamento() {
  setMode('train');
  elencoSchede();
}

function vaiCreaScheda() {
  setMode('edit');
  nuovaScheda();
}

function vaiEsercizi() {
  filtroMuscolo = 'Tutti';
  filtroTesto = '';
  renderEsercizi();
}

function tornaHome() {
  attiva = null;
  filtroTesto = '';
  if (window.location.hash) {
    history.replaceState(null, '', window.location.pathname + window.location.search);
  }
  setMode('edit');
  renderHome();
  updateModeUI();
  updateMobileModeUI();
}

// ============================================
// TOOLBAR
// ============================================
function toolbar(show) {
  const toolbarContainer = document.getElementById("toolbarContainer");
  if (toolbarContainer) {
    if (show) toolbarContainer.classList.remove("hidden");
    else toolbarContainer.classList.add("hidden");
  }
}

function mobileInsertToolbar(show) {
  const container = document.getElementById("mobileInsertContainer");
  if (container) {
    if (show) container.classList.remove("hidden");
    else container.classList.add("hidden");
  }
  updateMobileInsertMenu();
}

// ============================================
// MODALITÀ
// ============================================
function setMode(mode) {
  currentMode = mode;
  updateModeUI();
  updateMobileModeUI();

  const checkDX = document.getElementById('checkDX');
  const checkSX = document.getElementById('checkSX');
  if (checkDX && checkSX) {
    checkDX.disabled = (currentMode === 'train' || currentMode === 'read');
    checkSX.disabled = (currentMode === 'train' || currentMode === 'read');
  }

  if (attiva !== null) {
    renderScheda();
  }
}

function updateModeUI() {
  document.querySelectorAll('.mode-option').forEach(el => el.classList.remove('active'));
  const modeEl = document.getElementById(`mode-${currentMode}`);
  if (modeEl) modeEl.classList.add('active');

  const buttons = document.querySelectorAll('.main-buttons button:not(.mode-option)');

  if (currentMode === 'read') {
    buttons.forEach(btn => {
      const text = btn.textContent;
      if (!(text.includes('Home') || text.includes('Esercizi') || text.includes('Elenco'))) {
        btn.disabled = true;
      } else {
        btn.disabled = false;
      }
    });
    toolbar(false);
  } else if (currentMode === 'edit') {
    buttons.forEach(btn => btn.disabled = false);
    if (attiva) toolbar(true);
  } else if (currentMode === 'train') {
    buttons.forEach(btn => btn.disabled = false);
    if (attiva) toolbar(true);
  }
}

function updateMobileModeUI() {
  ['read', 'edit', 'train'].forEach(m => {
    const el = document.getElementById(`mobile-mode-${m}`);
    if (el) {
      if (m === currentMode) el.classList.add('active-mobile');
      else el.classList.remove('active-mobile');
    }
  });
}

// ============================================
// PAGINA ESERCIZI
// ============================================
function renderEsercizi() {
  toolbar(false);
  mobileInsertToolbar(false);

  const listaFiltrata = filtraEsercizi();

  const chips = ['Tutti', ...MUSCOLI].map(m => `
    <button class="muscolo-chip ${m === filtroMuscolo ? 'active' : ''}"
            onclick="setFiltroMuscolo('${m}')">${m}</button>
  `).join('');

  const cards = listaFiltrata.length === 0
    ? `<p class="esercizi-empty">Nessun esercizio trovato.</p>`
    : listaFiltrata.map(e => renderEsercizioCard(e, false)).join('');

  app.innerHTML = `
    <div class="esercizi-page">
      <div class="esercizi-header">
        <h2 class="titolo-ordinabile" onclick="ciclaOrdinamentoInterno()"
            title="Clicca per cambiare ordinamento interno ai gruppi">
          Esercizi (${listaFiltrata.length}) <span class="ord-icona">${getOrdinamentoLabel()}</span>
        </h2>
        <div class="search-box">
          <input type="search" class="search-input" id="searchEsercizi"
                 placeholder="Cerca per nome…"
                 value="${escapeHtml(filtroTesto)}"
                 oninput="setFiltroTesto(this.value)"
                 autocomplete="off"
                 autocorrect="off"
                 autocapitalize="off"
                 spellcheck="false">
          ${filtroTesto ? `<button type="button" class="search-clear" onclick="azzeraFiltroTesto()" title="Azzera ricerca">✕</button>` : ''}
        </div>
        ${currentMode === 'edit' ? `<button onclick="mostraFormEsercizio()">➕ Nuovo esercizio</button>` : ''}
      </div>
      <div class="filtro-muscoli">${chips}</div>
      <div class="esercizi-grid">${cards}</div>
    </div>
  `;

  aggiornaAltezzaHeader();

  // Autofocus su desktop, nessun autofocus su mobile
  if (!isMobile()) {
    setTimeout(() => {
      const el = document.getElementById('searchEsercizi');
      if (el) {
        el.focus({ preventScroll: true });
        const len = el.value.length;
        try { el.setSelectionRange(len, len); } catch (e) {}
      }
    }, 0);
  }
}

function setFiltroMuscolo(m) {
  filtroMuscolo = m;
  renderEsercizi();
}

function renderBadgesMuscolo(muscoli) {
  if (!Array.isArray(muscoli)) return '';
  return muscoli.map(m => {
    const colore = MUSCOLI_COLORI[m] || '#666';
    const textColor = getTextColorForBg(colore);
    return `<span class="muscolo-badge" style="background:${colore}; color:${textColor}">${escapeHtml(m)}</span>`;
  }).join('');
}

function renderEsercizioCard(e, selezionabile) {
  const onclick = selezionabile
    ? `onclick="mostraSceltaRighe('${e.id}')"`
    : `onclick="renderDettaglioEsercizio('${e.id}')"`;

  const foto = getFotoPrincipale(e);
  const thumb = foto
    ? `<img src="${escapeHtml(foto)}" alt="${escapeHtml(e.nome)}" onerror="this.style.display='none'; this.parentElement.classList.add('no-img'); this.parentElement.innerHTML='<span>${escapeHtml((e.muscoli && e.muscoli[0]) || '')}</span>'">`
    : `<span>${escapeHtml((e.muscoli && e.muscoli[0]) || '')}</span>`;

  const badges = renderBadgesMuscolo(e.muscoli);

  return `
    <div class="esercizio-card ${selezionabile ? 'selezionabile' : ''}" ${onclick}>
      <div class="esercizio-thumb ${foto ? '' : 'no-img'}">${thumb}</div>
      <div class="esercizio-card-body">
        <div class="esercizio-nome">${escapeHtml(e.nome)}</div>
        <div class="muscolo-badges-row">${badges}</div>
      </div>
    </div>
  `;
}

// ============================================
// DETTAGLIO ESERCIZIO
// ============================================
function renderDettaglioEsercizio(id) {
  toolbar(false);
  mobileInsertToolbar(false);

  const ex = catalogo.find(e => e.id === id);
  if (!ex) { renderEsercizi(); return; }

  const start = ex.fotoStart || ex.foto || '';
  const peak = ex.fotoPeak || '';
  const haAnimazione = !!(start && peak && start !== peak);

  let fotoHtml;
  if (haAnimazione) {
    fotoHtml = `
      <div class="dettaglio-foto dettaglio-foto-anim" id="fotoAnim">
        <img class="foto-anim-start" src="${escapeHtml(start)}" alt="${escapeHtml(ex.nome)}">
        <img class="foto-anim-peak" src="${escapeHtml(peak)}" alt="${escapeHtml(ex.nome)}">
      </div>
    `;
  } else if (start) {
    fotoHtml = `<img class="dettaglio-foto" src="${escapeHtml(start)}" alt="${escapeHtml(ex.nome)}"
                     onerror="this.style.display='none'; this.parentElement.classList.add('no-img'); this.parentElement.innerHTML='<span>${escapeHtml((ex.muscoli && ex.muscoli[0]) || '')}</span>'">`;
  } else {
    fotoHtml = `<div class="dettaglio-foto no-img"><span>${escapeHtml((ex.muscoli && ex.muscoli[0]) || '')}</span></div>`;
  }

  const badges = renderBadgesMuscolo(ex.muscoli);

  app.innerHTML = `
    <div class="esercizio-dettaglio">
      <button onclick="renderEsercizi()">← Indietro</button>
      <div class="dettaglio-body">
        ${fotoHtml}
        <div class="dettaglio-info">
          <h2>${escapeHtml(ex.nome)}</h2>
          <div class="muscolo-badges-row">${badges}</div>
          ${ex.note ? `<p class="dettaglio-note">${escapeHtml(ex.note)}</p>` : ''}
          ${currentMode === 'edit' ? `
            <div class="dettaglio-actions">
              <button onclick="mostraFormEsercizio('${ex.id}')">✏️ Modifica</button>
              <button onclick="eliminaEsercizio('${ex.id}')" class="btn-danger">🗑 Elimina</button>
            </div>
          ` : ''}
        </div>
      </div>
    </div>
  `;

  if (haAnimazione) avviaAnimazioneEsercizio();
  aggiornaAltezzaHeader();
}

let _animTimer = null;
function avviaAnimazioneEsercizio() {
  fermaAnimazioneEsercizio();
  let mostraPeak = false;
  _animTimer = setInterval(() => {
    const cont = document.getElementById('fotoAnim');
    if (!cont) { fermaAnimazioneEsercizio(); return; }
    mostraPeak = !mostraPeak;
    cont.classList.toggle('show-peak', mostraPeak);
  }, 800);
}

function fermaAnimazioneEsercizio() {
  if (_animTimer) {
    clearInterval(_animTimer);
    _animTimer = null;
  }
}

// ============================================
// POPUP ANTEPRIMA ESERCIZIO (dalla scheda)
// ============================================
let _popupAnimTimer = null;
let _popupEscHandler = null;

function apriPopupEsercizio(esercizioId) {
  const ex = catalogo.find(e => e.id === esercizioId);
  if (!ex) return;

  chiudiPopupEsercizio();

  const start = ex.fotoStart || ex.foto || '';
  const peak = ex.fotoPeak || '';
  const videoUrl = (ex.videoUrl || '').trim();
  const haAnimazione = !!(start && peak && start !== peak);

  const overlay = document.createElement('div');
  overlay.id = 'popupEsercizioOverlay';
  overlay.className = 'popup-overlay';

  const box = document.createElement('div');
  box.className = 'popup-box';
  box.id = 'popupEsercizioBox';

  const btnClose = document.createElement('button');
  btnClose.className = 'popup-close';
  btnClose.innerHTML = '✕';
  btnClose.setAttribute('aria-label', 'Chiudi');
  btnClose.onclick = (e) => {
    e.stopPropagation();
    chiudiPopupEsercizio();
  };
  box.appendChild(btnClose);

  const media = document.createElement('div');
  media.className = 'popup-media';

  if (haAnimazione) {
    media.classList.add('popup-media-anim');
    media.id = 'popupAnim';
    media.innerHTML = `
      <img class="popup-anim-start" src="${escapeHtml(start)}" alt="${escapeHtml(ex.nome)}">
      <img class="popup-anim-peak" src="${escapeHtml(peak)}" alt="${escapeHtml(ex.nome)}">
    `;
  } else if (start) {
    media.innerHTML = `<img class="popup-foto-singola" src="${escapeHtml(start)}" alt="${escapeHtml(ex.nome)}"
                            onerror="this.style.display='none'; this.parentElement.classList.add('popup-no-img'); this.parentElement.innerHTML='<span>${escapeHtml(ex.nome)}</span>'">`;
  } else {
    media.classList.add('popup-no-img');
    media.innerHTML = `<span>${escapeHtml(ex.nome)}</span>`;
  }

  box.appendChild(media);

  if (videoUrl) {
    const link = document.createElement('a');
    link.className = 'popup-video-link';
    link.href = videoUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.innerHTML = '▶ Guarda video';
    link.onclick = (e) => e.stopPropagation();
    box.appendChild(link);
  }

  overlay.appendChild(box);
  document.body.appendChild(overlay);

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) chiudiPopupEsercizio();
  });

  _popupEscHandler = (e) => {
    if (e.key === 'Escape') chiudiPopupEsercizio();
  };
  document.addEventListener('keydown', _popupEscHandler);

  if (haAnimazione) {
    let mostraPeak = false;
    _popupAnimTimer = setInterval(() => {
      const cont = document.getElementById('popupAnim');
      if (!cont) { chiudiPopupEsercizio(); return; }
      mostraPeak = !mostraPeak;
      cont.classList.toggle('show-peak', mostraPeak);
    }, 800);
  }
}

function chiudiPopupEsercizio() {
  if (_popupAnimTimer) {
    clearInterval(_popupAnimTimer);
    _popupAnimTimer = null;
  }
  if (_popupEscHandler) {
    document.removeEventListener('keydown', _popupEscHandler);
    _popupEscHandler = null;
  }
  const overlay = document.getElementById('popupEsercizioOverlay');
  if (overlay) overlay.remove();
}

// ============================================
// POPUP NOTA (solo mobile, modalità Allenamento/Lettura)
// ============================================
let _notaEscHandler = null;

function apriPopupNota(event, i, r) {
  if (event) event.stopPropagation();

  const s = getS();
  if (!s || !s.blocchi[i]) return;

  const noteArr = s.blocchi[i].note || [];
  const testo = (noteArr[r] || '').trim();

  chiudiPopupNota();

  const overlay = document.createElement('div');
  overlay.id = 'popupNotaOverlay';
  overlay.className = 'popup-overlay';

  const box = document.createElement('div');
  box.className = 'popup-nota-box';

  const btnClose = document.createElement('button');
  btnClose.className = 'popup-close';
  btnClose.innerHTML = '✕';
  btnClose.setAttribute('aria-label', 'Chiudi');
  btnClose.onclick = (e) => {
    e.stopPropagation();
    chiudiPopupNota();
  };
  box.appendChild(btnClose);

  const titolo = document.createElement('div');
  titolo.className = 'popup-nota-titolo';
  titolo.textContent = 'Nota';
  box.appendChild(titolo);

  const ta = document.createElement('textarea');
  ta.className = 'popup-nota-testo';
  ta.readOnly = true;
  ta.value = testo || '(nessuna nota)';
  ta.rows = 6;
  box.appendChild(ta);

  overlay.appendChild(box);
  document.body.appendChild(overlay);

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) chiudiPopupNota();
  });

  _notaEscHandler = (e) => {
    if (e.key === 'Escape') chiudiPopupNota();
  };
  document.addEventListener('keydown', _notaEscHandler);
}

function chiudiPopupNota() {
  if (_notaEscHandler) {
    document.removeEventListener('keydown', _notaEscHandler);
    _notaEscHandler = null;
  }
  const overlay = document.getElementById('popupNotaOverlay');
  if (overlay) overlay.remove();
}

// ============================================
// FORM CREA/MODIFICA ESERCIZIO
// ============================================
function mostraFormEsercizio(id) {
  if (currentMode !== 'edit') return;
  fermaAnimazioneEsercizio();

  const ex = id ? catalogo.find(e => e.id === id) : null;
  esercizioInModifica = ex ? ex.id : null;

  const muscoliSelezionati = ex && Array.isArray(ex.muscoli) ? ex.muscoli : [];

  const checkboxMuscoli = MUSCOLI.map(m => `
    <label class="muscolo-check-label">
      <input type="checkbox" class="ex-muscolo-check" value="${m}"
             ${muscoliSelezionati.includes(m) ? 'checked' : ''}>
      <span>${m}</span>
    </label>
  `).join('');

  const backAction = ex ? `renderDettaglioEsercizio('${ex.id}')` : `renderEsercizi()`;

  const fotoStart = ex ? (ex.fotoStart || ex.foto || '') : '';
  const fotoPeak  = ex ? (ex.fotoPeak || '') : '';
  const nomeValue = ex ? (ex.nome || '') : '';
  const videoValue = ex ? (ex.videoUrl || '') : '';

  const CAMPO_NOME = 'gym_ex_title_' + Math.random().toString(36).slice(2, 8);

  app.innerHTML = `
    <div class="esercizio-form-page">
      <button onclick="${backAction}">← Annulla</button>
      <h2 class="form-title">${ex ? 'Modifica esercizio' : 'Nuovo esercizio'}</h2>
      <form onsubmit="salvaEsercizio(event)" class="form-esercizio" autocomplete="off" novalidate>
        <div class="form-field">
          <label for="ex-nome">Nome *</label>
          <input type="text" id="ex-nome" name="${CAMPO_NOME}"
                 value="${escapeHtml(nomeValue)}"
                 autocomplete="new-password"
                 autocorrect="off"
                 autocapitalize="off"
                 spellcheck="false"
                 data-lpignore="true"
                 data-form-type="other"
                 readonly>
        </div>

        <fieldset class="muscoli-section">
          <legend>Gruppi muscolari * (seleziona uno o più)</legend>
          <div class="muscoli-check-grid">
            ${checkboxMuscoli}
          </div>
        </fieldset>

        <fieldset class="foto-section">
          <legend>Foto posizione START</legend>
          <label>Carica file (ridimensionato)
            <input type="file" accept="image/*" id="ex-foto-start-file" onchange="anteprimaFoto(event, 'start')">
          </label>
          <label>Oppure percorso/URL
            <input type="text" id="ex-foto-start-url" value="${escapeHtml(fotoStart)}" placeholder="img/esercizi/nome-start.webp" autocomplete="off">
          </label>
          <div id="ex-foto-start-preview" class="foto-preview">${fotoStart ? `<img src="${escapeHtml(fotoStart)}">` : ''}</div>
        </fieldset>

        <fieldset class="foto-section">
          <legend>Foto posizione PEAK (opzionale, per animazione)</legend>
          <label>Carica file (ridimensionato)
            <input type="file" accept="image/*" id="ex-foto-peak-file" onchange="anteprimaFoto(event, 'peak')">
          </label>
          <label>Oppure percorso/URL
            <input type="text" id="ex-foto-peak-url" value="${escapeHtml(fotoPeak)}" placeholder="img/esercizi/nome-peak.webp" autocomplete="off">
          </label>
          <div id="ex-foto-peak-preview" class="foto-preview">${fotoPeak ? `<img src="${escapeHtml(fotoPeak)}">` : ''}</div>
        </fieldset>

        <div class="form-field">
          <label for="ex-video-url">Link video/reel (opzionale)</label>
          <input type="url" id="ex-video-url" value="${escapeHtml(videoValue)}"
                 placeholder="https://youtube.com/... oppure https://instagram.com/reel/..."
                 autocomplete="off">
        </div>

        <div class="form-field">
          <label for="ex-note">Note (opzionale)</label>
          <textarea id="ex-note" rows="3" autocomplete="off">${ex ? escapeHtml(ex.note || '') : ''}</textarea>
        </div>

        <button type="submit" class="btn-primary">💾 Salva</button>
      </form>
    </div>
  `;

  const nomeEl = document.getElementById('ex-nome');
  if (nomeEl) {
    const sblocca = () => {
      nomeEl.removeAttribute('readonly');
      nomeEl.focus();
    };
    nomeEl.addEventListener('mousedown', sblocca, { once: true });
    nomeEl.addEventListener('touchstart', sblocca, { once: true, passive: true });
    nomeEl.addEventListener('focus', sblocca, { once: true });
    setTimeout(() => {
      if (nomeEl.hasAttribute('readonly')) {
        nomeEl.removeAttribute('readonly');
      }
    }, 300);
    setTimeout(() => {
      if (document.activeElement !== nomeEl) {
        nomeEl.value = nomeValue;
      }
    }, 150);
  }

  aggiornaAltezzaHeader();
}

function anteprimaFoto(event, tipo) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      const MAX = 600;
      let w = img.width, h = img.height;
      if (w > MAX) { h = h * MAX / w; w = MAX; }
      if (h > MAX) { w = w * MAX / h; h = MAX; }
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);
      const base64 = canvas.toDataURL('image/jpeg', 0.75);
      const preview = document.getElementById(`ex-foto-${tipo}-preview`);
      preview.innerHTML = `<img src="${base64}">`;
      preview.dataset.base64 = base64;
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function salvaEsercizio(event) {
  event.preventDefault();
  if (currentMode !== 'edit') return;

  const nome = document.getElementById('ex-nome').value.trim();
  const note = document.getElementById('ex-note').value.trim();
  const videoUrl = document.getElementById('ex-video-url').value.trim();

  const checks = document.querySelectorAll('.ex-muscolo-check:checked');
  const muscoli = Array.from(checks).map(c => c.value);

  const startUrl = document.getElementById('ex-foto-start-url').value.trim();
  const peakUrl  = document.getElementById('ex-foto-peak-url').value.trim();
  const startPreview = document.getElementById('ex-foto-start-preview');
  const peakPreview  = document.getElementById('ex-foto-peak-preview');
  const startBase64 = startPreview.dataset.base64 || '';
  const peakBase64  = peakPreview.dataset.base64 || '';

  if (!nome || muscoli.length === 0) {
    alert('Nome e almeno un gruppo muscolare sono obbligatori');
    return;
  }

  const fotoStart = startBase64 || startUrl;
  const fotoPeak  = peakBase64  || peakUrl;

  if (esercizioInModifica) {
    const ex = catalogo.find(e => e.id === esercizioInModifica);
    if (!ex) return;
    ex.nome = nome;
    ex.muscoli = muscoli;
    ex.note = note;
    ex.fotoStart = fotoStart;
    ex.fotoPeak = fotoPeak;
    ex.foto = fotoStart;
    ex.videoUrl = videoUrl;
    ordinaCatalogo();
    saveLocal();
    alert('✅ Esercizio aggiornato');
    renderDettaglioEsercizio(ex.id);
  } else {
    const baseId = nome.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'esercizio';
    let id = baseId;
    let counter = 1;
    while (catalogo.find(e => e.id === id)) id = `${baseId}-${counter++}`;

    catalogo.push({
      id, nome, muscoli, note,
      foto: fotoStart,
      fotoStart: fotoStart,
      fotoPeak: fotoPeak,
      videoUrl: videoUrl
    });
    ordinaCatalogo();
    saveLocal();
    alert('✅ Esercizio creato');
    renderEsercizi();
  }
}

function eliminaEsercizio(id) {
  if (currentMode !== 'edit') return;
  if (!confirm('Eliminare questo esercizio?\nLe schede che lo usano mostreranno "[esercizio rimosso]".')) return;

  catalogo = catalogo.filter(e => e.id !== id);
  ordinaCatalogo();
  saveLocal();
  renderEsercizi();
}

// ============================================
// SELETTORE ESERCIZIO
// ============================================
function getMarkerMuscoloPrimaDi(posizione) {
  const s = getS();
  if (!s) return null;
  for (let i = posizione - 1; i >= 0; i--) {
    const b = s.blocchi[i];
    if (b && b.type === 'marker') return b.muscolo || null;
  }
  return null;
}

function apriSelettoreEsercizio(nRighe, muscoloFiltro) {
  if (currentMode !== 'edit') return;
  toolbar(false);

  window._selettoreNRighe = nRighe || 1;

  const filtro = muscoloFiltro || 'Tutti';
  // IMPORTANTE: aggiorna filtroMuscolo globale così setFiltroTesto lo riusa
  filtroMuscolo = filtro;

  const listaFiltrata = filtraEsercizi();

  const chips = ['Tutti', ...MUSCOLI].map(m => `
    <button class="muscolo-chip ${m === filtro ? 'active' : ''}"
            onclick="setFiltroMuscoloSelettore('${m}', ${nRighe || 1})">${m}</button>
  `).join('');

  const cards = listaFiltrata.map(e =>
    renderEsercizioCardSelezionabile(e, nRighe || 1)
  ).join('');

  app.innerHTML = `
    <div class="esercizi-page">
      <div class="esercizi-header">
        <button onclick="renderScheda()">← Annulla</button>
        <h2 class="titolo-ordinabile" onclick="ciclaOrdinamentoInterno()"
            title="Clicca per cambiare ordinamento interno ai gruppi">
          Seleziona esercizio <span class="ord-icona">${getOrdinamentoLabel()}</span>
        </h2>
        <div class="search-box">
          <input type="search" class="search-input" id="searchEsercizi"
                 placeholder="Cerca per nome…"
                 value="${escapeHtml(filtroTesto)}"
                 oninput="setFiltroTesto(this.value)"
                 autocomplete="off"
                 autocorrect="off"
                 autocapitalize="off"
                 spellcheck="false">
          ${filtroTesto ? `<button type="button" class="search-clear" onclick="azzeraFiltroTesto()" title="Azzera ricerca">✕</button>` : ''}
        </div>
        ${filtro !== 'Tutti' ? `<p style="color:var(--text-light); font-size:12px; margin:4px 0;">Filtro automatico: <strong>${escapeHtml(filtro)}</strong></p>` : ''}
      </div>
      <div class="filtro-muscoli">${chips}</div>
      <div class="esercizi-grid">
        <div class="esercizio-card selezionabile" onclick="aggiungiEsercizioLibero(${nRighe || 1})">
          <div class="esercizio-thumb no-img"><span>✏️</span></div>
          <div class="esercizio-card-body">
            <div class="esercizio-nome">Esercizio personalizzato</div>
            <span class="muscolo-badge" style="background:#555; color:#fff">Scrivi a mano</span>
          </div>
        </div>
        ${cards || ''}
      </div>
    </div>
  `;

  aggiornaAltezzaHeader();

  // Autofocus su desktop, nessun autofocus su mobile
  if (!isMobile()) {
    setTimeout(() => {
      const el = document.getElementById('searchEsercizi');
      if (el) {
        el.focus({ preventScroll: true });
        const len = el.value.length;
        try { el.setSelectionRange(len, len); } catch (e) {}
      }
    }, 0);
  }
}

function renderEsercizioCardSelezionabile(e, nRighe) {
  const foto = getFotoPrincipale(e);
  const thumb = foto
    ? `<img src="${escapeHtml(foto)}" alt="${escapeHtml(e.nome)}" onerror="this.style.display='none'; this.parentElement.classList.add('no-img'); this.parentElement.innerHTML='<span>${escapeHtml((e.muscoli && e.muscoli[0]) || '')}</span>'">`
    : `<span>${escapeHtml((e.muscoli && e.muscoli[0]) || '')}</span>`;

  const badges = renderBadgesMuscolo(e.muscoli);

  return `
    <div class="esercizio-card selezionabile"
         onclick="aggiungiEsercizioDaCatalogo('${e.id}', ${nRighe || 1})">
      <div class="esercizio-thumb ${foto ? '' : 'no-img'}">${thumb}</div>
      <div class="esercizio-card-body">
        <div class="esercizio-nome">${escapeHtml(e.nome)}</div>
        <div class="muscolo-badges-row">${badges}</div>
      </div>
    </div>
  `;
}

function setFiltroMuscoloSelettore(m, nRighe) {
  filtroMuscolo = m;
  apriSelettoreEsercizio(nRighe, m);
}

function mostraSceltaRighe(esercizioId) {
  const n = prompt('Quante righe (serie)? (default 1, max 10)', '1');
  if (n === null) return;
  const num = Math.max(1, Math.min(10, parseInt(n) || 1));
  aggiungiEsercizioDaCatalogo(esercizioId, num);
}

function aggiungiEsercizioDaCatalogo(esercizioId, n) {
  if (currentMode !== 'edit') return;
  const s = getS();
  if (!s) return;
  const ex = catalogo.find(e => e.id === esercizioId);
  if (!ex) return;

  const nuovo = {
    type: "exercise",
    esercizioId: esercizioId,
    nome: ex.nome,
    rows: n || 1,
    serie: Array(n || 1).fill(""),
    kg: Array(n || 1).fill(""),
    rep: "",
    rec: "",
    prog: Array(n || 1).fill(""),
    note: Array(n || 1).fill("")
  };

  s.blocchi.push(nuovo);
  saveLocal();
  renderScheda();
}

function aggiungiEsercizioLibero(nRighe) {
  const num = (nRighe && nRighe > 0) ? Math.min(10, nRighe) : 1;
  const s = getS();
  if (!s) return;

  const nuovo = {
    type: "exercise",
    rows: num,
    nome: "",
    serie: Array(num).fill(""),
    kg: Array(num).fill(""),
    rep: "",
    rec: "",
    prog: Array(num).fill(""),
    note: Array(num).fill("")
  };

  s.blocchi.push(nuovo);
  saveLocal();
  renderScheda();
}

// ============================================
// HELPER BLOCCO ESERCIZIO
// ============================================
function getNomeBloccoEsercizio(b) {
  if (b.esercizioId) {
    const ex = catalogo.find(e => e.id === b.esercizioId);
    return ex ? ex.nome : (b.nome || '[esercizio rimosso]');
  }
  return b.nome || '';
}

function getFotoBloccoEsercizio(b) {
  if (!b.esercizioId) return '';
  const ex = catalogo.find(e => e.id === b.esercizioId);
  return ex ? getFotoPrincipale(ex) : '';
}

// ============================================
// TOGGLE DROPDOWN ESERCIZI (desktop toolbar)
// ============================================
function toggleExerciseDropdown() {
  if (currentMode !== 'edit') return;
  const dropdown = document.getElementById('exerciseDropdown');
  dropdown.classList.toggle('hidden');

  if (!dropdown.classList.contains('hidden')) {
    setTimeout(() => {
      document.addEventListener('click', function closeDropdown(e) {
        if (!e.target.closest('.dropdown')) {
          dropdown.classList.add('hidden');
          document.removeEventListener('click', closeDropdown);
        }
      });
    }, 100);
  }
}

// ============================================
// NUOVA SCHEDA
// ============================================
function nuovaScheda() {
  if (currentMode !== 'edit') return;

  const s = {
    id: Date.now(),
    nome: "NUOVA SCHEDA",
    blocchi: [],
    showJammer: false,
    showDX: false,
    showSX: false
  };
  schede.push(s);
  attiva = s.id;
  saveLocal();
  renderScheda();
}

function getS() {
  return schede.find(s => s.id === attiva);
}

// ============================================
// RENDER SCHEDA
// ============================================
function renderScheda() {
  toolbar(true);
  mobileInsertToolbar(true);
  const s = getS();

  if (!s) { renderHome(); return; }

  if (s.showJammer === undefined) s.showJammer = false;
  if (s.showDX === undefined) s.showDX = false;
  if (s.showSX === undefined) s.showSX = false;

  const isEditMode = currentMode === 'edit';
  const isTrainMode = currentMode === 'train';

  let labelsHtml = '<div class="labels-container">';
  if (s.showJammer) labelsHtml += `<span class="jammer-label">✅ Jammer Attivo</span>`;
  else labelsHtml += `<span class="jammer-label">❌ Jammer Non Attivo</span>`;
  if (s.showDX) labelsHtml += '<span class="side-label">✔️ DX</span>';
  if (s.showSX) labelsHtml += '<span class="side-label">✔️ SX</span>';
  labelsHtml += '</div>';

  let html = `
  <div class="container">
    <h2 contenteditable="${isEditMode}" oninput="rename(this.innerText)">${escapeHtml(s.nome || 'SCHEDA')}</h2>
    ${labelsHtml}
    <table>
      <thead>
        <tr>
          <th class="col-esercizio">ESERCIZIO</th>
          <th class="col-serie">SERIE</th>
          <th class="col-rep">REP</th>
          <th class="col-kg">KG</th>
          <th class="col-rec">REC</th>
          <th class="col-prog">PROG</th>
          <th class="col-note">NOTE</th>
          <th class="col-azioni"></th>
        </tr>
      </thead>
      <tbody>
  `;

  s.blocchi.forEach((b, i) => {
    html += renderBlocco(b, i, isEditMode, isTrainMode);
  });

  html += `</tbody></table></div>`;
  app.innerHTML = html;

  updateJammerButton();
  updateCheckboxState();
  updateMobileInsertMenu();
  aggiornaAltezzaHeader();
}

// ============================================
// RENDER BLOCCO
// ============================================
function renderBlocco(b, i, isEditMode, isTrainMode) {
  const canEdit = isEditMode || isTrainMode;
  const showActions = isEditMode;

  if (b.type === "marker") {
    return `<tr>
      <td colspan="7" class="marker" style="background:${b.color || 'var(--marker-bicipiti)'}; height:var(--marker-height); padding:0; border:none; line-height:0; font-size:0;"></td>
      ${showActions ? `<td class="actions" style="padding:0; border:none; height:var(--marker-height); line-height:0;">
        <span onclick="moveUp(${i})" style="font-size:10px;">↑</span>
        <span onclick="moveDown(${i})" style="font-size:10px;">↓</span>
        <span onclick="del(${i})" style="font-size:10px;">✕</span>
       </td>` : `<td style="padding:0; border:none; height:var(--marker-height);"></td>`}
    </tr>`;
  }

  if (b.type === "spacer") {
    return `<tr>
      <td colspan="7" class="spacer" style="height:15px; padding:0; background:var(--bg-dark); border:none;"></td>
      ${showActions ? `<td class="actions" style="padding:0; border:none; height:15px;">
        <span onclick="moveUp(${i})" style="font-size:10px;">↑</span>
        <span onclick="moveDown(${i})" style="font-size:10px;">↓</span>
        <span onclick="del(${i})" style="font-size:10px;">✕</span>
       </td>` : `<td style="padding:0; border:none; height:15px;"></td>`}
    </tr>`;
  }

  if (b.type === "exercise") {
    let rows = "";

    const nome = getNomeBloccoEsercizio(b);
    const rep = b.rep || '';
    const rec = b.rec || '';
    const serie = b.serie || [];
    const kg = b.kg || [];
    const prog = b.prog || [];
    const note = b.note || [];
    const numRows = b.rows || 1;
    const isCatalogExercise = !!b.esercizioId;
    const fotoThumb = getFotoBloccoEsercizio(b);

    const mobile = isMobile();
    const notaCliccabile = mobile && currentMode !== 'edit';

    for (let r = 0; r < numRows; r++) {
      rows += `<tr>`;

      if (r === 0) {
        const nomeDisabilitato = !isEditMode || isCatalogExercise;
        const nomeOninput = isCatalogExercise ? '' : `oninput="updateField(${i}, 'nome', this.value)"`;

        let thumbHtml = '';
        if (fotoThumb) {
          if (b.esercizioId) {
            thumbHtml = `<img class="ex-thumb-scheda ex-thumb-cliccabile" src="${escapeHtml(fotoThumb)}" alt=""
                  title="Ingrandisci"
                  onclick="event.stopPropagation(); apriPopupEsercizio('${escapeHtml(b.esercizioId)}')"
                  onerror="this.style.display='none'">`;
          } else {
            thumbHtml = `<img class="ex-thumb-scheda" src="${escapeHtml(fotoThumb)}" alt=""
                  onerror="this.style.display='none'">`;
          }
        }

        rows += `<td rowspan="${numRows}" class="col-esercizio">
          <div class="ex-cell-wrapper">
            ${thumbHtml}
            <input value="${escapeHtml(nome)}" data-field="nome" data-index="${i}"
            ${nomeDisabilitato ? 'disabled' : ''} ${nomeOninput}>
          </div>
         </td>`;
      }

      rows += `
        <td class="col-serie">
          <input value="${escapeHtml(serie[r] || '')}" data-field="serie" data-index="${i}" data-row="${r}"
          ${!canEdit ? 'disabled' : ''}
          onkeydown="serieKey(event, ${i}, ${r})"
          oninput="updateArrayField(${i}, 'serie', ${r}, this.value)">
         </td>
      `;

      if (r === 0) {
        rows += `<td rowspan="${numRows}" class="col-rep">
          <input value="${escapeHtml(rep)}" data-field="rep" data-index="${i}"
          ${!isEditMode ? 'disabled' : ''}
          oninput="updateField(${i}, 'rep', this.value)">
         </td>`;
      }

      rows += `
        <td class="col-kg">
          <input value="${escapeHtml(kg[r] || '')}" data-field="kg" data-index="${i}" data-row="${r}"
          ${!canEdit ? 'disabled' : ''}
          oninput="updateArrayField(${i}, 'kg', ${r}, this.value)">
         </td>
      `;

      if (r === 0) {
        const recDisabled = !isEditMode;
        rows += `<td rowspan="${numRows}" class="col-rec">
          <div class="rec-input ${recDisabled ? 'rec-disabled' : ''}"
               data-field="rec" data-index="${i}"
               ${recDisabled ? '' : `onclick="apriMenuRec(event, ${i})"`}>${escapeHtml(rec)}</div>
         </td>`;
      }

      rows += `
        <td class="col-prog">
          <input value="${escapeHtml(prog[r] || '')}" data-field="prog" data-index="${i}" data-row="${r}"
          ${currentMode === 'read' ? 'disabled' : ''}
          oninput="updateArrayField(${i}, 'prog', ${r}, this.value)">
         </td>
      `;

      const notaVal = note[r] || '';
      const notaTitle = notaVal ? ` title="${escapeHtml(notaVal)}"` : '';

      if (notaCliccabile) {
        rows += `
          <td class="col-note">
            <input value="${escapeHtml(notaVal)}" data-field="note" data-index="${i}" data-row="${r}"
            readonly
            class="nota-cliccabile"
            ${notaTitle}
            onclick="apriPopupNota(event, ${i}, ${r})">
           </td>
        `;
      } else {
        rows += `
          <td class="col-note">
            <input value="${escapeHtml(notaVal)}" data-field="note" data-index="${i}" data-row="${r}"
            ${currentMode === 'read' ? 'disabled' : ''}
            ${notaTitle}
            oninput="updateArrayField(${i}, 'note', ${r}, this.value)">
           </td>
        `;
      }

      if (r === 0) {
        rows += `<td rowspan="${numRows}" class="actions">`;
        if (showActions) {
          rows += `
            <span onclick="moveUp(${i})">↑</span>
            <span onclick="moveDown(${i})">↓</span>
            <span onclick="del(${i})">✕</span>
          `;
        }
        rows += `</td>`;
      }

      rows += `</tr>`;
    }

    return rows;
  }
}

// ============================================
// MENU REC
// ============================================
const REC_OPTIONS = ['30"', '60"', '90"', '120"', '150"'];

function apriMenuRec(event, i) {
  if (currentMode !== 'edit') return;
  event.stopPropagation();
  chiudiMenuRec();

  const el = event.currentTarget;
  const menu = document.createElement('div');
  menu.className = 'rec-menu';
  menu.id = 'recMenuActive';

  REC_OPTIONS.forEach(opt => {
    const div = document.createElement('div');
    div.textContent = opt;
    div.onclick = (e) => {
      e.stopPropagation();
      updateField(i, 'rec', opt);
      chiudiMenuRec();
      el.textContent = opt;
    };
    menu.appendChild(div);
  });

  const altro = document.createElement('div');
  altro.textContent = 'Altro…';
  altro.style.borderTop = '1px solid var(--border-color)';
  altro.onclick = (e) => {
    e.stopPropagation();
    chiudiMenuRec();
    const val = prompt('Secondi di recupero (es. 75"):', el.textContent || '');
    if (val !== null) {
      const trimmed = val.trim();
      updateField(i, 'rec', trimmed);
      el.textContent = trimmed;
    }
  };
  menu.appendChild(altro);

  document.body.appendChild(menu);

  const rect = el.getBoundingClientRect();
  menu.style.position = 'fixed';
  menu.style.left = '0px';
  menu.style.top = '0px';

  const menuW = menu.offsetWidth;
  const menuH = menu.offsetHeight;
  const gap = 4;
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  let top = rect.bottom + gap;
  if (top + menuH > vh - 8) {
    top = rect.top - menuH - gap;
  }
  if (top < 8) top = 8;
  if (top + menuH > vh - 8) top = vh - menuH - 8;

  let left = rect.left;
  if (left + menuW > vw - 8) {
    left = vw - menuW - 8;
  }
  if (left < 8) left = 8;

  menu.style.top = top + 'px';
  menu.style.left = left + 'px';

  setTimeout(() => {
    document.addEventListener('click', function closeRec(e) {
      if (!e.target.closest('.rec-menu') && e.target !== el) {
        chiudiMenuRec();
        document.removeEventListener('click', closeRec);
      }
    });
  }, 50);
}

function chiudiMenuRec() {
  const m = document.getElementById('recMenuActive');
  if (m) m.remove();
}

// ============================================
// CRUD CAMPI
// ============================================
function updateField(i, field, value) {
  if (currentMode === 'read') return;
  const s = getS();
  if (!s || !s.blocchi[i]) return;
  s.blocchi[i][field] = value;
  saveLocal();
}

function updateArrayField(i, field, row, value) {
  if (currentMode === 'read') return;
  const s = getS();
  if (!s || !s.blocchi[i]) return;
  if (!s.blocchi[i][field]) s.blocchi[i][field] = [];
  s.blocchi[i][field][row] = value;
  saveLocal();
}

function serieKey(e, i, r) {
  if (e.key === "Enter" && currentMode === 'edit') {
    e.preventDefault();
    const s = getS();
    if (!s) return;
    const blocco = s.blocchi[i];
    if (!blocco) return;
    if (!blocco.serie) blocco.serie = [];
    if (!blocco.kg) blocco.kg = [];
    if (!blocco.prog) blocco.prog = [];
    if (!blocco.note) blocco.note = [];
    blocco.serie.push("");
    blocco.kg.push("");
    blocco.prog.push("");
    blocco.note.push("");
    blocco.rows = blocco.serie.length;
    saveLocal();
    renderScheda();
  }
}

// ============================================
// AGGIUNTA ESERCIZIO
// ============================================
function addExercise(n) {
  if (currentMode !== 'edit') return;
  const s = getS();
  if (!s) return;

  const dropdown = document.getElementById('exerciseDropdown');
  if (dropdown) dropdown.classList.add('hidden');

  const muscoloMarker = getMarkerMuscoloPrimaDi(s.blocchi.length);
  filtroTesto = '';
  apriSelettoreEsercizio(n, muscoloMarker || 'Tutti');
}

function toggleMarkerDropdown() {
  if (currentMode !== 'edit') return;
  const dropdown = document.getElementById('markerDropdown');
  dropdown.classList.toggle('hidden');

  if (!dropdown.classList.contains('hidden')) {
    setTimeout(() => {
      document.addEventListener('click', function closeDropdown(e) {
        if (!e.target.closest('.dropdown')) {
          dropdown.classList.add('hidden');
          document.removeEventListener('click', closeDropdown);
        }
      });
    }, 100);
  }
}

function addMarkerFromDropdown(color, muscolo) {
  if (currentMode !== 'edit') return;
  const s = getS();
  if (!s) return;
  s.blocchi.push({ type: "marker", color: color, muscolo: muscolo });
  const markerDropdown = document.getElementById('markerDropdown');
  if (markerDropdown) markerDropdown.classList.add('hidden');
  saveLocal();
  renderScheda();
}

function addSpacer() {
  if (currentMode !== 'edit') return;
  const s = getS();
  if (!s) return;
  s.blocchi.push({ type: "spacer" });
  saveLocal();
  renderScheda();
}

// ============================================
// JAMMER / DX / SX
// ============================================
function toggleJammer() {
  if (currentMode !== 'edit') return;
  const s = getS();
  if (!s) return;
  s.showJammer = !s.showJammer;
  updateJammerButton();
  saveLocal();
  if (attiva) renderScheda();
}

function updateJammerButton() {
  const s = getS();
  const btn = document.getElementById('jammerToggle');
  if (btn && s) {
    btn.textContent = s.showJammer ? 'Si Jammer' : 'No Jammer';
    btn.className = `toggle-btn ${s.showJammer ? 'on' : 'off'}`;
  }
}

function updateSideLabels() {
  if (currentMode !== 'edit') return;
  const s = getS();
  if (!s) return;
  const checkDX = document.getElementById('checkDX');
  const checkSX = document.getElementById('checkSX');
  if (checkDX.checked) {
    checkSX.checked = false;
    s.showDX = true;
    s.showSX = false;
  } else if (checkSX.checked) {
    checkDX.checked = false;
    s.showDX = false;
    s.showSX = true;
  } else {
    s.showDX = false;
    s.showSX = false;
  }
  saveLocal();
  if (attiva) renderScheda();
}

function updateCheckboxState() {
  const s = getS();
  const checkDX = document.getElementById('checkDX');
  const checkSX = document.getElementById('checkSX');
  if (checkDX && checkSX && s) {
    checkDX.checked = s.showDX || false;
    checkSX.checked = s.showSX || false;
    checkDX.disabled = (currentMode === 'train' || currentMode === 'read');
    checkSX.disabled = (currentMode === 'train' || currentMode === 'read');
  }
}

// ============================================
// AZIONI BLOCCO
// ============================================
function moveUp(i) {
  if (currentMode !== 'edit') return;
  const s = getS();
  if (!s || i === 0) return;
  [s.blocchi[i], s.blocchi[i-1]] = [s.blocchi[i-1], s.blocchi[i]];
  saveLocal();
  renderScheda();
}

function moveDown(i) {
  if (currentMode !== 'edit') return;
  const s = getS();
  if (!s || i === s.blocchi.length - 1) return;
  [s.blocchi[i], s.blocchi[i+1]] = [s.blocchi[i+1], s.blocchi[i]];
  saveLocal();
  renderScheda();
}

function del(i) {
  if (currentMode !== 'edit') return;
  const s = getS();
  if (!s) return;
  s.blocchi.splice(i, 1);
  saveLocal();
  renderScheda();
}

function rename(v) {
  if (currentMode !== 'edit') return;
  const s = getS();
  if (s) { s.nome = v; saveLocal(); }
}

// ============================================
// ELENCO SCHEDE
// ============================================
function elencoSchede() {
  toolbar(false);
  mobileInsertToolbar(false);

  app.innerHTML = `
    <div style="padding:20px;">
      <h2 style="color:var(--text-light)">Le tue schede</h2>
      ${schede.map(s => `
        <div class="card">
          <div class="card-title">${escapeHtml(s.nome || 'SCHEDA')}</div>
          <button onclick="apri(${s.id})">Apri</button>
          ${currentMode === 'edit' ? `
            <button onclick="copia(${s.id})">Copia</button>
            <button onclick="eliminaScheda(${s.id})">Elimina</button>
          ` : ''}
          <button onclick="copiaLinkScheda(${s.id})">🔗 Copia link</button>
        </div>
      `).join("")}
    </div>
  `;
  aggiornaAltezzaHeader();
}

function apri(id) {
  attiva = id;
  renderScheda();
}

function copia(id) {
  if (currentMode !== 'edit') return;
  const s = schede.find(x => x.id === id);
  if (!s) return;
  const nuova = JSON.parse(JSON.stringify(s));
  nuova.id = Date.now();
  nuova.nome = (s.nome || 'SCHEDA') + " (copia)";
  schede.push(nuova);
  saveLocal();
  elencoSchede();
}

function eliminaScheda(id) {
  if (currentMode !== 'edit') return;
  if (!confirm('Eliminare questa scheda?')) return;
  schede = schede.filter(s => s.id !== id);
  if (attiva === id) attiva = null;
  saveLocal();
  elencoSchede();
}

// ============================================
// SALVATAGGIO
// ============================================
function saveLocal() {
  localStorage.setItem("schede", JSON.stringify({ schede, catalogo }));
}

async function salvaCloud() {
  if (currentMode === 'read') return;
  try {
    const response = await fetch(`https://api.jsonbin.io/v3/b/${BIN_ID}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'X-Master-Key': API_KEY
      },
      body: JSON.stringify({ schede, catalogo })
    });
    if (response.ok) alert('✅ Salvato nel cloud!');
    else throw new Error('Errore nel salvataggio');
  } catch (error) {
    alert('❌ Errore: ' + error.message);
  }
}

// ============================================
// EXPORT PDF
// ============================================
function exportPDF() {
  if (!attiva) { alert('Apri prima una scheda'); return; }
  const s = getS();
  if (!s) return;

  let htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>${escapeHtml(s.nome)}</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        h1 { color: #333; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        th, td { border: 1px solid #ddd; padding: 8px; }
        th { background-color: #f2f2f2; }
        .marker { height: 4px; padding: 0; }
        .spacer { height: 15px; background: #f0f0f0; }
      </style>
    </head>
    <body>
      <h1>${escapeHtml(s.nome)}</h1>
  `;

  if (s.showJammer || s.showDX || s.showSX) {
    htmlContent += '<div style="margin: 10px 0;">';
    if (s.showJammer) htmlContent += `<strong style="color: #FFD700;">Si Jammer</strong> `;
    if (s.showDX) htmlContent += '<strong style="color: #87CEEB;">DX</strong> ';
    if (s.showSX) htmlContent += '<strong style="color: #87CEEB;">SX</strong>';
    htmlContent += '</div>';
  }

  htmlContent += `
      <table>
        <thead>
          <tr>
            <th>ESERCIZIO</th><th>SERIE</th><th>REP</th><th>KG</th>
            <th>REC</th><th>PROG</th><th>NOTE</th>
          </tr>
        </thead>
        <tbody>
  `;

  s.blocchi.forEach(b => {
    if (b.type === 'marker') {
      htmlContent += `<tr><td colspan="7" class="marker" style="background:${b.color || '#4CAF50'}"></td></tr>`;
    } else if (b.type === 'spacer') {
      htmlContent += `<tr><td colspan="7" class="spacer"></td></tr>`;
    } else if (b.type === 'exercise') {
      const numRows = b.rows || 1;
      const nome = getNomeBloccoEsercizio(b);
      for (let r = 0; r < numRows; r++) {
        htmlContent += '<tr>';
        if (r === 0) htmlContent += `<td rowspan="${numRows}">${escapeHtml(nome)}</td>`;
        htmlContent += `<td>${escapeHtml((b.serie || [])[r] || '')}</td>`;
        if (r === 0) htmlContent += `<td rowspan="${numRows}">${escapeHtml(b.rep || '')}</td>`;
        htmlContent += `<td>${escapeHtml((b.kg || [])[r] || '')}</td>`;
        if (r === 0) htmlContent += `<td rowspan="${numRows}">${escapeHtml(b.rec || '')}</td>`;
        htmlContent += `<td>${escapeHtml((b.prog || [])[r] || '')}</td>`;
        htmlContent += `<td>${escapeHtml((b.note || [])[r] || '')}</td>`;
        htmlContent += '</tr>';
      }
    }
  });

  htmlContent += `</tbody></table></body></html>`;

  const printWindow = window.open('', '_blank');
  printWindow.document.write(htmlContent);
  printWindow.document.close();
  printWindow.onload = function() { printWindow.print(); };
}

// ============================================
// MENU MOBILE
// ============================================
function toggleMobileMenu() {
  const menu = document.getElementById('mobileMenu');
  const modeMenu = document.getElementById('mobileModeMenu');
  const insertMenu = document.getElementById('mobileInsertMenu');
  if (modeMenu && !modeMenu.classList.contains('hidden')) modeMenu.classList.add('hidden');
  if (insertMenu && !insertMenu.classList.contains('hidden')) insertMenu.classList.add('hidden');
  if (menu) {
    menu.classList.toggle('hidden');
    if (!menu.classList.contains('hidden')) {
      setTimeout(() => {
        document.addEventListener('click', function h(e) {
          if (!e.target.closest('.mobile-menu')) {
            menu.classList.add('hidden');
            document.removeEventListener('click', h);
          }
        });
      }, 100);
    }
  }
}

function closeMobileMenu() {
  const menu = document.getElementById('mobileMenu');
  if (menu) menu.classList.add('hidden');
}

function toggleMobileModeMenu() {
  const menu = document.getElementById('mobileModeMenu');
  const actionMenu = document.getElementById('mobileMenu');
  const insertMenu = document.getElementById('mobileInsertMenu');
  if (actionMenu && !actionMenu.classList.contains('hidden')) actionMenu.classList.add('hidden');
  if (insertMenu && !insertMenu.classList.contains('hidden')) insertMenu.classList.add('hidden');
  if (menu) {
    menu.classList.toggle('hidden');
    updateMobileModeUI();
    if (!menu.classList.contains('hidden')) {
      setTimeout(() => {
        document.addEventListener('click', function h(e) {
          if (!e.target.closest('.mobile-mode-menu')) {
            menu.classList.add('hidden');
            document.removeEventListener('click', h);
          }
        });
      }, 100);
    }
  }
}

function closeMobileModeMenu() {
  const menu = document.getElementById('mobileModeMenu');
  if (menu) menu.classList.add('hidden');
}

function toggleMobileInsert() {
  if (currentMode !== 'edit') return;
  const menu = document.getElementById('mobileInsertMenu');
  const actionMenu = document.getElementById('mobileMenu');
  const modeMenu = document.getElementById('mobileModeMenu');
  if (actionMenu && !actionMenu.classList.contains('hidden')) actionMenu.classList.add('hidden');
  if (modeMenu && !modeMenu.classList.contains('hidden')) modeMenu.classList.add('hidden');
  if (menu) {
    menu.classList.toggle('hidden');
    if (!menu.classList.contains('hidden')) {
      updateMobileInsertMenu();
      setTimeout(() => {
        document.addEventListener('click', function h(e) {
          if (!e.target.closest('.mobile-insert')) {
            menu.classList.add('hidden');
            document.removeEventListener('click', h);
          }
        });
      }, 100);
    }
  }
}

function closeMobileInsert() {
  const menu = document.getElementById('mobileInsertMenu');
  if (menu) menu.classList.add('hidden');
}

function updateMobileInsertMenu() {
  const s = getS();
  const jammerText = document.getElementById('mobile-jammer-text');
  if (jammerText && s) jammerText.textContent = s.showJammer ? '🔧 Jammer: Sì' : '🔧 Jammer: No';
  const dxText = document.getElementById('mobile-dx-text');
  if (dxText && s) dxText.textContent = s.showDX ? '☑ DX' : '☐ DX';
  const sxText = document.getElementById('mobile-sx-text');
  if (sxText && s) sxText.textContent = s.showSX ? '☑ SX' : '☐ SX';
}

function toggleDX() {
  if (currentMode !== 'edit') return;
  const s = getS();
  if (!s) return;
  s.showDX = !s.showDX;
  if (s.showDX) s.showSX = false;
  saveLocal();
  if (attiva) renderScheda();
}

function toggleSX() {
  if (currentMode !== 'edit') return;
  const s = getS();
  if (!s) return;
  s.showSX = !s.showSX;
  if (s.showSX) s.showDX = false;
  saveLocal();
  if (attiva) renderScheda();
}

// AVVIO
init();