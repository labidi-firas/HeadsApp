const assert = require('assert');

const {
  normalizeRegistrationData,
  getChangeSummary,
  findDuplicates,
} = require('./dataCleanup');

function validateNormalizedParticipant(participant, rowNumber) {
  const errors = [];

  if (!participant.nom || !participant.nom.trim()) errors.push(`Row ${rowNumber}: Missing nom`);
  if (!participant.prenom || !participant.prenom.trim()) errors.push(`Row ${rowNumber}: Missing prenom`);
  if (!participant.email || !participant.email.trim()) errors.push(`Row ${rowNumber}: Missing email`);
  if (!participant.specialty || !String(participant.specialty).trim()) {
    errors.push(`Row ${rowNumber}: Missing specialty`);
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (participant.email && !emailRegex.test(participant.email)) {
    errors.push(`Row ${rowNumber}: Invalid email format`);
  }

  return errors;
}

function runCleanupPipeline(rawParticipants, existingRegistrations = []) {
  const report = {
    accepted: [],
    duplicates: [],
    errors: [],
    changes: [],
  };

  const normalizedExisting = existingRegistrations.map((item) => normalizeRegistrationData(item));
  const acceptedPool = [...normalizedExisting];

  rawParticipants.forEach((raw, idx) => {
    const rowNumber = idx + 2;

    const normalized = normalizeRegistrationData({
      ...raw,
      nom: raw.nom != null ? String(raw.nom) : raw.nom,
      prenom: raw.prenom != null ? String(raw.prenom) : raw.prenom,
      email: raw.email != null ? String(raw.email) : raw.email,
      phone: raw.phone != null ? String(raw.phone) : raw.phone,
      specialty: raw.specialty != null ? String(raw.specialty) : raw.specialty,
    });

    report.changes.push({
      row: rowNumber,
      changes: getChangeSummary(raw, normalized),
    });

    const validationErrors = validateNormalizedParticipant(normalized, rowNumber);
    if (validationErrors.length > 0) {
      report.errors.push(...validationErrors);
      return;
    }

    const duplicates = findDuplicates(acceptedPool, normalized);
    if (duplicates.length > 0) {
      report.duplicates.push({
        row: rowNumber,
        participant: normalized,
        matches: duplicates,
      });
      return;
    }

    report.accepted.push(normalized);
    acceptedPool.push(normalized);
  });

  return report;
}

function testPipelineWithMixedRows() {
  const existing = [
    {
      nom: 'Benali',
      prenom: 'Ahmed',
      email: 'ahmed.benali@example.com',
      phone: '+212612345678',
      specialty: 'Cardiology',
    },
  ];

  const imported = [
    {
      nom: '  DUPONT  ',
      prenom: 'jean-marie',
      email: '  JEAN.DUPONT@EXAMPLE.COM ',
      phone: '06 12 34 56 78',
      specialty: 'Oncology',
    },
    {
      nom: 'Bad',
      prenom: 'Email',
      email: 'bad @ email',
      phone: '+33123456789',
      specialty: 'Neurology',
    },
    {
      nom: 'Benali',
      prenom: 'Ahmed',
      email: ' AHMED.BENALI@EXAMPLE.COM ',
      phone: '+212 612 345 678',
      specialty: 'Cardiology',
    },
  ];

  const result = runCleanupPipeline(imported, existing);

  assert.strictEqual(result.accepted.length, 1, 'Expected 1 accepted row');
  assert.strictEqual(result.errors.length, 1, 'Expected 1 validation error');
  assert.strictEqual(result.duplicates.length, 1, 'Expected 1 duplicate row');

  const accepted = result.accepted[0];
  assert.strictEqual(accepted.nom, 'Dupont');
  assert.strictEqual(accepted.prenom, 'Jean-Marie');
  assert.strictEqual(accepted.email, 'jean.dupont@example.com');

  const invalidEmailError = result.errors.find((e) => e.includes('Invalid email format'));
  assert.ok(invalidEmailError, 'Expected invalid email format error');

  assert.ok(result.duplicates[0].matches[0].isDuplicate, 'Expected duplicate match');
}

function testInBatchDuplicateDetection() {
  const imported = [
    {
      nom: 'Martin',
      prenom: 'Sophie',
      email: 'sophie.martin@example.com',
      phone: '+33699887766',
      specialty: 'Dermatology',
    },
    {
      nom: 'MARTIN',
      prenom: 'Sophie',
      email: ' SOPHIE.MARTIN@EXAMPLE.COM ',
      phone: '+33 6 99 88 77 66',
      specialty: 'Dermatology',
    },
  ];

  const result = runCleanupPipeline(imported, []);

  assert.strictEqual(result.accepted.length, 1, 'Expected first row accepted');
  assert.strictEqual(result.duplicates.length, 1, 'Expected second row detected as duplicate');
  assert.strictEqual(result.errors.length, 0, 'Expected no validation error');
}

function testChangeSummaryProduced() {
  const imported = [
    {
      nom: '  EL AMRANI ',
      prenom: 'fatima-zahra',
      email: ' FATIMA@GMAIL.COM ',
      phone: '(212) 612-345-678',
      specialty: 'General Medicine',
    },
  ];

  const result = runCleanupPipeline(imported, []);

  assert.strictEqual(result.changes.length, 1, 'Expected one row of change summary');
  assert.ok(result.changes[0].changes.length >= 3, 'Expected multiple field changes');
}

function runAll() {
  console.log('\n🧪 Running integration tests for cleanup pipeline...');

  testPipelineWithMixedRows();
  console.log('✅ testPipelineWithMixedRows passed');

  testInBatchDuplicateDetection();
  console.log('✅ testInBatchDuplicateDetection passed');

  testChangeSummaryProduced();
  console.log('✅ testChangeSummaryProduced passed');

  console.log('\n🎉 Cleanup pipeline integration tests: ALL PASSED\n');
}

runAll();
