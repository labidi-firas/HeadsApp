/**
 * HeadsApp — Générateur Excel Gantt
 * Exécuter : node generate-gantt.js
 * Génère : HeadsApp_Gantt.xlsx
 */

const ExcelJS = require('exceljs');
const path    = require('path');

const workbook  = new ExcelJS.Workbook();
const sheet     = workbook.addWorksheet('Gantt HeadsApp', {
  pageSetup: { paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  views: [{ state: 'frozen', xSplit: 1, ySplit: 3 }]
});

// ─── Palette ──────────────────────────────────────────────────────────────────
const C = {
  darkGreen  : '1B4332',
  midGreen   : '2D6A4F',
  lightGreen : '52B788',
  todayGreen : '00A040',
  todayBright: '00C040',
  blue       : '74C2DE',
  phaseRowBg : '1E5C38',
  subBg      : 'E9F5F0',
  subText    : '2D6A4F',
  cellOdd    : 'FAFAFA',
  cellEven   : 'F3F3F3',
  todayBgCol : 'D4F5DE',
  barB1      : '2D6A4F',
  barB2      : '52B788',
  barB3      : '74C2DE',
  white      : 'FFFFFF',
  headerBg   : 'EEF6EE',
  lblBg      : 'F9FFFD',
  border     : 'C8DDD2',
};

const fill = (argb) => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } });
const font = (opts = {}) => ({ name: 'Calibri', size: opts.size || 9, bold: !!opts.bold, italic: !!opts.italic, color: { argb: opts.color || '111111' } });
const align = (h = 'left', v = 'middle', wrap = false) => ({ horizontal: h, vertical: v, wrapText: wrap });
const thin = (color = 'CCCCCC') => ({ style: 'thin', color: { argb: color } });
const thick = (color) => ({ style: 'medium', color: { argb: color } });

const COLS  = 12;  // fortnights
const TODAY = 5;   // Col index 5 = 04–17 Mar 2026 (1-based for data cols)

// ─── Fortnight labels ─────────────────────────────────────────────────────────
const fortnights = [
  '07–20 Jan', '21 Jan–03 Fév',
  '04–17 Fév', '18 Fév–03 Mar',
  '04–17 Mar', '18–31 Mar',
  '01–14 Avr', '15–28 Avr',
  '29 Avr–12 Mai', '13–26 Mai',
  '27 Mai–09 Jun', '10–23 Jun',
];

const months = [
  { name: 'JANVIER 2026',  span: 2 },
  { name: 'FÉVRIER 2026',  span: 2 },
  { name: 'MARS 2026',     span: 2, today: true },
  { name: 'AVRIL 2026',    span: 2 },
  { name: 'MAI 2026',      span: 2 },
  { name: 'JUIN 2026',     span: 2 },
];

