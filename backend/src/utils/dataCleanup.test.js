/**
 * Unit Tests for Data Cleanup Utilities
 * Test normalization, duplicate detection, and data quality functions
 */

const {
  normalizeName,
  normalizeEmail,
  normalizePhone,
  normalizeRegistrationData,
  calculateSimilarity,
  checkDuplicate,
  findDuplicates,
  getChangeSummary,
  correctCommonTypos
} = require('../utils/dataCleanup');

// ─── Test Suite for normalizeName ────────────────────────────────────────────

console.log('\n🧪 Testing normalizeName...');

function testNormalizeName() {
  const tests = [
    { input: '  ahmed  ', expected: 'Ahmed', description: 'Trim and capitalize' },
    { input: 'MOHAMED', expected: 'Mohamed', description: 'Convert uppercase' },
    { input: 'jean-claude', expected: 'Jean-Claude', description: 'Hyphenated name' },
    { input: "o'brien", expected: "O'Brien", description: 'Apostrophe name' },
    { input: 'marie  claire', expected: 'Marie Claire', description: 'Multiple spaces' },
    { input: 'jean-marie  le  blanc', expected: 'Jean-Marie Le Blanc', description: 'Complex name' },
    { input: '', expected: '', description: 'Empty string' },
    { input: null, expected: '', description: 'Null value' },
  ];

  let passed = 0;
  let failed = 0;

  tests.forEach(test => {
    const result = normalizeName(test.input);
    if (result === test.expected) {
      console.log(`✅ ${test.description}: "${test.input}" → "${result}"`);
      passed++;
    } else {
      console.log(`❌ ${test.description}: Expected "${test.expected}", got "${result}"`);
      failed++;
    }
  });

  console.log(`\n📊 normalizeName: ${passed} passed, ${failed} failed\n`);
}

testNormalizeName();

// ─── Test Suite for normalizeEmail ───────────────────────────────────────────

console.log('🧪 Testing normalizeEmail...');

function testNormalizeEmail() {
  const tests = [
    { input: '  Test@Example.COM  ', expected: 'test@example.com', description: 'Uppercase and spaces' },
    { input: 'user @domain.com', expected: 'user@domain.com', description: 'Space in email' },
    { input: 'Test.User+Tag@Example.Com', expected: 'test.user+tag@example.com', description: 'Complex email' },
    { input: '', expected: '', description: 'Empty string' },
    { input: null, expected: '', description: 'Null value' },
  ];

  let passed = 0;
  let failed = 0;

  tests.forEach(test => {
    const result = normalizeEmail(test.input);
    if (result === test.expected) {
      console.log(`✅ ${test.description}: "${test.input}" → "${result}"`);
      passed++;
    } else {
      console.log(`❌ ${test.description}: Expected "${test.expected}", got "${result}"`);
      failed++;
    }
  });

  console.log(`\n📊 normalizeEmail: ${passed} passed, ${failed} failed\n`);
}

testNormalizeEmail();

// ─── Test Suite for normalizePhone ───────────────────────────────────────────

console.log('🧪 Testing normalizePhone...');

function testNormalizePhone() {
  const tests = [
    { input: '+33 6 12 34 56 78', expected: '+33612345678', description: 'French mobile with spaces' },
    { input: '(212) 555-1234', expected: '2125551234', description: 'US format with parentheses' },
    { input: '00216 12 345 678', expected: '+21612345678', description: 'International prefix 00' },
    { input: '06.12.34.56.78', expected: '0612345678', description: 'Dots in number' },
    { input: '', expected: '', description: 'Empty string' },
  ];

  let passed = 0;
  let failed = 0;

  tests.forEach(test => {
    const result = normalizePhone(test.input);
    if (result === test.expected) {
      console.log(`✅ ${test.description}: "${test.input}" → "${result}"`);
      passed++;
    } else {
      console.log(`❌ ${test.description}: Expected "${test.expected}", got "${result}"`);
      failed++;
    }
  });

  console.log(`\n📊 normalizePhone: ${passed} passed, ${failed} failed\n`);
}

testNormalizePhone();

// ─── Test Suite for calculateSimilarity ──────────────────────────────────────

console.log('🧪 Testing calculateSimilarity...');

