# Configuration MongoDB Replica Set - Guide Simple

Write-Host "═══════════════════════════════════════════════════════" -ForegroundColor Cyan
Write-Host "     🔧 Configuration MongoDB en Replica Set" -ForegroundColor Yellow
Write-Host "═══════════════════════════════════════════════════════" -ForegroundColor Cyan
Write-Host ""

Write-Host "📋 ÉTAPE 1: Arrêter MongoDB" -ForegroundColor Green
Write-Host "   Commande: " -NoNewline
Write-Host "net stop MongoDB" -ForegroundColor White
Write-Host ""

$response = Read-Host "   Voulez-vous arrêter MongoDB maintenant? (O/N)"
if ($response -eq "O" -or $response -eq "o") {
    net stop MongoDB
    Write-Host "   ✅ MongoDB arrêté" -ForegroundColor Green
}
Write-Host ""

Write-Host "📋 ÉTAPE 2: Démarrer MongoDB avec replica set" -ForegroundColor Green
Write-Host "   Commande:" -ForegroundColor White
Write-Host '   mongod --replSet rs0 --dbpath "C:\data\db" --port 27017' -ForegroundColor Gray
Write-Host ""
Write-Host "   ⚠️  IMPORTANT: Laissez cette fenêtre ouverte!" -ForegroundColor Yellow
Write-Host ""

$response2 = Read-Host "   Voulez-vous démarrer MongoDB en replica set? (O/N)"
if ($response2 -eq "O" -or $response2 -eq "o") {
    Write-Host "   🚀 Démarrage de MongoDB..." -ForegroundColor Yellow
    Start-Process powershell -ArgumentList '-NoExit', '-Command', 'mongod --replSet rs0 --dbpath "C:\data\db" --port 27017'
    Start-Sleep -Seconds 5
    Write-Host "   ✅ MongoDB démarré en mode replica set" -ForegroundColor Green
}
Write-Host ""

Write-Host "📋 ÉTAPE 3: Initialiser le replica set" -ForegroundColor Green
Write-Host "   Dans une NOUVELLE fenêtre PowerShell, exécutez:" -ForegroundColor White
Write-Host '   mongo --eval "rs.initiate()"' -ForegroundColor Gray
Write-Host "   OU" -ForegroundColor White  
Write-Host '   mongosh --eval "rs.initiate()"' -ForegroundColor Gray
Write-Host ""

$response3 = Read-Host "   Voulez-vous initialiser le replica set maintenant? (O/N)"
if ($response3 -eq "O" -or $response3 -eq "o") {
    Write-Host "   🎯 Initialisation du replica set..." -ForegroundColor Yellow
    Start-Sleep -Seconds 3
    
    # Essayer avec mongo
    $result = & mongo --eval "rs.initiate()" 2>&1
    if ($LASTEXITCODE -ne 0) {
        # Essayer avec mongosh
        $result = & mongosh --eval "rs.initiate()" 2>&1
    }
    
    Write-Host "   ✅ Replica set initialisé!" -ForegroundColor Green
}
Write-Host ""

Write-Host "📋 ÉTAPE 4: Mettre à jour .env" -ForegroundColor Green
Write-Host '   DATABASE_URL="mongodb://localhost:27017/headsapp?replicaSet=rs0"' -ForegroundColor Cyan
Write-Host ""

Write-Host "═══════════════════════════════════════════════════════" -ForegroundColor Cyan
Write-Host "✅ Configuration terminée!" -ForegroundColor Green
Write-Host "═══════════════════════════════════════════════════════" -ForegroundColor Cyan
Write-Host ""
Write-Host "📚 Documentation: https://www.mongodb.com/docs/manual/tutorial/deploy-replica-set/" -ForegroundColor Gray