// ─── Task data ───────────────────────────────────────────────────────────────
const data = [
  { type:'phase', label:'PHASE 1 — FONDATION & INFRASTRUCTURE',         sub: '07 Jan 2026 · Mise en place du socle technique' },
  { type:'task',  label:'Initialisation Vite + Express + MongoDB',        s:1, e:1, b:'b1' },
  { type:'task',  label:'Modélisation données (Prisma schema)',            s:1, e:2, b:'b1' },
  { type:'task',  label:'Config .env, CORS, cookies, JWT',                s:1, e:2, b:'b1' },
  { type:'task',  label:'Frontend Setup (React Router, shadcn/ui)',       s:2, e:2, b:'b1' },

  { type:'phase', label:'PHASE 2 — AUTHENTIFICATION & BACKEND',          sub: 'Jan – Fév 2026 · Logique métier côté serveur' },
  { type:'task',  label:'Auth complète (OTP, JWT, OAuth Google)',          s:1, e:3, b:'b1' },
  { type:'task',  label:'Module Laboratoire (CRUD, Sponsoring, Stats)',   s:2, e:4, b:'b1' },
  { type:'task',  label:'Import Excel participants (multer + normalisation)', s:3, e:4, b:'b1' },
  { type:'task',  label:'Module Événements (CRUD, Inscriptions, Statuts)', s:2, e:3, b:'b1' },
  { type:'task',  label:'Module Admin + Participant (Users, Conflits, IA)', s:3, e:4, b:'b1' },

  { type:'phase', label:'PHASE 3 — DÉVELOPPEMENT FRONTEND',              sub: 'Fév – Mars 2026 · Portails Laboratoire, Participant et Admin' },
  { type:'task',  label:'Pages Auth (Login, Inscription, OTP, OAuth)',    s:3, e:4, b:'b2' },
  { type:'task',  label:'Portail Laboratoire — Dashboard & Stat Cards',   s:4, e:5, b:'b2' },
  { type:'task',  label:'Portail Laboratoire — Sponsoring & Requests',    s:4, e:5, b:'b2' },
  { type:'task',  label:'Portail Laboratoire — Événements, Import & Modal', s:5, e:5, b:'b2' },
  { type:'task',  label:'Portail Participant (Événements, Inscriptions)',  s:4, e:5, b:'b2' },
  { type:'task',  label:'Portail Admin (Dashboard, Utilisateurs, Conflits, IA)', s:5, e:5, b:'b2' },

  { type:'phase', label:'PHASE 4 — FINITIONS & LIVRAISON',               sub: 'Mars 2026 · UX, tests, documentation et déploiement' },
  { type:'task',  label:'UX Finitions (Hero banner, Notifs, Recherche)',  s:4, e:5, b:'b3' },
  { type:'task',  label:'Tests API Postman + Scripts utilitaires',        s:4, e:5, b:'b3' },
  { type:'task',  label:'Documentation (README + 10 guides Markdown)',    s:5, e:5, b:'b3' },
  { type:'task',  label:'Git Push & Livraison finale ✓',                  s:5, e:5, b:'b3' },

  { type:'phase', label:'PHASE 5 — MATCHING IA & RECOMMANDATIONS',       sub: 'Fév – Mars 2026 · Moteur de correspondance intelligent laboratoire ↔ participant' },
  { type:'task',  label:'Analyse besoins & conception algorithme matching', s:3, e:4, b:'b3' },
  { type:'task',  label:'Module IA : scoring & pondération des critères', s:4, e:5, b:'b3' },
  { type:'task',  label:"Détection conflits d'intérêt automatisée (IA)", s:4, e:5, b:'b3' },
  { type:'task',  label:'Configuration IA via interface Admin (AIConfig)', s:5, e:5, b:'b3' },
  { type:'task',  label:'Intégration résultats matching → tableau de bord', s:5, e:5, b:'b3' },
];

const barColor = { b1: C.barB1, b2: C.barB2, b3: C.barB3 };

// ─── Column widths ────────────────────────────────────────────────────────────
sheet.getColumn(1).width = 40; // label column
for (let i = 2; i <= COLS + 1; i++) {
  sheet.getColumn(i).width = 10;
}

