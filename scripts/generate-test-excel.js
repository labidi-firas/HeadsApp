const XLSX = require('xlsx');
const path = require('path');

/**
 * Generate test Excel file for import testing
 * Includes: normal data, unnormalized data, duplicates, edge cases
 */

const testData = [
  // Participant 1 - Normal, clean data
  {
    nom: 'Alami',
    prenom: 'Hassan',
    email: 'hassan.alami@hospital.ma',
    telephone: '+212612345678',
    specialite: 'Cardiologie',
    dateNaissance: '15/05/1975',
    carteIdentite: 'AB123456',
    ville: 'Casablanca',
    institution: 'CHU Ibn Rochd',
    fonction: 'Cardiologue',
  },
  
  // Participant 2 - Unnormalized data (spaces, uppercase)
  {
    nom: '  BENNANI  ',
    prenom: '  fatima  ',
    email: '  FATIMA.BENNANI@GMAIL.COM  ',
    telephone: ' 06 12 34 56 89 ',
    specialite: '  Neurologie  ',
    dateNaissance: '20/08/1980',
    carteIdentite: 'CD789012',
    ville: '  Rabat  ',
    institution: '  CHU Rabat  ',
    fonction: '  Neurologue  ',
  },
  
  // Participant 3 - Hyphenated names
  {
    nom: 'el-idrissi',
    prenom: 'jean-marie',
    email: 'jm.idrissi@clinic.ma',
    telephone: '+212661234567',
    specialite: 'Pédiatrie',
    dateNaissance: '10/12/1982',
    carteIdentite: 'EF345678',
    ville: 'Marrakech',
    institution: 'Clinique Al Amal',
    fonction: 'Pédiatre',
  },
  
  // Participant 4 - DUPLICATE of Participant 2 (different formatting)
  {
    nom: 'Bennani',
    prenom: 'Fatima',
    email: 'fatima.bennani@gmail.com',
    telephone: '+212612345689',
    specialite: 'Neurologie',
    dateNaissance: '20/08/1980',
    carteIdentite: 'CD789012',
    ville: 'Rabat',
    institution: 'CHU Rabat',
    fonction: 'Neurologue',
  },
  
  // Participant 5 - Special characters
  {
    nom: "O'Brien",
    prenom: 'Sarah',
    email: 'sarah.obrien@clinic.ma',
    telephone: '0612345670',
    specialite: 'Chirurgie Générale',
    dateNaissance: '05/03/1978',
    carteIdentite: 'GH901234',
    ville: 'Tanger',
    institution: 'Clinique Tanger',
    fonction: 'Chirurgien',
  },
  
  // Participant 6 - All caps with extra spaces
  {
    nom: '  ZAHIRI  ',
    prenom: '  MOHAMMED  ',
    email: '  MOHAMMED.ZAHIRI@HOSPITAL.MA  ',
    telephone: ' +212 6 12 34 56 71 ',
    specialite: '  DERMATOLOGIE  ',
    dateNaissance: '25/11/1985',
    carteIdentite: 'IJ567890',
    ville: '  Fès  ',
    institution: '  CHU HASSAN II  ',
    fonction: '  DERMATOLOGUE  ',
  },
  
  // Participant 7 - Similar name to Participant 1 (potential duplicate)
  {
    nom: 'Alami',
    prenom: 'Hasan',
    email: 'hasan.alami@hospital.ma',
    telephone: '+212612345679',
    specialite: 'Cardiologie',
    dateNaissance: '16/05/1975',
    carteIdentite: 'AB123457',
    ville: 'Casablanca',
    institution: 'CHU Ibn Rochd',
    fonction: 'Cardiologue',
  },
  
  // Participant 8 - Mixed case
  {
    nom: 'BeNaLi',
    prenom: 'KaRiM',
    email: 'KaRiM.BeNaLi@HoSpItAl.Ma',
    telephone: '06-12-34-56-72',
    specialite: 'Radiologie',
    dateNaissance: '12/07/1988',
    carteIdentite: 'KL123456',
    ville: 'Agadir',
    institution: 'CHU Agadir',
    fonction: 'Radiologue',
  },
  
  // Participant 9 - Phone with dots
  {
    nom: 'Tazi',
    prenom: 'Amina',
    email: 'amina.tazi@clinic.ma',
    telephone: '06.12.34.56.73',
    specialite: 'Gynécologie',
    dateNaissance: '30/09/1983',
    carteIdentite: 'MN789012',
    ville: 'Kenitra',
    institution: 'Clinique Kenitra',
    fonction: 'Gynécologue',
  },
  
  // Participant 10 - International format phone
  {
    nom: 'Mansouri',
    prenom: 'Youssef',
    email: 'y.mansouri@hospital.ma',
    telephone: '00212612345674',
    specialite: 'Anesthésie',
    dateNaissance: '18/04/1979',
    carteIdentite: 'OP345678',
    ville: 'Meknès',
    institution: 'CHU Meknès',
    fonction: 'Anesthésiste',
  },
  
  // Participant 11 - EXACT DUPLICATE of Participant 1
  {
    nom: 'Alami',
    prenom: 'Hassan',
    email: 'hassan.alami@hospital.ma',
    telephone: '+212612345678',
    specialite: 'Cardiologie',
    dateNaissance: '15/05/1975',
    carteIdentite: 'AB123456',
    ville: 'Casablanca',
    institution: 'CHU Ibn Rochd',
    fonction: 'Cardiologue',
  },
  
  // Participant 12 - Compound first name
  {
    nom: 'Senhaji',
    prenom: 'Marie-Claire',
    email: 'mc.senhaji@clinic.ma',
    telephone: '+212612345675',
    specialite: 'Psychiatrie',
    dateNaissance: '22/06/1981',
    carteIdentite: 'QR901234',
    ville: 'Oujda',
    institution: 'Clinique Oujda',
    fonction: 'Psychiatre',
  },
  
  // Participant 13 - Mixed formatting issues
  {
    nom: '  el-AMRANI ',
    prenom: ' sara  ',
    email: ' SARA.AMRANI@GMAIL.COM ',
    telephone: ' (06) 12.34.56.76 ',
    specialite: ' Ophtalmologie ',
    dateNaissance: '08/01/1986',
    carteIdentite: 'ST567890',
    ville: ' Tétouan ',
    institution: ' Clinique des Yeux ',
    fonction: ' Ophtalmologue ',
  },
  
  // Participant 14 - Very long institution name
  {
    nom: 'Lahlou',
    prenom: 'Ahmed',
    email: 'ahmed.lahlou@hospital.ma',
    telephone: '+212612345677',
    specialite: 'Oncologie',
    dateNaissance: '14/02/1977',
    carteIdentite: 'UV123456',
    ville: 'Casablanca',
    institution: 'Centre Hospitalier Universitaire Ibn Rochd - Service Oncologie',
    fonction: 'Oncologue',
  },
  
  // Participant 15 - Minimal data (optional fields empty)
  {
    nom: 'Berrada',
    prenom: 'Nadia',
    email: 'nadia.berrada@clinic.ma',
    telephone: '+212612345690',
    specialite: 'Médecine Générale',
    dateNaissance: '28/11/1990',
    carteIdentite: 'WX789012',
    ville: '',
    institution: '',
    fonction: '',
  },
];

