const XLSX = require('xlsx');

// Sample data with multiple columns
const data = [
  {
    "nom": "Dupont",
    "prenom": "Jean",
    "email": "jean.dupont@email.com",
    "specialite": "Cardiology",
    "telephone": "+216 20 123 456",
    "date_naissance": "01/05/1980",
    "ville": "Tunis",
    "code_postal": "1000",
    "adresse": "123 Avenue Habib Bourguiba",
    "institution": "Hospital Central",
    "fonction": "Consultant",
    "notes": "Expert en cardiologie interventionnelle"
  },
  {
    "nom": "Martin",
    "prenom": "Sophie",
    "email": "sophie.martin@email.com",
    "specialite": "Dermatology",
    "telephone": "+216 22 234 567",
    "date_naissance": "15/08/1985",
    "ville": "Sfax",
    "code_postal": "3000",
    "adresse": "45 Rue de la République",
    "institution": "Clinique Privée",
    "fonction": "Resident",
    "notes": "Spécialiste en dermatologie esthétique"
  },
  {
    "nom": "Bernard",
    "prenom": "Pierre",
    "email": "pierre.bernard@email.com",
    "specialite": "General Surgery",
    "telephone": "+216 21 345 678",
    "date_naissance": "22/03/1978",
    "ville": "Sousse",
    "code_postal": "4000",
    "adresse": "78 Boulevard 7 Novembre",
    "institution": "CHU Farhat Hached",
    "fonction": "Senior Surgeon",
    "notes": "20 ans d'expérience"
  },
  {
    "nom": "Dubois",
    "prenom": "Marie",
    "email": "marie.dubois@email.com",
    "specialite": "Pediatrics",
    "telephone": "+216 23 456 789",
    "date_naissance": "10/12/1990",
    "ville": "Monastir",
    "code_postal": "5000",
    "adresse": "12 Avenue de la Liberté",
    "institution": "Hospital Universitaire",
    "fonction": "Junior Doctor",
    "notes": "Pédiatrie générale"
  },
  {
    "nom": "Laurent",
    "prenom": "Thomas",
    "email": "thomas.laurent@email.com",
    "specialite": "Neurology",
    "telephone": "+216 24 567 890",
    "date_naissance": "05/07/1982",
    "ville": "Nabeul",
    "code_postal": "8000",
    "adresse": "34 Rue des Jasmins",
    "institution": "Polyclinique",
    "fonction": "Neurologist",
    "notes": "Spécialiste en neurologie clinique"
  },
  {
    "nom": "Petit",
    "prenom": "Alice",
    "email": "alice.petit@email.com",
    "specialite": "Orthopedics",
    "telephone": "+216 25 678 901",
    "date_naissance": "18/09/1987",
    "ville": "Bizerte",
    "code_postal": "7000",
    "adresse": "56 Avenue Taieb Mhiri",
    "institution": "Centre Médical",
    "fonction": "Orthopedic Surgeon",
    "notes": "Chirurgie orthopédique et traumatologie"
  },
  {
    "nom": "Robert",
    "prenom": "Lucas",
    "email": "lucas.robert@email.com",
    "specialite": "Ophthalmology",
    "telephone": "+216 26 789 012",
    "date_naissance": "30/11/1983",
    "ville": "Kairouan",
    "code_postal": "3100",
    "adresse": "89 Rue Ali Belhouane",
    "institution": "Cabinet Privé",
    "fonction": "Ophthalmologist",
    "notes": "Ophtalmologie et chirurgie réfractive"
  },
  {
    "nom": "Moreau",
    "prenom": "Emma",
    "email": "emma.moreau@email.com",
    "specialite": "Psychiatry",
    "telephone": "+216 27 890 123",
    "date_naissance": "14/04/1992",
    "ville": "Gabès",
    "code_postal": "6000",
    "adresse": "23 Avenue du 20 Mars",
    "institution": "Hôpital Régional",
    "fonction": "Psychiatrist",
    "notes": "Psychiatrie adulte et adolescent"
  },
  {
    "nom": "Simon",
    "prenom": "Hugo",
    "email": "hugo.simon@email.com",
    "specialite": "Anesthesiology",
    "telephone": "+216 28 901 234",
    "date_naissance": "08/06/1979",
    "ville": "Médenine",
    "code_postal": "4100",
    "adresse": "67 Rue de la Paix",
    "institution": "Clinique Chirurgicale",
    "fonction": "Anesthesiologist",
    "notes": "Anesthésie-réanimation"
  },
  {
    "nom": "Michel",
    "prenom": "Léa",
    "email": "lea.michel@email.com",
    "specialite": "Radiology",
    "telephone": "+216 29 012 345",
    "date_naissance": "25/02/1988",
    "ville": "Tozeur",
    "code_postal": "2200",
    "adresse": "90 Boulevard de l'Environnement",
    "institution": "Centre de Radiologie",
    "fonction": "Radiologist",
    "notes": "Imagerie médicale avancée"
  }
];

// Create a new workbook
const wb = XLSX.utils.book_new();

// Convert data to worksheet
const ws = XLSX.utils.json_to_sheet(data);

// Add worksheet to workbook
XLSX.utils.book_append_sheet(wb, ws, 'Participants');

// Write to file
XLSX.writeFile(wb, 'test_import_participants.xlsx');

console.log('✅ Excel file created: test_import_participants.xlsx');
console.log(`📊 Contains ${data.length} participants with 12 columns`);
console.log('📋 Columns: nom, prenom, email, specialite, telephone, date_naissance, ville, code_postal, adresse, institution, fonction, notes');
