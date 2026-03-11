# Fichier Excel de Test - Guide d'Utilisation

## 📁 Fichier Créé
**Emplacement**: `test_import_participants.xlsx`

## 📊 Contenu du Fichier

Le fichier contient **15 participants de test** avec différents cas:

### ✅ Données Normales
- **Participant 1**: Hassan Alami - Données propres et bien formatées

### 🔧 Données Non Normalisées (à corriger automatiquement)
- **Participant 2**: `"  BENNANI  "` / `"  fatima  "` - Espaces et majuscules
- **Participant 6**: `"  ZAHIRI  "` / `"  MOHAMMED  "` - Tout en majuscules
- **Participant 8**: `"BeNaLi"` / `"KaRiM"` - Casse mixte
- **Participant 13**: `"  el-AMRANI "` / `" sara  "` - Formatage mixte

### 🔗 Noms Composés
- **Participant 3**: `"jean-marie"` / `"el-idrissi"` - Traits d'union
- **Participant 12**: `"Marie-Claire"` - Prénom composé

### 📞 Formats de Téléphone Variés
- **Participant 1**: `"+212612345678"` - Format standard
- **Participant 2**: `" 06 12 34 56 89 "` - Espaces
- **Participant 8**: `"06-12-34-56-72"` - Tirets
- **Participant 9**: `"06.12.34.56.73"` - Points
- **Participant 10**: `"00212612345674"` - Préfixe international 00

### ⚠️ Doublons à Détecter
- **Participant 4**: DOUBLON du Participant 2 (même email, formatage différent)
- **Participant 11**: DOUBLON EXACT du Participant 1

### 🎯 Cas Limites
- **Participant 5**: `"O'Brien"` - Apostrophe
- **Participant 14**: Institution très longue
- **Participant 15**: Champs optionnels vides

---

## 🧪 Comment Tester

### Option 1: Via l'Interface Web
1. Démarrez l'application (backend + frontend)
2. Connectez-vous comme admin ou laboratoire
3. Allez sur: `http://localhost:8080/import?eventId=699b7c84a33a9c766cd1c7e5`
4. Uploadez le fichier `test_import_participants.xlsx`
5. Vérifiez les résultats

### Option 2: Via l'API (Postman/PowerShell)

```powershell
# 1. Login
$token = (Invoke-RestMethod -Uri "http://localhost:5001/api/auth/login" -Method POST -Body '{"email":"admin@headsapp.com","password":"Admin@123!"}' -ContentType "application/json").data.token

# 2. Lire le fichier Excel et le convertir en JSON
# (Vous devez d'abord convertir le Excel en JSON manuellement ou via un script)

# 3. Importer
$headers = @{"Authorization"="Bearer $token"; "Content-Type"="application/json"}
$importBody = '{"participants":[...]}' # Données du Excel converties
$result = Invoke-RestMethod -Uri "http://localhost:5001/api/prises-en-charge/import" -Method POST -Body $importBody -Headers $headers
```

---

## 📋 Résultats Attendus

### Statistiques
- **Total de participants**: 15
- **Doublons détectés**: 2 (participants 4 et 11)
- **À créer**: 13 participants uniques
- **Normalisations**: ~10 participants

### Exemples de Normalisations

| Original | Normalisé |
|----------|-----------|
| `"  BENNANI  "` | `"Bennani"` |
| `"  fatima  "` | `"Fatima"` |
| `"  FATIMA.BENNANI@GMAIL.COM  "` | `"fatima.bennani@gmail.com"` |
| `" 06 12 34 56 89 "` | `"+212612345689"` |
| `"el-idrissi"` | `"El-Idrissi"` |
| `"jean-marie"` | `"Jean-Marie"` |
| `"06-12-34-56-72"` | `"+212612345672"` |
| `"00212612345674"` | `"+212612345674"` |

### Doublons Détectés

1. **Participant 4 vs Participant 2**
   - Email identique: `fatima.bennani@gmail.com`
   - Confiance: 100%
   - Raisons: Email identique, Nom et prénom similaires

2. **Participant 11 vs Participant 1**
   - Email identique: `hassan.alami@hospital.ma`
   - Confiance: 100%
   - Raisons: Email identique, Nom et prénom similaires, Téléphone identique

---

## 🔍 Vérifications à Faire

### ✅ Détection de Doublons
- [ ] Les 2 doublons sont bien détectés
- [ ] Le système affiche le niveau de confiance (100%)
- [ ] Les raisons de détection sont affichées

### ✅ Normalisation des Données
- [ ] Les espaces sont supprimés
- [ ] Les majuscules sont corrigées (Première lettre en majuscule)
- [ ] Les emails sont en minuscules
- [ ] Les téléphones sont normalisés (espaces, tirets, points supprimés)
- [ ] Les noms composés gardent leurs traits d'union
- [ ] Les apostrophes sont préservées (O'Brien)

### ✅ Historique des Modifications
- [ ] La réponse inclut `normalizedFields`
- [ ] Chaque modification montre: `original` → `normalized`
- [ ] Le nombre total de normalisations est affiché

### ✅ Gestion des Erreurs
- [ ] Les doublons sont ignorés (pas créés)
- [ ] Les données invalides génèrent des erreurs claires
- [ ] Le résumé montre: créés/ignorés/échoués

---

## 📝 Structure du Fichier Excel

### Feuille "Participants"
| Colonne | Type | Obligatoire | Exemple |
|---------|------|-------------|---------|
| nom | Texte | Oui | Alami |
| prenom | Texte | Oui | Hassan |
| email | Email | Oui | hassan.alami@hospital.ma |
| telephone | Texte | Non | +212612345678 |
| specialite | Texte | Oui | Cardiologie |
| dateNaissance | Date DD/MM/YYYY | Non | 15/05/1975 |
| carteIdentite | Texte | Non | AB123456 |
| ville | Texte | Non | Casablanca |
| institution | Texte | Non | CHU Ibn Rochd |
| fonction | Texte | Non | Cardiologue |

### Feuille "README"
Contient la documentation du fichier avec:
- Description de chaque participant
- Cas de test couverts
- Résultats attendus

---

## 🚀 Prochaines Étapes

1. **Tester l'import complet** avec ce fichier
2. **Vérifier la détection** des 2 doublons
3. **Valider les normalisations** appliquées
4. **Confirmer** que 13 participants sont créés
5. **Vérifier l'historique** des modifications dans la réponse

---

## 🐛 En Cas de Problème

### Erreur: "Validation errors"
- Vérifiez que tous les champs obligatoires sont remplis
- Vérifiez le format des emails
- Vérifiez le format des dates (DD/MM/YYYY)

### Erreur: "Event not found" ou "Laboratory not found"
- Utilisez des IDs valides dans l'URL d'import
- Exemple: `?eventId=699b7c84a33a9c766cd1c7e5&laboratoireId=699f76532b676c58c6fd5c70`

### Les doublons ne sont pas détectés
- Vérifiez que les emails correspondent exactement (après normalisation)
- Le système utilise un seuil de confiance de 70%

---

**Bon test! 🎉**
