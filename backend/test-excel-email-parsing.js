/**
 * Test Excel email parsing to debug validation issues
 */

const XLSX = require('xlsx');
const path = require('path');

// Read the test Excel file
const filePath = path.join(__dirname, '..', 'test_import_participants.xlsx');

try {
  const workbook = XLSX.readFile(filePath);
  const firstSheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[firstSheetName];
  
  // Convert to JSON like the frontend does
  const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
  
  // Get problematic rows: 2, 6, 13 (0-indexed: 1, 5, 12 after header)
  const headers = jsonData[0];
  const emailIndex = headers.indexOf('email');
  
  console.log('📧 Testing Email Parsing from Excel:\n');
  console.log('Email column index:', emailIndex);
  console.log('');
  
  [1, 5, 12].forEach((rowIndex, i) => {
    const actualRow = rowIndex + 1; // Display row number (1-indexed)
    const row = jsonData[rowIndex + 1]; // +1 because row 0 is headers
    
    if (!row) {
      console.log(`Row ${actualRow}: NOT FOUND`);
      return;
    }
    
    const emailValue = row[emailIndex];
    const emailType = typeof emailValue;
    const emailString = String(emailValue);
    
    console.log(`Row ${actualRow}:`);
    console.log(`  Raw value: [${JSON.stringify(emailValue)}]`);
    console.log(`  Type: ${emailType}`);
    console.log(`  String version: "${emailString}"`);
    console.log(`  Length: ${emailString.length}`);
    console.log(`  Char codes: ${[...emailString].map(c => c.charCodeAt(0)).join(', ')}`);
    console.log(`  Has leading spaces: ${emailString !== emailString.trimStart()}`);
    console.log(`  Has trailing spaces: ${emailString !== emailString.trimEnd()}`);
    console.log(`  Trimmed: "${emailString.trim()}"`);
    console.log(`  After normalize: "${emailString.trim().toLowerCase().replace(/\s+/g, '')}"`);
    
    // Test regex
    const normalized = emailString.trim().toLowerCase().replace(/\s+/g, '').replace(/[\u200B-\u200D\uFEFF]/g, '');
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const isValid = emailRegex.test(normalized);
    
    console.log(`  Valid: ${isValid ? '✅' : '❌'}`);
    console.log('');
  });
  
} catch (error) {
  console.error('Error reading Excel:', error.message);
  console.log('\n⚠️  Excel file not found. Please generate it first:');
  console.log('   node scripts/generate-test-excel.js');
}
