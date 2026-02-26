const XLSX = require('xlsx');
const path = require('path');

// Sample participant data
const participants = [
  ['nom', 'prenom', 'email', 'specialite'],
  ['Dupont', 'Jean', 'jean.dupont@example.com', 'Cardiology'],
  ['Martin', 'Marie', 'marie.martin@example.com', 'Neurology'],
  ['Benali', 'Ahmed', 'ahmed.benali@example.com', 'Pediatrics'],
  ['Trabelsi', 'Fatma', 'fatma.trabelsi@example.com', 'Dermatology'],
  ['Gharbi', 'Mohamed', 'mohamed.gharbi@example.com', 'Orthopedics'],
  ['Sassi', 'Leila', 'leila.sassi@example.com', 'Gynecology'],
  ['Kacem', 'Sami', 'sami.kacem@example.com', 'Radiology'],
  ['Bouazizi', 'Nadia', 'nadia.bouazizi@example.com', 'Oncology'],
  ['Hamdi', 'Khaled', 'khaled.hamdi@example.com', 'Psychiatry'],
  ['Jebali', 'Ines', 'ines.jebali@example.com', 'Ophthalmology'],
  ['Mezghani', 'Youssef', 'youssef.mezghani@example.com', 'Urology'],
  ['Sellami', 'Rania', 'rania.sellami@example.com', 'Endocrinology'],
  ['Khelifi', 'Tarek', 'tarek.khelifi@example.com', 'Gastroenterology'],
  ['Abdelli', 'Sonia', 'sonia.abdelli@example.com', 'Rheumatology'],
  ['Chaabane', 'Mehdi', 'mehdi.chaabane@example.com', 'Anesthesiology'],
];

// Create workbook
const ws = XLSX.utils.aoa_to_sheet(participants);
const wb = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb, ws, 'Participants');

// Set column widths
ws['!cols'] = [
  { wch: 15 }, // nom
  { wch: 15 }, // prenom
  { wch: 30 }, // email
  { wch: 20 }, // specialite
];

// Save file to Desktop
const desktopPath = path.join(require('os').homedir(), 'Desktop');
const filePath = path.join(desktopPath, 'test_participants_import.xlsx');

XLSX.writeFile(wb, filePath);

console.log(`✅ Test file created successfully!`);
console.log(`📁 Location: ${filePath}`);
console.log(`📊 Contains ${participants.length - 1} sample participants`);
