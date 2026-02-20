# Script de configuration MongoDB Replica Set
# DOIT ÊTRE EXÉCUTÉ EN TANT QU'ADMINISTRATEUR

Write-Host "═══════════════════════════════════════════════════════" -ForegroundColor Cyan
Write-Host "  🔧 Configuration MongoDB Replica Set pour Prisma" -ForegroundColor Yellow
Write-Host "═══════════════════════════════════════════════════════" -ForegroundColor Cyan
Write-Host ""

# Vérifier les droits admin
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)

if (-not $isAdmin) {
    Write-Host "❌ Ce script nécessite des droits administrateur!" -ForegroundColor Red
    Write-Host ""
    Write-Host "➡️  Clic droit sur PowerShell → Exécuter en tant qu'administrateur" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Puis exécutez à nouveau:" -ForegroundColor White
    Write-Host "   cd '$PSScriptRoot'" -ForegroundColor Cyan
    Write-Host "   .\configure-mongodb-replica.ps1" -ForegroundColor Cyan
    Write-Host ""
    pause
    exit 1
}

Write-Host "✅ Droits administrateur détectés" -ForegroundColor Green
Write-Host ""

# Étape 1: Arrêter MongoDB
Write-Host "📋 ÉTAPE 1: Arrêt du service MongoDB..." -ForegroundColor Yellow
try {
    Stop-Service MongoDB -ErrorAction Stop
    Write-Host "   ✅ MongoDB arrêté" -ForegroundColor Green
} catch {
    Write-Host "   ⚠️  Le service MongoDB n'était pas démarré" -ForegroundColor Yellow
}
Write-Host ""

# Étape 2: Modifier la configuration
Write-Host "📋 ÉTAPE 2: Modification du fichier de configuration..." -ForegroundColor Yellow
$configFile = "C:\Program Files\MongoDB\Server\8.2\bin\mongod.cfg"