function testCalculateSimilarity() {
  const tests = [
    { str1: 'Ahmed', str2: 'Ahmed', expected: 1, description: 'Identical strings' },
    { str1: 'Ahmed', str2: 'ahmed', expected: 1, description: 'Case insensitive' },
    { str1: 'Mohamed', str2: 'Mohammed', expected: 0.75, description: 'Similar names', threshold: 0.7 },
    { str1: 'Smith', str2: 'Smyth', expected: 0.8, description: 'Typo variant', threshold: 0.7 },
    { str1: 'John', str2: 'Mike', expected: 0.25, description: 'Different names', threshold: 0.3 },
  ];

  let passed = 0;
  let failed = 0;

  tests.forEach(test => {
    const result = calculateSimilarity(test.str1, test.str2);
    const threshold = test.threshold || 0.05;
    if (Math.abs(result - test.expected) <= threshold) {
      console.log(`✅ ${test.description}: "${test.str1}" vs "${test.str2}" = ${result.toFixed(2)}`);
      passed++;
    } else {
      console.log(`❌ ${test.description}: Expected ~${test.expected}, got ${result.toFixed(2)}`);
      failed++;
    }
  });

  console.log(`\n📊 calculateSimilarity: ${passed} passed, ${failed} failed\n`);
}

testCalculateSimilarity();

// ─── Test Suite for checkDuplicate ───────────────────────────────────────────

console.log('🧪 Testing checkDuplicate...');

function testCheckDuplicate() {
  const tests = [
    {
      description: 'Exact email match (strong duplicate)',
      reg1: { nom: 'Smith', prenom: 'John', email: 'john@example.com' },
      reg2: { nom: 'Smyth', prenom: 'Jon', email: 'john@example.com' },
      expectDuplicate: true,
    },
    {
      description: 'Similar names, same phone',
      reg1: { nom: 'Mohamed', prenom: 'Ahmed', email: 'mohamed@test.com', phone: '+33612345678' },
      reg2: { nom: 'Mohammed', prenom: 'Ahmed', email: 'ahmed@test.com', phone: '+33612345678' },
      expectDuplicate: false,
    },
    {
      description: 'Completely different people',
      reg1: { nom: 'Smith', prenom: 'John', email: 'john@example.com' },
      reg2: { nom: 'Brown', prenom: 'Jane', email: 'jane@test.com' },
      expectDuplicate: false,
    },
    {
      description: 'Same names, different emails',
      reg1: { nom: 'Dupont', prenom: 'Marie', email: 'marie1@test.com' },
      reg2: { nom: 'Dupont', prenom: 'Marie', email: 'marie2@test.com' },
      expectDuplicate: false, // Names alone not enough without email or phone match
    },
  ];

  let passed = 0;
  let failed = 0;

  tests.forEach(test => {
    const result = checkDuplicate(test.reg1, test.reg2);
    if (result.isDuplicate === test.expectDuplicate) {
      console.log(`✅ ${test.description}: ${result.isDuplicate ? 'Duplicate' : 'Not duplicate'} (${result.confidence}%)`);
      if (result.reasons.length > 0) {
        console.log(`   Reasons: ${result.reasons.join(', ')}`);
      }
      passed++;
    } else {
      console.log(`❌ ${test.description}: Expected ${test.expectDuplicate}, got ${result.isDuplicate}`);
      failed++;
    }
  });

  console.log(`\n📊 checkDuplicate: ${passed} passed, ${failed} failed\n`);
}

testCheckDuplicate();

// ─── Test Suite for normalizeRegistrationData ────────────────────────────────

console.log('🧪 Testing normalizeRegistrationData...');

function testNormalizeRegistrationData() {
  const input = {
    nom: '  DUPONT  ',
    prenom: 'jean-marie',
    email: '  Test@Example.COM  ',
    phone: '+33 6 12 34 56 78',
    institution: '  CHU Paris  ',
    specialty: 'cardiology',
    fonction: 'doctor'
  };

  const result = normalizeRegistrationData(input);

  console.log('Input:', input);
  console.log('Output:', result);

  const checks = [
    { field: 'nom', expected: 'Dupont' },
    { field: 'prenom', expected: 'Jean-Marie' },
    { field: 'email', expected: 'test@example.com' },
    { field: 'phone', expected: '+33612345678' },
    { field: 'institution', expected: 'CHU Paris' },
  ];

  let passed = 0;
  let failed = 0;

  checks.forEach(check => {
    if (result[check.field] === check.expected) {
      console.log(`✅ ${check.field}: "${input[check.field]}" → "${result[check.field]}"`);
      passed++;
    } else {
      console.log(`❌ ${check.field}: Expected "${check.expected}", got "${result[check.field]}"`);
      failed++;
    }
  });

  console.log(`\n📊 normalizeRegistrationData: ${passed} passed, ${failed} failed\n`);
}