// Create workbook
const wb = XLSX.utils.book_new();

// Create worksheet from data
const ws = XLSX.utils.json_to_sheet(testData);

// Set column widths
ws['!cols'] = [
  { wch: 20 }, // nom
  { wch: 20 }, // prenom
  { wch: 35 }, // email
  { wch: 20 }, // telephone
  { wch: 25 }, // specialite
  { wch: 15 }, // dateNaissance
  { wch: 15 }, // carteIdentite
  { wch: 15 }, // ville
  { wch: 45 }, // institution
  { wch: 25 }, // fonction
];

// Add worksheet to workbook
XLSX.utils.book_append_sheet(wb, ws, 'Participants');

// Add a README sheet
const readmeData = [
  { 
    'Description': 'Ce fichier contient des données de test pour l\'import',
    'Détails': ''
  },
  { 
    'Description': '',
    'Détails': ''
  },
  { 
    'Description': 'Contenu du fichier:',
    'Détails': ''
  },
  { 
    'Description': '✓ Participant 1',
    'Détails': 'Données normales et propres'
  },
  { 
    'Description': '✓ Participant 2',
    'Détails': 'Données non normalisées (espaces, majuscules)'
  },
  { 
    'Description': '✓ Participant 3',
    'Détails': 'Noms composés (trait d\'union)'
  },
  { 
    'Description': '✓ Participant 4',
    'Détails': 'DOUBLON du participant 2 (même email)'
  },
  { 
    'Description': '✓ Participant 5',
    'Détails': 'Caractères spéciaux (O\'Brien)'
  },
  { 
    'Description': '✓ Participant 6',
    'Détails': 'Tout en majuscules avec espaces'
  },
  { 
    'Description': '✓ Participant 7',
    'Détails': 'Nom similaire au participant 1'
  },
  { 
    'Description': '✓ Participant 8',
    'Détails': 'Casse mixte'
  },
  { 
    'Description': '✓ Participant 9',
    'Détails': 'Téléphone avec points'
  },
  { 
    'Description': '✓ Participant 10',
    'Détails': 'Format international 00212'
  },
  { 
    'Description': '✓ Participant 11',
    'Détails': 'DOUBLON EXACT du participant 1'
  },
  { 
    'Description': '✓ Participant 12',
    'Détails': 'Prénom composé (Marie-Claire)'
  },
  { 
    'Description': '✓ Participant 13',
    'Détails': 'Multiples problèmes de formatage'
  },
  { 
    'Description': '✓ Participant 14',
    'Détails': 'Nom d\'institution très long'
  },
  { 
    'Description': '✓ Participant 15',
    'Détails': 'Données minimales (champs optionnels vides)'
  },
  { 
    'Description': '',
    'Détails': ''
  },
  { 
    'Description': 'Résultats attendus:',
    'Détails': ''
  },
  { 
    'Description': '- Total',
    'Détails': '15 participants'
  },
  { 
    'Description': '- Doublons détectés',
    'Détails': '2 (participants 4 et 11)'
  },
  { 
    'Description': '- À créer',
    'Détails': '13 participants uniques'
  },
  { 
    'Description': '- Normalisations',
    'Détails': '~10 participants nécessitent des corrections'
  },
];

const wsReadme = XLSX.utils.json_to_sheet(readmeData);
wsReadme['!cols'] = [{ wch: 30 }, { wch: 50 }];
XLSX.utils.book_append_sheet(wb, wsReadme, 'README');

// Write file
const outputPath = path.join(__dirname, '..', 'test_import_participants.xlsx');
XLSX.writeFile(wb, outputPath);

console.log('✅ Fichier Excel de test créé avec succès!');
console.log('📁 Emplacement:', outputPath);
console.log('');
console.log('📊 Contenu:');
console.log('   - 15 participants de test');
console.log('   - 2 doublons exacts (participants 4 et 11)');
console.log('   - 10+ participants avec données non normalisées');
console.log('   - Cas limites: noms composés, caractères spéciaux, etc.');
console.log('');
console.log('🧪 Pour tester:');
console.log('   1. Connectez-vous comme admin ou laboratoire');
console.log('   2. Allez sur http://localhost:8080/import?eventId=<eventId>');
console.log('   3. Sélectionnez ce fichier Excel');
console.log('   4. Vérifiez que les doublons sont détectés');
console.log('   5. Vérifiez les normalisations dans la réponse');
