/**
 * Data Cleanup and Normalization Utilities
 * Handles common data quality issues like typos, duplicates, and formatting
 */

/**
 * Normalize a name (first name or last name)
 * - Trims whitespace
 * - Converts to proper case (first letter uppercase, rest lowercase)
 * - Removes multiple spaces
 * - Handles hyphens and apostrophes correctly
 * 
 * @param {string} name - The name to normalize
 * @returns {string} - The normalized name
 */
function normalizeName(name) {
  if (!name) {
    return '';
  }

  // Convert to string in case Excel converted it to a number or other type
  const nameStr = String(name);

  return nameStr
    .trim()
    // Remove multiple spaces
    .replace(/\s+/g, ' ')
    // Convert to lowercase first
    .toLowerCase()
    // Capitalize first letter of each word (handles compound names with spaces)
    .split(' ')
    .map(word => {
      // Handle hyphenated names (Marie-Claire)
      return word
        .split('-')
        .map(part => {
          // Handle apostrophes (O'Brien, D'Angelo)
          return part
            .split("'")
            .map(subpart => subpart.charAt(0).toUpperCase() + subpart.slice(1))
            .join("'");
        })
        .join('-');
    })
    .join(' ');
}

/**
 * Normalize an email address
 * - Trims whitespace (including non-breaking spaces)
 * - Converts to lowercase
 * - Removes invalid characters
 * 
 * @param {string} email - The email to normalize
 * @returns {string} - The normalized email
 */
function normalizeEmail(email) {
  if (!email) {
    return '';
  }

  // Convert to string in case Excel converted it to a number or other type
  const emailStr = String(email);

  return emailStr
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '') // Remove any spaces (including non-breaking spaces)
    .replace(/[\u200B-\u200D\uFEFF]/g, ''); // Remove zero-width spaces
}

/**
 * Normalize a phone number
 * - Removes spaces, dots, hyphens, parentheses
 * - Keeps only digits and + sign
 * 
 * @param {string} phone - The phone number to normalize
 * @returns {string} - The normalized phone number
 */
function normalizePhone(phone) {
  if (!phone) {
    return '';
  }

  // Convert to string in case Excel converted it to a number
  const phoneStr = String(phone);

  return phoneStr
    .trim()
    .replace(/[\s.\-()]/g, '') // Remove spaces, dots, hyphens, parentheses
    .replace(/^00/, '+'); // Replace 00 prefix with +
}

/**
 * Normalize all fields in a registration object
 * 
 * @param {Object} data - The registration data
 * @returns {Object} - The normalized registration data
 */
function normalizeRegistrationData(data) {
  const normalized = { ...data };

  if (data.nom) {
    normalized.nom = normalizeName(data.nom);
  }

  if (data.prenom) {
    normalized.prenom = normalizeName(data.prenom);
  }

  if (data.email) {
    normalized.email = normalizeEmail(data.email);
  }

  if (data.phone) {
    normalized.phone = normalizePhone(data.phone);
  }

  if (data.institution) {
    normalized.institution = data.institution.trim();
  }

  if (data.specialty) {
    normalized.specialty = data.specialty.trim();
  }

  if (data.fonction) {
    normalized.fonction = data.fonction.trim();
  }

  return normalized;
}

/**
 * Calculate similarity between two strings (Levenshtein distance)
 * Used for fuzzy matching of names
 * 
 * @param {string} str1 - First string
 * @param {string} str2 - Second string
 * @returns {number} - Similarity score (0 to 1, where 1 is identical)
 */
function calculateSimilarity(str1, str2) {
  if (!str1 || !str2) return 0;
  
  const s1 = str1.toLowerCase();
  const s2 = str2.toLowerCase();
  
  if (s1 === s2) return 1;

  const len1 = s1.length;
  const len2 = s2.length;
  
  const maxLen = Math.max(len1, len2);
  if (maxLen === 0) return 1;

  // Simple Levenshtein distance
  const matrix = [];
  
  for (let i = 0; i <= len1; i++) {
    matrix[i] = [i];
  }
  
  for (let j = 0; j <= len2; j++) {
    matrix[0][j] = j;
  }
  
  for (let i = 1; i <= len1; i++) {
    for (let j = 1; j <= len2; j++) {
      const cost = s1[i - 1] === s2[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,      // deletion
        matrix[i][j - 1] + 1,      // insertion
        matrix[i - 1][j - 1] + cost // substitution
      );
    }
  }
  
  const distance = matrix[len1][len2];
  return 1 - distance / maxLen;
}

/**
 * Check if two registrations are potential duplicates
 * 
 * @param {Object} reg1 - First registration
 * @param {Object} reg2 - Second registration
 * @returns {Object} - { isDuplicate: boolean, confidence: number, reasons: string[] }
 */
