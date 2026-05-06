/**
 * Advanced Data Cleaning Intelligence Utilities
 * Implements the full AI Data Cleaning Agent spec:
 * - Column type inference
 * - Name ambiguity detection (email hints, dataset frequency, cultural knowledge)
 * - Fuzzy duplicate detection
 * - Learning signals extraction
 */

// ─── Common First Names ──────────────────────────────────────────────────────
const COMMON_FIRST_NAMES = new Set([
  // Algerian/Moroccan/Tunisian male
  'mohamed','ahmed','ali','omar','youssef','ibrahim','hamza','rayan','amine',
  'karim','walid','bilal','sofiane','abdelkader','rachid','nassim','mehdi',
  'sami','tarek','farouk','mustapha','nabil','samir','hichem','abderrahmane',
  'khaled','mourad','malek','ismail','hakim','lotfi','adel','taha','aymen',
  'zied','fares','marwen','makrem','seifeddine','wael','anas','wassim','yacine',
  'zakaria','ilyes','houssam','lyes','massinissa','akli','idir','hatem','oussama',
  'nacer','noureddine','rafik','redha','raouf','ryad','salim','slim','saber',
  'tawfik','toufik','yassine','yazid','zineddine','abdelaziz','abdelhamid',
  'boualem','brahim','charaf','cherif','djamel','djillali','faycal','hocine',
  'jamel','kheireddine','lamine','mounir','nasser','riadh','selim','slimane',
  'tahar','yahia','zine','zoubir','hasan','husayn','tariq','khalil','bassam',
  'ziad','badr','bilel','chiheb','imed','montassar','nidhal','ramzi','rami',
  'skander','sadok','fathi','wissem','houssem','bachir','badis','basem','dali',
  'farhat','firas','ghazi','haythem','naoufel','okba','fethi','hicham','naceur',
  'ridha','sofien','wajih','abdelwahab',
  // Algerian/Moroccan/Tunisian female
  'fatima','amina','yasmine','nadia','samira','dalila','meriem','hanane',
  'houda','amel','assia','khadija','souad','sihem','naila','aicha','zineb',
  'salima','karima','leila','hafida','malika','rachida','rima','rania','nesrine',
  'imene','sara','wided','manel','chaima','narjes','emna','sana','ines','yosra',
  'mariem','halima','zahra','nour','rim','ghada','hend','sawsen','ikram','sarra',
  'farah','olfa','salwa','dina','hana','imen','jihen','lobna','mouna','nihed',
  'oumaima','raoudha','rihab','roua','sabrina','saliha','sanaa','soumia','wafa',
  'yasmina','zayneb','hafsa','hind','lamia','latifa','loubna','nabila','najoua',
  'naziha','nozha','randa','saida','saoussen','wiem','hajer','ahlem','alia',
  'dorra','hela','ons','rahma','sirine','takwa','thouraya','bochra','chahinaz',
  'faiza','faten','feirouz','ghofrane','hayat','insaf','kenza','kifah','linda',
  'lina','mabrouka','manal','manar','najet','najla','nawel','nouha',
  // French male
  'jean','pierre','nicolas','thomas','lucas','hugo','antoine','maxime','clement',
  'julien','guillaume','baptiste','romain','alexandre','louis','paul','arthur',
  'felix','etienne','laurent','valentin','stephane','alain','patrick','mathieu',
  'bastien','kevin','alexis','florian','quentin','theo','raphael','nathan',
  'tristan','xavier','yann','vincent','sebastien','simon','samuel','olivier',
  'michel','marc','luc','leo','joseph','francois',
  // French female
  'marie','sophie','emma','lea','camille','julie','isabelle','catherine',
  'nathalie','sylvie','christelle','virginie','aurelie','helene','charlotte',
  'caroline','emilie','margot','chloe','elise','mathilde','amelie','laure',
  'lucie','manon','oceane','pauline','alice','clara','celine','claire',
  'diane','elodie','eva','laura','melanie','nadege','noemie','patricia',
  'sandrine','stephanie','valerie','vanessa','zoe',
  // International
  'james','john','robert','michael','william','david','richard','charles',
  'mary','patricia','linda','barbara','elizabeth','jessica','jennifer',
  'daniel','matthew','andrew','peter','mark','george','edward','anna',
]);

