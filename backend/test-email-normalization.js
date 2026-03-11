/**
 * Quick test to debug email normalization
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
    .replace(/\s+/g, ''); // Remove any spaces
}

// Test cases from the Excel file
const testEmails = [
  '  FATIMA.BENNANI@GMAIL.COM  ',  // Row 2
  '  MOHAMMED.ZAHIRI@HOSPITAL.MA  ',  // Row 6
  ' SARA.AMRANI@GMAIL.COM ',  // Row 13
];

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

console.log('📧 Testing Email Normalization:\n');

testEmails.forEach((email, index) => {
  const normalized = normalizeEmail(email);
  const isValid = emailRegex.test(normalized);
  
  console.log(`Test ${index + 1}:`);
  console.log(`  Original: "${email}"`);
  console.log(`  Normalized: "${normalized}"`);
  console.log(`  Valid: ${isValid ? '✅' : '❌'}`);
  console.log(`  Length: ${normalized.length}`);
  console.log(`  Has spaces: ${normalized.includes(' ') ? '❌ YES' : '✅ NO'}`);
  console.log('');
});