function checkDuplicate(reg1, reg2) {
  const reasons = [];
  let score = 0;
  let maxScore = 0;

  // Check exact email match (strongest indicator)
  if (reg1.email && reg2.email) {
    maxScore += 10;
    if (normalizeEmail(reg1.email) === normalizeEmail(reg2.email)) {
      score += 10;
      reasons.push('Email identique');
    }
  }

  // Check name similarity
  if (reg1.nom && reg2.nom && reg1.prenom && reg2.prenom) {
    maxScore += 8;
    const nomSimilarity = calculateSimilarity(
      normalizeName(reg1.nom),
      normalizeName(reg2.nom)
    );
    const prenomSimilarity = calculateSimilarity(
      normalizeName(reg1.prenom),
      normalizeName(reg2.prenom)
    );
    
    const nameScore = ((nomSimilarity + prenomSimilarity) / 2) * 8;
    score += nameScore;
    
    if (nomSimilarity > 0.8 && prenomSimilarity > 0.8) {
      reasons.push(`Nom et prénom similaires (${Math.round(nomSimilarity * 100)}% / ${Math.round(prenomSimilarity * 100)}%)`);
    }
  }

  // Check phone number (if available)
  if (reg1.phone && reg2.phone) {
    maxScore += 5;
    const phone1 = normalizePhone(reg1.phone);
    const phone2 = normalizePhone(reg2.phone);
    
    if (phone1 && phone2 && phone1 === phone2) {
      score += 5;
      reasons.push('Numéro de téléphone identique');
    }
  }

  // Check institution (weaker indicator)
  if (reg1.institution && reg2.institution) {
    maxScore += 2;
    const instSimilarity = calculateSimilarity(
      reg1.institution.toLowerCase(),
      reg2.institution.toLowerCase()
    );
    if (instSimilarity > 0.8) {
      score += instSimilarity * 2;
      reasons.push(`Institution similaire (${Math.round(instSimilarity * 100)}%)`);
    }
  }

  const confidence = maxScore > 0 ? score / maxScore : 0;
  const isDuplicate = confidence >= 0.7; // 70% threshold

  return {
    isDuplicate,
    confidence: Math.round(confidence * 100),
    reasons,
    details: {
      emailMatch: reg1.email && reg2.email && normalizeEmail(reg1.email) === normalizeEmail(reg2.email),
      namesSimilar: reg1.nom && reg2.nom && calculateSimilarity(reg1.nom, reg2.nom) > 0.8,
      phoneMatch: reg1.phone && reg2.phone && normalizePhone(reg1.phone) === normalizePhone(reg2.phone)
    }
  };
}

/**
 * Find potential duplicates in an array of registrations
 * 
 * @param {Array} registrations - Array of registration objects
 * @param {Object} newRegistration - New registration to check against existing ones
 * @returns {Array} - Array of potential duplicates with details
 */
function findDuplicates(registrations, newRegistration) {
  const duplicates = [];

  for (const existing of registrations) {
    const result = checkDuplicate(existing, newRegistration);
    
    if (result.isDuplicate) {
      duplicates.push({
        existingRegistration: existing,
        ...result
      });
    }
  }

  // Sort by confidence (highest first)
  duplicates.sort((a, b) => b.confidence - a.confidence);

  return duplicates;
}

/**
 * Get a summary of changes made during normalization
 * 
 * @param {Object} original - Original data
 * @param {Object} normalized - Normalized data
 * @returns {Array} - Array of changes
 */
function getChangeSummary(original, normalized) {
  const changes = [];

  const fields = ['nom', 'prenom', 'email', 'phone', 'institution', 'specialty', 'fonction'];

  for (const field of fields) {
    if (original[field] && normalized[field] && original[field] !== normalized[field]) {
      changes.push({
        field,
        before: original[field],
        after: normalized[field]
      });
    }
  }

  return changes;
}

/**
 * Common typo corrections for French names and words
 */
const typoCorrections = {
  // Common French name typos
  'mohammed': 'Mohamed',
  'mohamed': 'Mohamed',
  'mohamed ': 'Mohamed',
  'ahmed': 'Ahmed',
  'dr': 'Dr',
  'docteur': 'Docteur',
  'professeur': 'Professeur',
  'prof': 'Prof',
};

/**
 * Apply common typo corrections
 * 
 * @param {string} text - Text to correct
 * @returns {string} - Corrected text
 */
function correctCommonTypos(text) {
  if (!text) return text;
  
  let corrected = text;
  
  for (const [typo, correction] of Object.entries(typoCorrections)) {
    const regex = new RegExp(`\\b${typo}\\b`, 'gi');
    corrected = corrected.replace(regex, correction);
  }
  
  return corrected;
}

module.exports = {
  normalizeName,
  normalizeEmail,
  normalizePhone,
  normalizeRegistrationData,
  calculateSimilarity,
  checkDuplicate,
  findDuplicates,
  getChangeSummary,
  correctCommonTypos
};