// ─── Common Last Names (Maghrebi + French) ───────────────────────────────────
const COMMON_LAST_NAMES = new Set([
  // Moroccan
  'bennani','alami','fassi','tazi','idrissi','chraibi','berrada','kadiri',
  'mekouar','bensalah','benali','benomar','benzakour','bensouda','tahiri',
  'lamrani','squalli','filali','ouazzani','ghazi','bennis','benkirane','lahlou',
  'lalami','benmoussa','belghiti','belkadi','el idrissi','el alami','el fassi',
  'el ghazi','cherkaoui','kettani','bensouda','bennasser','el mansouri',
  // Algerian
  'boudiaf','boudali','bouazza','bouakel','bouchama','boukhalfa','boulahia',
  'brahimi','cheurfa','chikhi','chibani','djebbar','djebali','hamdi','kehal',
  'khelil','kheloufi','khettab','mazouz','mebarki','mekki','messaoud',
  'oukaci','oussedik','rahmani','sahraoui','zerrouk','benali','benbouzid',
  'hadjadj','belkebir','belabbas','bouamama','bouzid','guerroudj','hamlaoui',
  'kaci','laib','mansouri','mebrek','ouali','salhi','ziani',
  // Tunisian
  'gharbi','jebali','jlassi','jrad','karray','karoui','khelifi','lachheb',
  'letaief','mahjoub','mansour','maarouf','mbarek','meddeb','mrad','nasr',
  'oueslati','rekik','saidi','sakka','selmi','sfar','turki','abid','amiri',
  'baccar','bejaoui','belhadj','belhaj','ben salah','ben ammar','ben youssef',
  'chaabane','chaouachi','dridi','elloumi','fradi','ghorbel','guesmi','hamdi',
  'hasni','jaziri','jemai','labidi','mechergui','methnani','omri','rhimi',
  'riahi','rouissi','tlili','trigui','zouari',
  // French
  'martin','bernard','thomas','petit','robert','richard','durand','dubois',
  'moreau','simon','laurent','lefevre','michel','garcia','david','bertrand',
  'roux','vincent','fournier','morel','girard','andre','leroy','bonnet',
  'dupont','lambert','fontaine','rousseau','vincent','muller','lecomte',
  // Common North African surnames
  'bouazza','benali','benkhalil','khalil','cherif','chérif','hamid','hanafi',
  'kadri','mahdi','nasri','belkacem','belkadi','belmabrouk','benabdallah',
]);

// ─── Ambiguous Names (can be first OR last) ──────────────────────────────────
const AMBIGUOUS_NAMES = new Set([
  'ahmed','hassan','hussein','ibrahim','ali','omar','youssef','adam','bilal',
  'hamza','karim','nabil','rachid','walid','adel','hichem','lyes','malek',
  'nassim','ramzi','salim','tarek','yazid','zied','amine','fares','marwen',
  'wael','mourad','samir','salah','hocine','said','nasser','khaled','salam',
  'larbi','mustapha','bashir','jabir','malik','mounir','naim','nazim','nur',
]);

// ─── Known Name Variant Pairs ────────────────────────────────────────────────
const NAME_VARIANTS = [
  ['hassan','hasan'],['hassen','hassan'],['hosein','hussein'],['husein','hussein'],
  ['mehdi','mahdi'],['fatima','fatma'],['khadija','khadidja'],['khadidja','khadija'],
  ['youssef','yousef'],['zakaria','zakariya'],['zakaria','zacharia'],
  ['mohamed','mohammed'],['mohammed','muhammad'],['ali','aly'],['omar','omer'],
  ['imene','imane'],['amine','amin'],['sonia','sonya'],['salma','selma'],
  ['loubna','lobna'],['nour','nur'],['meriem','meryem'],['aicha','aisha'],
  ['rachid','rached'],['sofiane','soufiane'],['houssam','hossam'],
  ['nassim','nessim'],['bilel','bilal'],['walid','oualid'],
  ['abdelkader','abdelqader'],['abderrahman','abderrahmane'],
];

// ─── Email Domain Typo Corrections ──────────────────────────────────────────
const EMAIL_DOMAIN_CORRECTIONS = {
  'gamil.com':'gmail.com','gmai.com':'gmail.com','gmail.con':'gmail.com',
  'gmail.cm':'gmail.com','gmaill.com':'gmail.com','gmial.com':'gmail.com',
  'gmail.cmo':'gmail.com','gnail.com':'gmail.com','gmail.cpm':'gmail.com',
  'yaho.com':'yahoo.com','yahoo.con':'yahoo.com','yahooo.com':'yahoo.com',
  'yahho.com':'yahoo.com','yaho.fr':'yahoo.fr','yahoo.fr.':'yahoo.fr',
  'hotmeil.com':'hotmail.com','hotmai.com':'hotmail.com','hotnail.com':'hotmail.com',
  'hotmaill.com':'hotmail.com','hotmil.com':'hotmail.com','hotmail.con':'hotmail.com',
  'hotmal.com':'hotmail.com','hotmail.cmo':'hotmail.com','hotmail.cm':'hotmail.com',
  'outlok.com':'outlook.com','outloo.com':'outlook.com','outllok.com':'outlook.com',
  'outlook.con':'outlook.com','ourlook.com':'outlook.com','outlookm.com':'outlook.com',
  'livr.com':'live.com','live.con':'live.com','icloud.con':'icloud.com',
  'msn.con':'msn.com',
};

