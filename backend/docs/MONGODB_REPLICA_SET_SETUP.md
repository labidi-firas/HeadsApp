# 🚀 Solution Rapide: Démarrer MongoDB avec Replica Set

## Option 1: MongoDB Local avec Replica Set (Recommandé)

### Étape 1: Arrêter MongoDB actuel
```powershell
net stop MongoDB
```

### Étape 2: Démarrer MongoDB avec replica set
```powershell
# Dans une fenêtre PowerShell (à laisser ouverte)
mongod --replSet rs0 --port 27017 --dbpath "C:\data\db"
```

### Étape 3: Initialiser le replica set
```powershell
# Dans une NOUVELLE fenêtre PowerShell
mongo --eval "rs.initiate()"
# OU
mongosh --eval "rs.initiate()"
```

### Étape 4: Mettre à jour .env
```
DATABASE_URL="mongodb://localhost:27017/headsapp?replicaSet=rs0"
```

### Étape 5: Redémarrer le serveur backend
```powershell
cd backend
npm run dev
```

---

## Option 2: MongoDB en tant que Service avec Replica Set

### Modifier le fichier de configuration MongoDB
Fichier: `C:\Program Files\MongoDB\Server\7.0\bin\mongod.cfg` (ou version correspondante)

Ajouter à la fin:
```yaml
replication:
  replSetName: "rs0"
```

### Redémarrer le service
```powershell
net stop MongoDB
net start MongoDB
```

### Initialiser le replica set
```powershell
mongosh --eval "rs.initiate()"
```

### Mettre à jour .env
```
DATABASE_URL="mongodb://localhost:27017/headsapp?replicaSet=rs0"
```

---

## Option 3: MongoDB Atlas (Cloud - GRATUIT)

1. Créer un compte sur https://www.mongodb.com/cloud/atlas/register
2. Créer un cluster gratuit (M0)
3. Créer un utilisateur de base de données
4. Obtenir la connection string
5. Mettre à jour .env:
```
DATABASE_URL="mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/headsapp?retryWrites=true&w=majority"
```

---

## 🎯 Solution la plus rapide (Recommandée)

Exécutez ces commandes dans l'ordre:

```powershell
# 1. Arrêter MongoDB
net stop MongoDB

# 2. Démarrer avec replica set (dans une fenêtre séparée - ne pas fermer)
Start-Process powershell -ArgumentList '-NoExit', '-Command', 'mongod --replSet rs0 --port 27017 --dbpath "C:\data\db"'

# 3. Attendre 5 secondes
Start-Sleep -Seconds 5

# 4. Initialiser le replica set
mongosh --eval "rs.initiate()"
```

Puis mettre à jour `.env`:
```
DATABASE_URL="mongodb://localhost:27017/headsapp?replicaSet=rs0"
```

Et redémarrer le serveur backend!

---

## ⚠️ Note Importante

Sans replica set, Prisma 5.x ne peut PAS écrire dans MongoDB.
C'est une limitation technique de Prisma, pas un bug!