if (Test-Path $configFile) {
    # Lire le contenu actuel
    $content = Get-Content $configFile -Raw
    
    # Vérifier si replica set est déjà configuré
    if ($content -match "replSetName") {
        Write-Host "   ℹ️  Replica set déjà configuré" -ForegroundColor Blue
    } else {
        # Remplacer #replication: par la configuration
        $newContent = $content -replace "#replication:", "replication:`n  replSetName: `"rs0`""
        
        # Sauvegarder
        $newContent | Out-File -FilePath $configFile -Encoding UTF8 -Force
        Write-Host "   ✅ Configuration modifiée" -ForegroundColor Green
    }
} else {
    Write-Host "   ❌ Fichier de configuration non trouvé: $configFile" -ForegroundColor Red
    Write-Host "   ℹ️  Utilisation de la configuration par défaut depuis mongod.cfg.new" -ForegroundColor Yellow
    
    # Copier le nouveau fichier
    $newConfigPath = Join-Path $PSScriptRoot "mongod.cfg.new"
    if (Test-Path $newConfigPath) {
        Copy-Item $newConfigPath $configFile -Force
        Write-Host "   ✅ Nouveau fichier de configuration copié" -ForegroundColor Green
    }
}
Write-Host ""

# Étape 3: Redémarrer MongoDB
Write-Host "📋 ÉTAPE 3: Redémarrage du service MongoDB..." -ForegroundColor Yellow
try {
    Start-Service MongoDB -ErrorAction Stop
    Write-Host "   ✅ MongoDB redémarré avec replica set" -ForegroundColor Green
} catch {
    Write-Host "   ❌ Erreur lors du redémarrage: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "   ℹ️  Essayez de redémarrer manuellement: net start MongoDB" -ForegroundColor Yellow
}
Write-Host ""
Start-Sleep -Seconds 5

# Étape 4: Initialiser le replica set
Write-Host "📋 ÉTAPE 4: Initialisation du replica set..." -ForegroundColor Yellow

# Essayer avec mongosh
$mongoshPath = "C:\Program Files\MongoDB\Server\8.2\bin\mongosh.exe"
$mongoPath = "C:\Program Files\MongoDB\Server\8.2\bin\mongo.exe"

$initCommand = 'rs.initiate()'

if (Test-Path $mongoshPath) {
    Write-Host "   🔄 Utilisation de mongosh..." -ForegroundColor Cyan
    try {
        & $mongoshPath --eval $initCommand
        Write-Host "   ✅ Replica set initialisé!" -ForegroundColor Green
    } catch {
        Write-Host "   ⚠️  Erreur: $($_.Exception.Message)" -ForegroundColor Yellow
    }
} elseif (Test-Path $mongoPath) {
    Write-Host "   🔄 Utilisation de mongo..." -ForegroundColor Cyan
    try {
        & $mongoPath --eval $initCommand
        Write-Host "   ✅ Replica set initialisé!" -ForegroundColor Green
    } catch {
        Write-Host "   ⚠️  Erreur: $($_.Exception.Message)" -ForegroundColor Yellow
    }
} else {
    Write-Host "   ⚠️  mongosh/mongo non trouvé" -ForegroundColor Yellow
    Write-Host "   ℹ️  Exécutez manuellement:" -ForegroundColor Cyan
    Write-Host "      mongosh --eval `"rs.initiate()`"" -ForegroundColor White
}
Write-Host ""

# Étape 5: Mettre à jour .env
Write-Host "📋 ÉTAPE 5: Mise à jour du fichier .env..." -ForegroundColor Yellow
$envFile = Join-Path $PSScriptRoot ".env"

if (Test-Path $envFile) {
    $envContent = Get-Content $envFile -Raw
    
    # Remplacer DATABASE_URL
    if ($envContent -match 'DATABASE_URL="mongodb://localhost:27017/headsapp') {
        $newEnvContent = $envContent -replace 'DATABASE_URL="mongodb://localhost:27017/headsapp[^"]*"', 'DATABASE_URL="mongodb://localhost:27017/headsapp?replicaSet=rs0"'
        $newEnvContent | Out-File -FilePath $envFile -Encoding UTF8 -Force -NoNewline
        Write-Host "   ✅ .env mis à jour avec replicaSet=rs0" -ForegroundColor Green
    } else {
        Write-Host "   ℹ️  DATABASE_URL déjà configuré ou non trouvé" -ForegroundColor Blue
    }
} else {
    Write-Host "   ⚠️  Fichier .env non trouvé" -ForegroundColor Yellow
    Write-Host "   ℹ️  Ajoutez manuellement dans .env:" -ForegroundColor Cyan
    Write-Host '      DATABASE_URL="mongodb://localhost:27017/headsapp?replicaSet=rs0"' -ForegroundColor White
}
Write-Host ""

# Résumé
Write-Host "═══════════════════════════════════════════════════════" -ForegroundColor Cyan
Write-Host "  ✅ CONFIGURATION TERMINÉE!" -ForegroundColor Green
Write-Host "═══════════════════════════════════════════════════════" -ForegroundColor Cyan
Write-Host ""
Write-Host "📌 PROCHAINES ÉTAPES:" -ForegroundColor Yellow
Write-Host ""
Write-Host "1. Vérifiez que DATABASE_URL dans .env contient:" -ForegroundColor White
Write-Host '   DATABASE_URL="mongodb://localhost:27017/headsapp?replicaSet=rs0"' -ForegroundColor Cyan
Write-Host ""
Write-Host "2. Redémarrez le serveur backend:" -ForegroundColor White
Write-Host "   cd backend" -ForegroundColor Cyan
Write-Host "   npm run dev" -ForegroundColor Cyan
Write-Host ""
Write-Host "3. Testez la création d'utilisateur depuis la page HTML!" -ForegroundColor White
Write-Host ""
Write-Host "═══════════════════════════════════════════════════════" -ForegroundColor Cyan
Write-Host ""
pause