// ─── Column Type Inference ───────────────────────────────────────────────────

function analyzeColumnTypes(headers, rows, currentMapping) {
  const result = {};

  for (const header of headers) {
    const values = rows.map(r => String(r[header] || '')).filter(v => v.trim());
    const total = values.length;

    if (total === 0) {
      result[header] = { type: 'unknown', confidence: 0, anomalies: [] };
      continue;
    }

    let emailCount = 0, dateCount = 0, allCapsCount = 0;
    let knownFirstCount = 0, knownLastCount = 0, ambiguousCount = 0;
    const anomalies = [];

    for (const val of values) {
      const trimmed = val.trim();
      const lower = trimmed.toLowerCase();

      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) emailCount++;
      if (/\d{2}[\/\-\.]\d{2}[\/\-\.]\d{4}|\d{4}[\/\-\.]\d{2}[\/\-\.]\d{2}/.test(trimmed)) dateCount++;
      if (trimmed === trimmed.toUpperCase() && /[A-Za-zÀ-ÿ]/.test(trimmed)) allCapsCount++;
      if (isLikelyFirstName(lower)) knownFirstCount++;
      if (COMMON_LAST_NAMES.has(lower)) knownLastCount++;
      if (AMBIGUOUS_NAMES.has(lower)) ambiguousCount++;
    }

    const emailRatio   = emailCount   / total;
    const dateRatio    = dateCount    / total;
    const firstRatio   = knownFirstCount / total;
    const lastRatio    = knownLastCount  / total;
    const allCapsRatio = allCapsCount    / total;

    // Detect misplaced emails inside name column
    const mappedField = Object.entries(currentMapping || {}).find(([_, c]) => c === header)?.[0];
    if ((mappedField === 'nom' || mappedField === 'prenom') && emailCount > 0) {
      anomalies.push({ type: 'email_in_name_column', count: emailCount });
    }

    let type = 'unknown', confidence = 0.5;

    if (emailRatio > 0.7) {
      type = 'email'; confidence = Math.min(1, 0.9 + emailRatio * 0.1);
    } else if (dateRatio > 0.5) {
      type = 'date'; confidence = 0.85;
    } else if (firstRatio > 0.25 && firstRatio >= lastRatio) {
      type = 'first_name'; confidence = Math.min(1, 0.6 + firstRatio * 0.4);
    } else if (lastRatio > 0.2 || allCapsRatio > 0.5) {
      type = 'last_name'; confidence = Math.min(1, 0.6 + Math.max(lastRatio, allCapsRatio) * 0.4);
    } else if (mappedField) {
      const typeMap = {
        nom:'last_name', prenom:'first_name', email:'email',
        dateNaissance:'date', carteIdentite:'id', specialite:'specialty',
      };
      type = typeMap[mappedField] || mappedField;
      confidence = 0.55;
    }

    result[header] = { type, confidence, anomalies, stats: { total, emailRatio, firstRatio, lastRatio, allCapsRatio } };
  }

  return result;
}

// ─── Dataset Frequency Stats ─────────────────────────────────────────────────

function buildDatasetStats(rows, nomCol, prenomCol) {
  const nomFreq    = {};
  const prenomFreq = {};

  for (const row of rows) {
    const nom    = String(row[nomCol]    || '').trim().toLowerCase();
    const prenom = String(row[prenomCol] || '').trim().toLowerCase();
    if (nom)    nomFreq[nom]       = (nomFreq[nom]       || 0) + 1;
    if (prenom) prenomFreq[prenom] = (prenomFreq[prenom] || 0) + 1;
  }

  return { nomFreq, prenomFreq, total: rows.length };
}

// ─── Email Name Hint ─────────────────────────────────────────────────────────

