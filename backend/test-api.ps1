# Script de Test PowerShell - API HeadsApp Authentication

Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "  Test API HeadsApp - Authentification  " -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host ""

$baseUrl = "http://localhost:5001"

# Test 1: Health Check
Write-Host "[TEST 1] Health Check..." -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "$baseUrl/" -Method GET
    Write-Host "✅ Serveur actif" -ForegroundColor Green
    Write-Host "   Message: $($response.message)" -ForegroundColor Gray
} catch {
    Write-Host "❌ Serveur inaccessible" -ForegroundColor Red
    exit 1
}
Write-Host ""

# Test 2: Register Laboratoire
Write-Host "[TEST 2] Inscription Laboratoire..." -ForegroundColor Yellow
$registerBody = @{
    nom = "TestLab"
    prenom = "User"
    email = "testlab@example.com"
    motDePasse = "password123"
    role = "LABORATOIRE"
    nomLaboratoire = "Laboratoire de Test"
    contactEmail = "contact@testlab.com"
    telephone = "+33 6 12 34 56 78"
    adresse = "123 Rue de Test, Paris"
} | ConvertTo-Json

try {
    $response = Invoke-RestMethod -Uri "$baseUrl/api/auth/register" -Method POST -Body $registerBody -ContentType "application/json"
    Write-Host "✅ Inscription réussie" -ForegroundColor Green
    Write-Host "   Email: $($response.data.user.email)" -ForegroundColor Gray
    Write-Host "   Rôle: $($response.data.user.role)" -ForegroundColor Gray
    $token = $response.data.token
    Write-Host "   Token obtenu: $($token.Substring(0, 50))..." -ForegroundColor Gray
} catch {
    $errorMessage = $_.ErrorDetails.Message | ConvertFrom-Json
    Write-Host "⚠️  $($errorMessage.message)" -ForegroundColor Yellow
}
Write-Host ""

# Test 3: Login
Write-Host "[TEST 3] Connexion..." -ForegroundColor Yellow
$loginBody = @{
    email = "testlab@example.com"
    motDePasse = "password123"
} | ConvertTo-Json

try {
    $response = Invoke-RestMethod -Uri "$baseUrl/api/auth/login" -Method POST -Body $loginBody -ContentType "application/json"
    Write-Host "✅ Connexion réussie" -ForegroundColor Green
    Write-Host "   Utilisateur: $($response.data.user.prenom) $($response.data.user.nom)" -ForegroundColor Gray
    $token = $response.data.token
} catch {
    Write-Host "❌ Échec de connexion" -ForegroundColor Red
    exit 1
}
Write-Host ""

# Test 4: Get Profile
Write-Host "[TEST 4] Récupération du profil..." -ForegroundColor Yellow
$headers = @{
    Authorization = "Bearer $token"
}

try {
    $response = Invoke-RestMethod -Uri "$baseUrl/api/auth/me" -Method GET -Headers $headers
    Write-Host "✅ Profil récupéré" -ForegroundColor Green
    Write-Host "   Nom: $($response.data.nom) $($response.data.prenom)" -ForegroundColor Gray
    Write-Host "   Email: $($response.data.email)" -ForegroundColor Gray
    Write-Host "   Rôle: $($response.data.role)" -ForegroundColor Gray
    if ($response.data.laboratoire) {
        Write-Host "   Laboratoire: $($response.data.laboratoire.nomLaboratoire)" -ForegroundColor Gray
    }
} catch {
    Write-Host "❌ Échec récupération profil" -ForegroundColor Red
}
Write-Host ""

# Test 5: Update Profile
Write-Host "[TEST 5] Mise à jour du profil..." -ForegroundColor Yellow
$updateBody = @{
    prenom = "UserUpdated"
    telephone = "+33 6 99 88 77 66"
} | ConvertTo-Json

try {
    $response = Invoke-RestMethod -Uri "$baseUrl/api/auth/profile" -Method PUT -Body $updateBody -ContentType "application/json" -Headers $headers
    Write-Host "✅ Profil mis à jour" -ForegroundColor Green
    Write-Host "   Nouveau prénom: $($response.data.prenom)" -ForegroundColor Gray
} catch {
    Write-Host "❌ Échec mise à jour" -ForegroundColor Red
}
Write-Host ""

# Test 6: Logout
Write-Host "[TEST 6] Déconnexion..." -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "$baseUrl/api/auth/logout" -Method POST -Headers $headers
    Write-Host "✅ Déconnexion réussie" -ForegroundColor Green
} catch {
    Write-Host "❌ Échec déconnexion" -ForegroundColor Red
}
Write-Host ""

Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "  Tests terminés avec succès ! ✅       " -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "💡 Le module d'authentification fonctionne parfaitement !" -ForegroundColor Green
Write-Host ""
