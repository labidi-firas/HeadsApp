# Script pour configurer MongoDB en mode Replica Set
# Ceci est nécessaire pour que Prisma puisse effectuer des transactions

Write-Host "🔧 Configuration de MongoDB en mode Replica Set..." -ForegroundColor Cyan
Write-Host ""

# Instructions
Write-Host "📋 ÉTAPES POUR CONFIGURER MONGODB EN REPLICA SET:" -ForegroundColor Yellow
Write-Host ""
Write-Host "1. Arrêter MongoDB actuel:" -ForegroundColor White
Write-Host "   net stop MongoDB" -ForegroundColor Gray
Write-Host ""
Write-Host "2. Modifier le fichier de configuration MongoDB:" -ForegroundColor White
Write-Host "   Fichier: C:\Program Files\MongoDB\Server\<version>\bin\mongod.cfg" -ForegroundColor Gray
Write-Host ""
Write-Host "   Ajouter ces lignes:" -ForegroundColor Gray
Write-Host "   replication:" -ForegroundColor Green
Write-Host "     replSetName: `"rs0`"" -ForegroundColor Green
Write-Host ""
Write-Host "3. Redémarrer MongoDB:" -ForegroundColor White
Write-Host "   net start MongoDB" -ForegroundColor Gray
Write-Host ""
Write-Host "4. Initialiser le replica set:" -ForegroundColor White
Write-Host "   mongosh" -ForegroundColor Gray
Write-Host "   rs.initiate()" -ForegroundColor Gray
Write-Host ""
Write-Host "5. Mettre à jour DATABASE_URL dans .env:" -ForegroundColor White
Write-Host '   DATABASE_URL="mongodb://localhost:27017/headsapp?replicaSet=rs0"' -ForegroundColor Green
Write-Host ""

# Proposer d'exécuter automatiquement
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Cyan
Write-Host ""
$response = Read-Host "Voulez-vous que je configure automatiquement? (O/N)"

if ($response -eq "O" -or $response -eq "o") {
    Write-Host ""
    Write-Host "🚀 Configuration automatique..." -ForegroundColor Green
    
    # Arrêter MongoDB
    Write-Host "⏸️  Arrêt de MongoDB..." -ForegroundColor Yellow
    Stop-Service MongoDB -ErrorAction SilentlyContinue
    
    # Trouver le fichier mongod.cfg
    $mongoPath = "C:\Program Files\MongoDB\Server"
    $versions = Get-ChildItem $mongoPath -ErrorAction SilentlyContinue | Sort-Object Name -Descending
    
    if ($versions) {
        $configFile = Join-Path $versions[0].FullName "bin\mongod.cfg"
        
        if (Test-Path $configFile) {
            Write-Host "📝 Modification de $configFile..." -ForegroundColor Yellow
            
            # Lire le contenu
            $content = Get-Content $configFile -Raw
            
            # Ajouter la configuration replica set si elle n'existe pas
            if ($content -notmatch "replSetName") {
                $content += "`n`nreplication:`n  replSetName: `"rs0`"`n"
                Set-Content $configFile $content
                Write-Host "✅ Configuration ajoutée!" -ForegroundColor Green
            } else {
                Write-Host "ℹ️  Replica set déjà configuré" -ForegroundColor Blue
            }
        }
    }
    
    # Redémarrer MongoDB
    Write-Host "🔄 Redémarrage de MongoDB..." -ForegroundColor Yellow
    Start-Service MongoDB
    Start-Sleep -Seconds 3
    
    # Initialiser le replica set
    Write-Host "🎯 Initialisation du replica set..." -ForegroundColor Yellow
    $initCommand = "rs.initiate()"
    mongosh --eval $initCommand
    
    Write-Host ""
    Write-Host "✅ Configuration terminée!" -ForegroundColor Green
    Write-Host ""
    Write-Host "⚠️  N'oubliez pas de mettre à jour DATABASE_URL dans .env:" -ForegroundColor Yellow
    Write-Host '   DATABASE_URL="mongodb://localhost:27017/headsapp?replicaSet=rs0"' -ForegroundColor Cyan
    
} else {
    Write-Host ""
    Write-Host "ℹ️  Suivez les étapes manuellement ci-dessus" -ForegroundColor Blue
}

Write-Host ""
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Cyan
Write-Host "📚 Documentation: https://pris.ly/d/mongodb-replica-set" -ForegroundColor Gray