function extractEmailNameHint(email, nom, prenom) {
  if (!email || !nom || !prenom) return null;

  const local = email.toLowerCase().split('@')[0];
  if (!local) return null;

  const parts = local.split(/[._\-\+]/);
  if (parts.length < 2) return null;

  const nomNorm    = nom.toLowerCase().replace(/[\s\-']/g, '');
  const prenomNorm = prenom.toLowerCase().replace(/[\s\-']/g, '');

  // Score how well parts[0]/parts[1] match nom/prenom
  function matchScore(part, name) {
    if (!part || !name) return 0;
    if (name === part) return 1.0;
    if (name.startsWith(part) && part.length >= 3) return 0.9;
    if (part.startsWith(name.slice(0, Math.min(4, name.length)))) return 0.8;
    return 0;
  }

  const p0 = parts[0], p1 = parts[1];
  const scoreNormalOrder  = (matchScore(p0, prenomNorm) + matchScore(p1, nomNorm)) / 2;
  const scoreInvertedOrder = (matchScore(p0, nomNorm)    + matchScore(p1, prenomNorm)) / 2;

  if (scoreNormalOrder < 0.4 && scoreInvertedOrder < 0.4) return null;

  if (scoreInvertedOrder > scoreNormalOrder + 0.1) {
    return {
      hint: 'inverted_order',
      confidence: Math.min(0.92, 0.6 + scoreInvertedOrder * 0.4),
      reason: `Email "${email}" matches "${nom}.${prenom}" pattern — names may be swapped`,
    };
  }

  if (scoreNormalOrder > scoreInvertedOrder + 0.1) {
    return {
      hint: 'normal_order',
      confidence: Math.min(0.92, 0.6 + scoreNormalOrder * 0.4),
      reason: `Email "${email}" matches "${prenom}.${nom}" pattern — order looks correct`,
    };
  }

  return null;
}

// ─── Advanced Name Ambiguity Detection ──────────────────────────────────────

function detectNameAmbiguityAdvanced(nom, prenom, email, datasetStats) {
  const nomL   = nom.trim().toLowerCase();
  const prenomL = prenom.trim().toLowerCase();

  const nomIsFirst    = isLikelyFirstName(nomL);
  const prenomIsFirst = isLikelyFirstName(prenomL);
  const nomIsLast     = COMMON_LAST_NAMES.has(nomL);
  const prenomIsLast  = COMMON_LAST_NAMES.has(prenomL);
  const nomIsAmbig    = AMBIGUOUS_NAMES.has(nomL);
  const prenomIsAmbig = AMBIGUOUS_NAMES.has(prenomL);

  const emailHint = extractEmailNameHint(email, nom, prenom);

  // Check dataset stats: how often does this name appear in each column
  let datasetSignal = null;
  if (datasetStats) {
    const nomInPrenomCol = datasetStats.prenomFreq[nomL] || 0;
    const nomInNomCol    = datasetStats.nomFreq[nomL]    || 0;

    // If "nom" value appears much more often in the prenom column → suggests swap
    if (nomInPrenomCol > nomInNomCol + 2) {
      datasetSignal = { hint: 'inverted_by_frequency', confidence: 0.78,
        reason: `"${nom}" appears ${nomInPrenomCol}x as first name in this dataset` };
    }
  }

  const result = {
    type: 'ok',
    confidence: 1.0,
    requiresAction: false,
    swapSuggested: false,
    reason: null,
    signals: [],
    emailHint,
    datasetSignal,
  };

  // 1. Clear inversion: nom is known first name, prenom is known last name
  if (nomIsFirst && nomIsLast === false && prenomIsLast && prenomIsFirst === false) {
    result.type = 'name_inversion_suspected';
    result.swapSuggested = true;
    result.confidence = emailHint?.hint === 'inverted_order' ? 0.95
                      : emailHint?.hint === 'normal_order'   ? 0.6
                      : 0.85;
    result.requiresAction = result.confidence < 0.9;
    result.reason = `"${nom}" is typically a first name and "${prenom}" is typically a last name`;
    result.signals.push('nom_is_first_name', 'prenom_is_last_name');
    if (emailHint) result.signals.push(emailHint.hint === 'inverted_order' ? 'email_confirms_swap' : 'email_conflicts_swap');
  }

  // 2. Both ambiguous: ask user
  else if (nomIsAmbig && prenomIsAmbig) {
    result.type = 'ambiguous_name';
    result.requiresAction = true;
    result.confidence = 0.5;
    result.reason = `Both "${nom}" and "${prenom}" can be either first name or last name`;
    result.signals.push('both_ambiguous');

    if (emailHint?.hint === 'inverted_order') {
      result.swapSuggested = true;
      result.confidence = emailHint.confidence * 0.9;
      result.signals.push('email_suggests_swap');
    } else if (emailHint?.hint === 'normal_order') {
      result.confidence = emailHint.confidence * 0.9;
      result.signals.push('email_confirms_order');
    }

    if (datasetSignal?.hint === 'inverted_by_frequency') {
      result.swapSuggested = true;
      result.confidence = Math.max(result.confidence, datasetSignal.confidence);
      result.signals.push('dataset_frequency_suggests_swap');
    }
  }

  // 3. nom is ambiguous and prenom looks like first name → probably fine but borderline
  else if (nomIsAmbig && prenomIsFirst && !prenomIsLast) {
    result.type = 'low_confidence_name';
    result.requiresAction = true;
    result.confidence = emailHint?.hint === 'inverted_order' ? 0.72 : 0.73;
    result.reason = `"${nom}" is ambiguous (first or last name?). "${prenom}" looks like a first name`;
    result.signals.push('nom_ambiguous', 'prenom_is_first_name');
    if (emailHint?.hint === 'inverted_order') {
      result.swapSuggested = true;
      result.signals.push('email_suggests_swap');
    }
  }

  // 4. Both look like first names (neither in last name list)
  else if (nomIsFirst && prenomIsFirst && !nomIsLast && !prenomIsLast) {
    result.type = 'ambiguous_name';
    result.requiresAction = true;
    result.confidence = 0.6;
    result.reason = `Both "${nom}" and "${prenom}" appear to be first names — one may be the last name`;
    result.signals.push('both_look_like_first_names');
    if (emailHint) {
      if (emailHint.hint === 'inverted_order') result.swapSuggested = true;
      result.confidence = emailHint.confidence * 0.85;
      result.signals.push(`email_hint_${emailHint.hint}`);
    }
  }

  // 5. Email alone suggests inversion (even if names are not in any list)
  else if (!result.swapSuggested && emailHint?.hint === 'inverted_order' && emailHint.confidence > 0.75) {
    result.type = 'name_inversion_suspected';
    result.swapSuggested = true;
    result.confidence = emailHint.confidence;
    result.requiresAction = result.confidence < 0.9;
    result.reason = emailHint.reason;
    result.signals.push('email_suggests_swap');
  }

  return result;
}

// ─── Fuzzy Name Matching ─────────────────────────────────────────────────────

function fuzzyNameScore(name1, name2) {
  if (!name1 || !name2) return 0;
  const s1 = name1.toLowerCase().trim();
  const s2 = name2.toLowerCase().trim();
  if (s1 === s2) return 1.0;

  // Known variant pairs
  for (const [a, b] of NAME_VARIANTS) {
    if ((s1 === a && s2 === b) || (s1 === b && s2 === a)) return 0.95;
  }

  // Levenshtein similarity
  return levenshteinSimilarity(s1, s2);
}

function levenshteinSimilarity(s1, s2) {
  const l1 = s1.length, l2 = s2.length;
  const maxLen = Math.max(l1, l2);
  if (maxLen === 0) return 1;

  const matrix = [];
  for (let i = 0; i <= l1; i++) matrix[i] = [i];
  for (let j = 0; j <= l2; j++) matrix[0][j] = j;

  for (let i = 1; i <= l1; i++) {
    for (let j = 1; j <= l2; j++) {
      const cost = s1[i - 1] === s2[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }

  return 1 - matrix[l1][l2] / maxLen;
}

// ─── Full Name Duplicate Score ────────────────────────────────────────────────

function nameDuplicateScore(row1, row2) {
  const nom1 = String(row1.nom || '').trim();
  const nom2 = String(row2.nom || '').trim();
  const prenom1 = String(row1.prenom || '').trim();
  const prenom2 = String(row2.prenom || '').trim();

  // Normal order similarity
  const normalScore = (fuzzyNameScore(nom1, nom2) + fuzzyNameScore(prenom1, prenom2)) / 2;
  // Swapped order similarity
  const swappedScore = (fuzzyNameScore(nom1, prenom2) + fuzzyNameScore(prenom1, nom2)) / 2;

  const score = Math.max(normalScore, swappedScore);
  const swapped = swappedScore > normalScore + 0.05;

  return { score, swapped };
}

// ─── Simple First Name Check ─────────────────────────────────────────────────

function isLikelyFirstName(name) {
  if (!name || typeof name !== 'string') return false;
  const cleaned = name.trim().toLowerCase();
  if (!cleaned) return false;
  if (COMMON_FIRST_NAMES.has(cleaned)) return true;
  return cleaned.split(/[\s\-]+/).some(w => w.length >= 2 && COMMON_FIRST_NAMES.has(w));
}

// ─── Email Typo Detection ─────────────────────────────────────────────────────

function detectEmailTypo(email) {
  if (!email || typeof email !== 'string') return null;
  const str = email.toLowerCase().trim();
  const atIdx = str.lastIndexOf('@');
  if (atIdx < 1) return null;
  const local = str.slice(0, atIdx);
  const domain = str.slice(atIdx + 1);
  const correctedDomain = EMAIL_DOMAIN_CORRECTIONS[domain];
  if (correctedDomain) {
    return { original: email, corrected: local + '@' + correctedDomain, domain, correctedDomain };
  }
  return null;
}

// ─── Date Issue Detection ─────────────────────────────────────────────────────

function detectDateIssue(dateStr) {
  if (!dateStr) return null;
  const str = String(dateStr).trim();
  if (!str) return null;

  const ddmmyyyyStrict = /^(0[1-9]|[12][0-9]|3[01])\/(0[1-9]|1[012])\/(19|20)\d{2}$/;
  if (ddmmyyyyStrict.test(str)) {
    const [d, m, y] = str.split('/').map(Number);
    if (d <= 12 && d !== m) {
      return {
        type: 'date_possibly_inverted', severity: 'medium', original: str,
        suggested: `${String(m).padStart(2,'0')}/${String(d).padStart(2,'0')}/${y}`,
        reason: `Date "${str}" is ambiguous: could be ${monthName(m)} ${d}, ${y} OR ${monthName(d)} ${m}, ${y}`,
        normalized: `${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`,
      };
    }
    return null;
  }

  const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    return {
      type: 'date_format', severity: 'high', original: str,
      suggested: `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`,
      reason: `Date "${str}" is ISO format (YYYY-MM-DD). Required: DD/MM/YYYY`,
      normalized: str,
    };
  }

  const dotsMatch = str.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  if (dotsMatch) {
    return {
      type: 'date_format', severity: 'high', original: str,
      suggested: `${dotsMatch[1].padStart(2,'0')}/${dotsMatch[2].padStart(2,'0')}/${dotsMatch[3]}`,
      reason: `Date "${str}" uses dots instead of slashes`,
      normalized: `${dotsMatch[3]}-${dotsMatch[2].padStart(2,'0')}-${dotsMatch[1].padStart(2,'0')}`,
    };
  }

  const dashMatch = str.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
  if (dashMatch) {
    return {
      type: 'date_format', severity: 'high', original: str,
      suggested: `${dashMatch[1].padStart(2,'0')}/${dashMatch[2].padStart(2,'0')}/${dashMatch[3]}`,
      reason: `Date "${str}" uses dashes instead of slashes`,
      normalized: `${dashMatch[3]}-${dashMatch[2].padStart(2,'0')}-${dashMatch[1].padStart(2,'0')}`,
    };
  }

  const slashLoose = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (slashLoose) {
    const f = Number(slashLoose[1]), s = Number(slashLoose[2]), yr = slashLoose[3];
    if (s > 12 && f <= 12) {
      return {
        type: 'date_inverted', severity: 'high', original: str,
        suggested: `${String(s).padStart(2,'0')}/${String(f).padStart(2,'0')}/${yr}`,
        reason: `Date "${str}" appears to be MM/DD/YYYY (US format): day ${s} > 12`,
        normalized: `${yr}-${String(f).padStart(2,'0')}-${String(s).padStart(2,'0')}`,
      };
    }
    const normalized = `${String(f).padStart(2,'0')}/${String(s).padStart(2,'0')}/${yr}`;
    if (normalized !== str) {
      return {
        type: 'date_format', severity: 'low', original: str, suggested: normalized,
        reason: `Date "${str}" is missing leading zeros`,
        normalized: `${yr}-${String(s).padStart(2,'0')}-${String(f).padStart(2,'0')}`,
      };
    }
  }

  return null;
}

function monthName(m) {
  return ['','January','February','March','April','May','June','July',
          'August','September','October','November','December'][m] || m;
}

// ─── Pre-flight Row-Level Checks ─────────────────────────────────────────────
/**
 * Detect obvious data-placement errors and email typos in every row
 * BEFORE any AI analysis runs.  Returns an array of
 * { rowIndex, issues[] } — same shape as analyzePreview output —
 * so they can be merged into the final result.
 *
 * Detects:
 *  1. An email address sitting in the nom or prenom field
 *  2. A plain name / non-email sitting in the email field
 *  3. A full name (two words) crammed into nom while prenom is empty
 *  4. Email domain typos (gmial → gmail, yaho → yahoo, hotmal → hotmail …)
 */
function runPreflightChecks(participants) {
  const rowIssues = [];

  for (let i = 0; i < participants.length; i++) {
    const p = participants[i];
    const nom    = String(p?.nom    || '').trim();
    const prenom = String(p?.prenom || '').trim();
    const email  = String(p?.email  || '').trim();
    const issues = [];

    const looksLikeEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
    const looksLikeDateValue = (v) => {
      const s = String(v || '').trim();
      return /^(?:\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4}|\d{4}[\/-]\d{1,2}[\/-]\d{1,2})$/.test(s);
    };

    const looksLikeNameText = (v) => /[a-zA-ZÀ-ÿ]/.test(v) && !looksLikeEmail(v);

    // ── 1. Email address sitting in nom field ─────────────────────────────────
    if (looksLikeEmail(nom)) {
      let suggestedFix = null;
      if (!email) {
        suggestedFix = { nom: '', email: nom };
      } else if (looksLikeNameText(email)) {
        // Typical swap: nom has email and email has a name value.
        suggestedFix = { nom: email, email: nom };
      }

      issues.push({
        type: 'email_in_name_field',
        severity: 'high',
        field: ['nom', 'email'],
        message: `"Last Name" contains an email address "${nom}". This looks like a column mix-up.`,
        suggestedFix,
        autoFixable: Boolean(suggestedFix),
      });
    }

    // ── 2. Email address sitting in prenom field ──────────────────────────────
    if (looksLikeEmail(prenom)) {
      let suggestedFix = null;
      if (!email) {
        suggestedFix = { prenom: '', email: prenom };
      } else if (looksLikeNameText(email)) {
        // Typical swap: prenom has email and email has a name value.
        suggestedFix = { prenom: email, email: prenom };
      }

      issues.push({
        type: 'email_in_name_field',
        severity: 'high',
        field: ['prenom', 'email'],
        message: `"First Name" contains an email address "${prenom}". This looks like a column mix-up.`,
        suggestedFix,
        autoFixable: Boolean(suggestedFix),
      });
    }

    // ── 3. Date value sitting in nom/prenom field ────────────────────────────
    if (looksLikeDateValue(nom)) {
      let suggestedFix = null;
      if (!p?.dateNaissance || !looksLikeDateValue(String(p.dateNaissance || '').trim())) {
        suggestedFix = { nom: '', dateNaissance: nom };
      } else if (looksLikeNameText(String(p.dateNaissance || '').trim())) {
        suggestedFix = { nom: String(p.dateNaissance || '').trim(), dateNaissance: nom };
      }

      issues.push({
        type: 'date_in_name_field',
        severity: 'high',
        field: ['nom', 'dateNaissance'],
        message: `"Last Name" contains a date value "${nom}". This looks like a column mix-up.`,
        suggestedFix,
        autoFixable: Boolean(suggestedFix),
      });
    }

    if (looksLikeDateValue(prenom)) {
      let suggestedFix = null;
      if (!p?.dateNaissance || !looksLikeDateValue(String(p.dateNaissance || '').trim())) {
        suggestedFix = { prenom: '', dateNaissance: prenom };
      } else if (looksLikeNameText(String(p.dateNaissance || '').trim())) {
        suggestedFix = { prenom: String(p.dateNaissance || '').trim(), dateNaissance: prenom };
      }

      issues.push({
        type: 'date_in_name_field',
        severity: 'high',
        field: ['prenom', 'dateNaissance'],
        message: `"First Name" contains a date value "${prenom}". This looks like a column mix-up.`,
        suggestedFix,
        autoFixable: Boolean(suggestedFix),
      });
    }

    // ── 4. Non-email text sitting in the email field ──────────────────────────
    if (email && !looksLikeEmail(email) && /[a-zA-ZÀ-ÿ]/.test(email) && email.length > 2) {
      let suggestedFix = null;
      if (!nom) {
        suggestedFix = { nom: email, email: '' };
      } else if (!prenom) {
        suggestedFix = { prenom: email, email: '' };
      } else if (looksLikeEmail(nom)) {
        suggestedFix = { nom: email, email: nom };
      } else if (looksLikeEmail(prenom)) {
        suggestedFix = { prenom: email, email: prenom };
      }

      issues.push({
        type: 'name_in_email_field',
        severity: 'high',
        field: ['email'],
        message: `"Email" contains "${email}" which is not a valid email address — possible column mix-up.`,
        suggestedFix,
        autoFixable: Boolean(suggestedFix),
      });
    }

    // ── 5. Full name crammed into nom while prenom is empty ───────────────────
    // Skip if nom already looks like an email (handled above).
    if (!prenom && nom && nom.includes(' ') && !looksLikeEmail(nom)) {
      const parts = nom.trim().split(/\s+/);
      if (parts.length >= 2) {
        const firstLower = parts[0].toLowerCase();
        const lastLower  = parts[parts.length - 1].toLowerCase();

        let splitNom, splitPrenom;

        if (isLikelyFirstName(firstLower) && !isLikelyFirstName(lastLower)) {
          // "Ahmed Benali"  → prenom=Ahmed, nom=Benali
          splitPrenom = parts[0];
          splitNom    = parts.slice(1).join(' ');
        } else if (!isLikelyFirstName(firstLower) && isLikelyFirstName(lastLower)) {
          // "Benali Ahmed"  → nom=Benali, prenom=Ahmed
          splitNom    = parts.slice(0, -1).join(' ');
          splitPrenom = parts[parts.length - 1];
        } else {
          // Default: treat first word as last name, rest as first name
          splitNom    = parts[0];
          splitPrenom = parts.slice(1).join(' ');
        }

        issues.push({
          type: 'full_name_in_nom',
          severity: 'medium',
          field: ['nom', 'prenom'],
          message: `"Last Name" contains what looks like a full name "${nom}" while "First Name" is empty. AI suggests splitting it.`,
          suggestedFix: { nom: splitNom, prenom: splitPrenom },
          autoFixable: false,
        });
      }
    }

    // ── 5. Email domain typo ──────────────────────────────────────────────────
    if (email && looksLikeEmail(email)) {
      const typoResult = detectEmailTypo(email);
      if (typoResult) {
        issues.push({
          type: 'email_typo',
          severity: 'high',
          field: ['email'],
          message: `Email domain looks like a typo: "${email}" — did you mean "${typoResult.corrected}"?`,
          suggestedFix: { email: typoResult.corrected },
          autoFixable: true,
        });
      }
    }

    // ── 6. Date value sitting in the email field ──────────────────────────────
    if (email && !looksLikeEmail(email) && looksLikeDateValue(email)) {
      const existingDate = String(p?.dateNaissance || '').trim();
      const suggestedFix = (!existingDate || !looksLikeDateValue(existingDate))
        ? { email: '', dateNaissance: email }
        : null;
      issues.push({
        type: 'date_in_email_field',
        severity: 'high',
        field: ['email', 'dateNaissance'],
        message: `"Email" contains a date value "${email}" — this should go in the Date of Birth field.`,
        suggestedFix,
        autoFixable: Boolean(suggestedFix),
      });
    }

    // ── 7. Phone number sitting in the email field ────────────────────────────
    const looksLikePhone = (v) => /^[\+]?[\d\s\-\(\)\.]{7,18}$/.test(String(v || '').trim()) && /\d{5,}/.test(String(v || '').trim());
    if (email && !looksLikeEmail(email) && !looksLikeDateValue(email) && looksLikePhone(email) && !/[a-zA-ZÀ-ÿ]/.test(email)) {
      const existingPhone = String(p?.telephone || '').trim();
      const suggestedFix = !existingPhone ? { email: '', telephone: email } : null;
      issues.push({
        type: 'phone_in_email_field',
        severity: 'high',
        field: ['email', 'telephone'],
        message: `"Email" contains what looks like a phone number "${email}" — not a valid email address.`,
        suggestedFix,
        autoFixable: Boolean(suggestedFix),
      });
    }

    // ── 8. Phone number / numeric value sitting in nom or prenom ─────────────
    const looksLikeNumericId = (v) => /^\+?[\d\s\-\(\)\.]{5,}$/.test(v) && /\d{4,}/.test(v);
    if (nom && looksLikeNumericId(nom) && !looksLikeDateValue(nom)) {
      issues.push({
        type: 'phone_in_name_field',
        severity: 'medium',
        field: ['nom'],
        message: `"Last Name" contains a numeric/phone value "${nom}" — this field should contain a name.`,
        suggestedFix: null,
        autoFixable: false,
      });
    }
    if (prenom && looksLikeNumericId(prenom) && !looksLikeDateValue(prenom)) {
      issues.push({
        type: 'phone_in_name_field',
        severity: 'medium',
        field: ['prenom'],
        message: `"First Name" contains a numeric/phone value "${prenom}" — this field should contain a name.`,
        suggestedFix: null,
        autoFixable: false,
      });
    }

    if (issues.length > 0) {
      rowIssues.push({ rowIndex: i, issues });
    }
  }

  return rowIssues;
}

// ─── Learning Signal Extraction ───────────────────────────────────────────────

function extractLearningSignals(issues, decision) {
  const signals = [];

  for (const issue of issues) {
    const dec = decision[issue.type];
    if (!dec) continue;

    if (issue.type === 'name_inversion_suspected' || issue.type === 'ambiguous_name') {
      if (dec === 'accepted') {
        signals.push({ pattern: `${issue.originalNom} → last name, ${issue.originalPrenom} → first name`, type: 'name_order', confidence: 0.9 });
        signals.push({ pattern: `${issue.originalNom} is typically a last name`, type: 'name_identity', confidence: 0.8 });
      } else if (dec === 'rejected') {
        signals.push({ pattern: `${issue.originalPrenom} can be a last name`, type: 'name_identity', confidence: 0.7 });
      }
    }

    if (issue.type === 'email_typo') {
      if (dec === 'accepted' && issue.originalDomain && issue.correctedDomain) {
        signals.push({ pattern: `${issue.originalDomain} → ${issue.correctedDomain}`, type: 'typo', confidence: 1.0 });
      }
    }

    if (issue.type === 'batch_duplicate' && dec === 'accepted') {
      signals.push({ pattern: 'duplicate_removed', type: 'duplicate', confidence: 0.95 });
    }
  }

  return signals;
}

module.exports = {
  isLikelyFirstName,
  detectEmailTypo,
  detectDateIssue,
  analyzeColumnTypes,
  buildDatasetStats,
  extractEmailNameHint,
  detectNameAmbiguityAdvanced,
  fuzzyNameScore,
  nameDuplicateScore,
  levenshteinSimilarity,
  extractLearningSignals,
  runPreflightChecks,
  COMMON_LAST_NAMES,
  AMBIGUOUS_NAMES,
  NAME_VARIANTS,
};
