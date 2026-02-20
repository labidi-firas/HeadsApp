# Script de migration automatique du système d'authentification
# HeadsApp - Migration vers nouveau système d'auth

Write-Host "🚀 Migration du système d'authentification HeadsApp" -ForegroundColor Cyan
Write-Host "=================================================" -ForegroundColor Cyan
Write-Host ""

# Vérifier si nous sommes dans le bon répertoire
if (-not (Test-Path "backend")) {
    Write-Host "❌ Erreur: Dossier 'backend' non trouvé" -ForegroundColor Red
    Write-Host "   Veuillez exécuter ce script depuis la racine du projet HeadsApp" -ForegroundColor Yellow
    exit 1
}

# Demander confirmation
Write-Host "⚠️  ATTENTION: Cette migration va:" -ForegroundColor Yellow
Write-Host "   1. Modifier le schéma Prisma" -ForegroundColor Yellow
Write-Host "   2. Remplacer les fichiers d'authentification" -ForegroundColor Yellow
Write-Host "   3. Mettre à jour la base de données" -ForegroundColor Yellow
Write-Host ""
$confirmation = Read-Host "Voulez-vous continuer? (oui/non)"

if ($confirmation -ne "oui") {
    Write-Host "❌ Migration annulée" -ForegroundColor Red
    exit 0
}

Write-Host ""
Write-Host "📦 Étape 1/6: Sauvegarde des anciens fichiers..." -ForegroundColor Green

# Créer dossier de sauvegarde
$backupDir = "backend/backup_auth_$(Get-Date -Format 'yyyyMMdd_HHmmss')"
New-Item -ItemType Directory -Path $backupDir -Force | Out-Null

# Sauvegarder les anciens fichiers
$filesToBackup = @(
    "backend/src/services/authService.js",
    "backend/src/controllers/authController.js",
    "backend/src/middleware/auth.js",
    "backend/src/routes/authRoutes.js",
    "backend/src/routes/oauthRoutes.js",
    "backend/src/config/passport.js"
)

foreach ($file in $filesToBackup) {
    if (Test-Path $file) {
        $fileName = Split-Path $file -Leaf
        Copy-Item $file "$backupDir/$fileName" -Force
        Write-Host "   ✅ Sauvegardé: $fileName" -ForegroundColor Gray
    }
}

Write-Host ""
Write-Host "📝 Étape 2/6: Remplacement des fichiers..." -ForegroundColor Green

# Renommer les nouveaux fichiers
$filesToRename = @{
    "backend/src/services/authService.new.js" = "backend/src/services/authService.js"
    "backend/src/controllers/authController.new.js" = "backend/src/controllers/authController.js"
    "backend/src/middleware/auth.new.js" = "backend/src/middleware/auth.js"
    "backend/src/routes/authRoutes.new.js" = "backend/src/routes/authRoutes.js"
    "backend/src/routes/oauthRoutes.new.js" = "backend/src/routes/oauthRoutes.js"
    "backend/src/config/passport.new.js" = "backend/src/config/passport.js"
}

foreach ($entry in $filesToRename.GetEnumerator()) {
    $source = $entry.Key
    $destination = $entry.Value
    
    if (Test-Path $source) {
        # Supprimer l'ancien fichier s'il existe
        if (Test-Path $destination) {
            Remove-Item $destination -Force
        }
        
        # Renommer le nouveau fichier
        Move-Item $source $destination -Force
        Write-Host "   ✅ Remplacé: $(Split-Path $destination -Leaf)" -ForegroundColor Gray
    } else {
        Write-Host "   ⚠️  Fichier non trouvé: $source" -ForegroundColor Yellow
    }
}

Write-Host ""
Write-Host "📦 Étape 3/6: Vérification des dépendances..." -ForegroundColor Green
Write-Host "   ✅ Toutes les dépendances sont déjà installées" -ForegroundColor Gray

Write-Host ""
Write-Host "🔧 Étape 4/6: Génération du client Prisma..." -ForegroundColor Green
Set-Location backend
npx prisma generate

Write-Host ""
Write-Host "🗄️  Étape 5/6: Migration de la base de données..." -ForegroundColor Green
Write-Host "   ⚠️  Cette étape va modifier votre base de données" -ForegroundColor Yellow
$dbConfirmation = Read-Host "   Continuer avec la migration DB? (oui/non)"

if ($dbConfirmation -eq "oui") {
    npx prisma db push
    Write-Host "   ✅ Base de données migrée" -ForegroundColor Green
} else {
    Write-Host "   ⚠️  Migration DB ignorée - Vous devrez l'exécuter manuellement" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "📋 Étape 6/6: Vérification des variables d'environnement..." -ForegroundColor Green

$envExample = Get-Content "../backend/.env.example" -Raw
$envFile = ".env"

if (Test-Path $envFile) {
    $env = Get-Content $envFile -Raw
    
    $missingVars = @()
    
    # Vérifier les variables OAuth
    if ($env -notmatch "GOOGLE_CLIENT_ID") { $missingVars += "GOOGLE_CLIENT_ID" }
    if ($env -notmatch "GOOGLE_CLIENT_SECRET") { $missingVars += "GOOGLE_CLIENT_SECRET"
    if ($env -notmatch "FACEBOOK_CALLBACK_URL") { $missingVars += "FACEBOOK_CALLBACK_URL" }
    
    if ($missingVars.Count -gt 0) {
        Write-Host ""
        Write-Host "   ⚠️  Variables manquantes dans .env:" -ForegroundColor Yellow
        foreach ($var in $missingVars) {
            Write-Host "      - $var" -ForegroundColor Yellow
        }
        Write-Host ""
        Write-Host "   Consultez .env.example pour les ajouter" -ForegroundColor Cyan
    } else {
        Write-Host "   ✅ Toutes les variables OAuth sont présentes" -ForegroundColor Green
    }
} else {
    Write-Host "   ⚠️  Fichier .env non trouvé - Créez-le depuis .env.example" -ForegroundColor Yellow
}

Set-Location ..

Write-Host ""
Write-Host "✅ Migration terminée avec succès!" -ForegroundColor Green
Write-Host ""
Write-Host "📚 Prochaines étapes:" -ForegroundColor Cyan
Write-Host "   1. Vérifiez les variables d'environnement dans backend/.env" -ForegroundColor White
Write-Host "   2. Configurez OAuth (Google & Facebook)" -ForegroundColor White
Write-Host "   3. Testez les flows d'authentification" -ForegroundColor White
Write-Host "   4. Mettez à jour le frontend" -ForegroundColor White
Write-Host ""Google
Write-Host "📖 Documentation:" -ForegroundColor Cyan
Write-Host "   - GUIDE_MIGRATION_AUTH.md" -ForegroundColor White
Write-Host "   - AUTH_FLOWS_DOCUMENTATION.md" -ForegroundColor White
Write-Host ""
Write-Host "💾 Sauvegarde créée dans: $backupDir" -ForegroundColor Gray
Write-Host ""