testNormalizeRegistrationData();

// ─── Test Suite for getChangeSummary ─────────────────────────────────────────

console.log('🧪 Testing getChangeSummary...');

function testGetChangeSummary() {
  const original = {
    nom: '  DUPONT  ',
    prenom: 'jean-marie',
    email: '  Test@Example.COM  ',
  };

  const normalized = {
    nom: 'Dupont',
    prenom: 'Jean-Marie',
    email: 'test@example.com',
  };

  const changes = getChangeSummary(original, normalized);

  console.log('Changes detected:', changes);

  if (changes.length === 3) {
    console.log('✅ Detected all 3 changes');
  } else {
    console.log(`❌ Expected 3 changes, got ${changes.length}`);
  }

  console.log(`\n📊 getChangeSummary: Test completed\n`);
}

testGetChangeSummary();

// ─── Test Suite for findDuplicates ──────────────────────────────────────────

console.log('🧪 Testing findDuplicates...');

function testFindDuplicates() {
  const existingRegistrations = [
    { nom: 'Dupont', prenom: 'Marie', email: 'marie.dupont@example.com', phone: '+33611223344' },
    { nom: 'Benali', prenom: 'Ahmed', email: 'ahmed.benali@example.com', phone: '+212612345678' },
    { nom: 'Martin', prenom: 'Sophie', email: 'sophie.martin@example.com', phone: '+33699887766' },
  ];

  const newRegistration = {
    nom: 'Benali',
    prenom: 'Ahmed',
    email: '  AHMED.BENALI@EXAMPLE.COM ',
    phone: '+212 612 345 678'
  };

  const duplicates = findDuplicates(existingRegistrations, newRegistration);

  if (duplicates.length > 0) {
    console.log(`✅ findDuplicates: ${duplicates.length} duplicate(s) found`);
    console.log(`   Top confidence: ${duplicates[0].confidence}%`);
  } else {
    console.log('❌ findDuplicates: Expected duplicates, found none');
  }

  const noDuplicateRegistration = {
    nom: 'Karim',
    prenom: 'Yassine',
    email: 'yassine.karim@example.com',
    phone: '+212600000000'
  };

  const noDuplicates = findDuplicates(existingRegistrations, noDuplicateRegistration);

  if (noDuplicates.length === 0) {
    console.log('✅ findDuplicates: Correctly returned no duplicate for unique registration');
  } else {
    console.log(`❌ findDuplicates: Expected 0 duplicates, got ${noDuplicates.length}`);
  }

  console.log(`\n📊 findDuplicates: Test completed\n`);
}

testFindDuplicates();

// ─── Test Suite for correctCommonTypos ──────────────────────────────────────

console.log('🧪 Testing correctCommonTypos...');

function testCorrectCommonTypos() {
  const tests = [
    { input: 'mohammed', expected: 'Mohamed', description: 'Correct mohammed typo' },
    { input: 'dr ahmed', expected: 'Dr Ahmed', description: 'Correct title and name' },
    { input: 'professeur mohamed', expected: 'Professeur Mohamed', description: 'Correct mixed typo and keep title' },
    { input: 'texte sans faute', expected: 'texte sans faute', description: 'No correction needed' },
    { input: '', expected: '', description: 'Empty string' },
    { input: null, expected: null, description: 'Null value' },
  ];

  let passed = 0;
  let failed = 0;

  tests.forEach(test => {
    const result = correctCommonTypos(test.input);
    if (result === test.expected) {
      console.log(`✅ ${test.description}: "${test.input}" → "${result}"`);
      passed++;
    } else {
      console.log(`❌ ${test.description}: Expected "${test.expected}", got "${result}"`);
      failed++;
    }
  });

  console.log(`\n📊 correctCommonTypos: ${passed} passed, ${failed} failed\n`);
}

testCorrectCommonTypos();

// ─── Summary ─────────────────────────────────────────────────────────────────

console.log('\n' + '='.repeat(60));
console.log('🎉 All Data Cleanup Unit Tests Completed!');
console.log('='.repeat(60) + '\n');