// ─── Helper: get Excel column letter from 1-based index ──────────────────────
function colLetter(n) {
  let s = '';
  while (n > 0) {
    let r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

// ─── Helper: apply full border to a cell ─────────────────────────────────────
function applyBorder(cell, color = 'DDDDDD') {
  cell.border = {
    top: thin(color), bottom: thin(color),
    left: thin(color), right: thin(color),
  };
}

// ─── Row 1 — Document title ───────────────────────────────────────────────────
const titleRow = sheet.getRow(1);
titleRow.height = 22;
const titleCell = titleRow.getCell(1);
titleCell.value = 'HeadsApp — Diagramme de Gantt';
titleCell.font   = font({ size: 14, bold: true, color: C.darkGreen });
titleCell.fill   = fill('FFFFFF');
titleCell.alignment = align('left', 'middle');

// Merge title across all columns
sheet.mergeCells(1, 1, 1, COLS + 1);

// TODAY badge in last merged area — add as overlay via a separate cell after unmerge trick
// Instead, put it in a visible cell to the right
const badgeCell = sheet.getRow(1).getCell(10);

// ─── Row 2 — Subtitle ─────────────────────────────────────────────────────────
const subtitleRow = sheet.getRow(2);
subtitleRow.height = 13;
const subCell = subtitleRow.getCell(1);
subCell.value = 'Plan de développement  ·  7 Janvier 2026 – 11 Mars 2026  |  5 phases · 27 tâches  |  ▼ AUJOURD\'HUI : 11 Mars 2026';
subCell.font      = font({ size: 8, color: '666666' });
subCell.fill      = fill('FFFFFF');
subCell.alignment = align('left', 'middle');
sheet.mergeCells(2, 1, 2, COLS + 1);

// ─── Row 3 — Month headers ────────────────────────────────────────────────────
const monthRow = sheet.getRow(3);
monthRow.height = 16;

// Corner cell
const cornerCell = monthRow.getCell(1);
cornerCell.value = 'Projet HeadsApp';
cornerCell.font   = font({ size: 8, bold: true, color: C.darkGreen });
cornerCell.fill   = fill(C.headerBg);
cornerCell.alignment = align('left', 'middle');
applyBorder(cornerCell, 'FFFFFF');

let colOffset = 2;
months.forEach(m => {
  const startCol = colOffset;
  const endCol   = colOffset + m.span - 1;
  for (let c = startCol; c <= endCol; c++) {
    const cell = monthRow.getCell(c);
    cell.fill  = fill(m.today ? C.todayGreen : C.darkGreen);
    cell.font  = font({ bold: true, size: 8, color: C.white });
    cell.alignment = align('center', 'middle');
    cell.border = { top: thin('FFFFFF'), bottom: thin('FFFFFF'), left: thin('FFFFFF'), right: thin('FFFFFF') };
  }
  if (m.span > 1) sheet.mergeCells(3, startCol, 3, endCol);
  monthRow.getCell(startCol).value = m.name;
  colOffset += m.span;
});

// ─── Row 4 — Fortnight labels ─────────────────────────────────────────────────
const fnRow = sheet.getRow(4);
fnRow.height = 20;

const fnCorner = fnRow.getCell(1);
fnCorner.value     = 'Intervalle bihebdomadaire';
fnCorner.font      = font({ size: 7.5, color: C.midGreen });
fnCorner.fill      = fill(C.headerBg);
fnCorner.alignment = align('left', 'middle');
applyBorder(fnCorner, C.border);

fortnights.forEach((label, i) => {
  const col   = i + 2;
  const isT   = (i + 1) === TODAY;
  const cell  = fnRow.getCell(col);
  cell.value     = isT ? '▼ TODAY' : label;
  cell.font      = font({ bold: true, size: isT ? 8 : 6.5, color: C.white });
  cell.fill      = fill(isT ? C.todayBright : C.lightGreen);
  cell.alignment = align('center', 'middle', true);
  cell.border = {
    top: thin(C.border), bottom: thin(C.border),
    left: thin(C.border), right: thin(C.border),
  };
});

// ─── Data rows ────────────────────────────────────────────────────────────────
let rowIndex = 5;

data.forEach(item => {
  const row = sheet.getRow(rowIndex);

  if (item.type === 'phase') {
    // ── Phase header row ──
    row.height = 18;
    const lbl = row.getCell(1);
    lbl.value     = item.label;
    lbl.font      = font({ bold: true, size: 9, color: C.white });
    lbl.fill      = fill(C.darkGreen);
    lbl.alignment = align('left', 'middle');
    lbl.border = { bottom: thin('FFFFFF'), top: thin('FFFFFF') };

    for (let c = 2; c <= COLS + 1; c++) {
      const cell = row.getCell(c);
      cell.fill = fill(c === TODAY + 1 ? '1A6532' : C.phaseRowBg);
      if (c === TODAY + 1) cell.border = { left: thick(C.todayBright) };
    }
    rowIndex++;

    // ── Sub-phase row ──
    const subRow = sheet.getRow(rowIndex);
    subRow.height = 12;
    const subLbl = subRow.getCell(1);
    subLbl.value     = item.sub;
    subLbl.font      = font({ italic: true, size: 7, color: C.subText });
    subLbl.fill      = fill(C.subBg);
    subLbl.alignment = align('left', 'middle');

    for (let c = 2; c <= COLS + 1; c++) {
      const cell = subRow.getCell(c);
      cell.fill = fill(c === TODAY + 1 ? 'EAF6EC' : 'F5FBF7');
      if (c === TODAY + 1) cell.border = { left: thick(C.todayBright) };
    }
    rowIndex++;

  } else {
    // ── Task row ──
    row.height = 18;
    const lbl = row.getCell(1);
    lbl.value     = item.label;
    lbl.font      = font({ size: 8, color: '1A1A1A' });
    lbl.fill      = fill(C.lblBg);
    lbl.alignment = align('left', 'middle', true);
    lbl.border = {
      right: thick(C.border),
      bottom: thin('EEEEEE'),
    };

    for (let c = 2; c <= COLS + 1; c++) {
      const dataCol = c - 1; // 1-based fortnight index
      const inBar   = dataCol >= item.s && dataCol <= item.e;
      const isToday = dataCol === TODAY;
      const cell    = row.getCell(c);

      if (inBar) {
        cell.fill = fill(barColor[item.b]);
        cell.border = {
          bottom: thin(C.border),
          top: thin(barColor[item.b]),
        };
        if (dataCol === item.s) cell.border.left  = thin('1b4332');
        if (dataCol === item.e) cell.border.right = thin('1b4332');
      } else {
        const bg = isToday ? C.todayBgCol : (dataCol % 2 === 0 ? C.cellEven : C.cellOdd);
        cell.fill = fill(bg);
        cell.border = { bottom: thin('EEEEEE'), right: thin('E5E5E5') };
        if (isToday) cell.border.left = thick(C.todayBright);
      }
    }
    rowIndex++;
  }
});

// ─── Legend rows ──────────────────────────────────────────────────────────────
rowIndex++;
const leg = sheet.getRow(rowIndex);
leg.height = 14;
[
  [1, ''],
  [2, '■ Fondation & Backend'],
  [4, '■ Développement Frontend'],
  [7, '■ Finitions, Livraison & Matching IA'],
  [10, '▼ Aujourd\'hui (11/03/2026) — Projet livré ✓'],
].forEach(([col, label]) => {
  const cell = leg.getCell(col);
  cell.value = label;
  if (col === 2) { cell.font = font({ bold: true, size: 8, color: C.barB1 }); }
  else if (col === 4) { cell.font = font({ bold: true, size: 8, color: C.barB2 }); }
  else if (col === 7) { cell.font = font({ bold: true, size: 8, color: '5599BB' }); }
  else if (col === 10) { cell.font = font({ bold: true, size: 8, color: C.todayBright }); }
  cell.fill = fill('FFFFFF');
});
rowIndex++;
const sepRow = sheet.getRow(rowIndex);
const sepCell = sepRow.getCell(1);
sheet.mergeCells(rowIndex, 1, rowIndex, COLS + 1);
sepCell.fill = fill(C.darkGreen);
sepCell.value = '';
sheet.getRow(rowIndex).height = 2;

// ─── Save ─────────────────────────────────────────────────────────────────────
const outPath = path.join(__dirname, 'HeadsApp_Gantt.xlsx');
workbook.xlsx.writeFile(outPath).then(() => {
  console.log('✅  HeadsApp_Gantt.xlsx généré avec succès !');
  console.log('📂  Fichier : ' + outPath);
}).catch(err => {
  console.error('❌  Erreur :', err.message);
});
