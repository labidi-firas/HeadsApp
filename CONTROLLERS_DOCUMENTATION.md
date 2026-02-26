# Backend Controllers Documentation

This document provides a comprehensive explanation of the three main controllers in the HeadsApp backend system.

---

## Important Note: Sponsorship vs Prise en Charge

⚠️ **"Sponsorship" and "Prise en Charge" represent the SAME business concept** - a laboratory financially supporting a participant's attendance at a medical event.

**However, they represent TWO DIFFERENT WORKFLOWS:**

1. **Prise en Charge (Manual)** - Laboratory creates declarations directly
   - Controller: `priseEnChargeController.js`
   - Model: `PriseEnCharge`
   - Flow: Laboratory → Creates declaration → For participant

2. **Sponsorship Requests (Automatic)** - Participants request sponsorship during event registration
   - Controller: `sponsorshipController.js`
   - Model: `EventRegistration` (with sponsorship fields)
   - Flow: Participant → Requests sponsorship → Laboratory approves/rejects

Both achieve the same goal (laboratory sponsoring participant) but through different entry points.

---

## Table of Contents

1. [Laboratory Controller](#laboratory-controller)
2. [Prise en Charge Controller (Manual Sponsorship)](#prise-en-charge-controller)
3. [Sponsorship Controller (Request-based Sponsorship)](#sponsorship-controller)
4. [Architecture Overview](#architecture-overview)

---

## Laboratory Controller

**File:** `backend/src/controllers/laboratoryController.js`

This controller manages all operations related to pharmaceutical laboratories (laboratoires) in the system.

### Dependencies

```javascript
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
```

- Uses **Prisma ORM** to interact with the MongoDB database
- Creates a single Prisma client instance for database operations

---

### Functions

#### 1. `getLaboratoryById`

**Purpose:** Retrieve a specific laboratory by its ID with recent sponsorship declarations.

**HTTP Method:** `GET`

**Route:** `/api/laboratories/:id`

**Parameters:**
- `id` (URL parameter): The unique laboratory ID

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "...",
    "nomLaboratoire": "Laboratory Name",
    "contactEmail": "contact@lab.com",
    "telephone": "0612345678",
    "adresse": "123 Street Address",
    "prisesEnCharge": [...] // Last 10 declarations
  }
}
```

**Key Features:**
- Fetches laboratory with related data (include)
- Returns the last 10 sponsorship declarations ordered by date
- Returns 404 if laboratory not found
- Error handling with 500 status on server errors

**Code Flow:**
1. Extract `id` from request parameters
2. Query database using `findUnique` with laboratory ID
3. Include related `prisesEnCharge` (max 10, sorted by `dateCreation`)
4. Return 404 if not found, otherwise return laboratory data
5. Catch and return any errors

---

#### 2. `updateLaboratory`

**Purpose:** Update laboratory information with authorization checks.

**HTTP Method:** `PUT`

**Route:** `/api/laboratories/:id`

**Authorization Required:** Yes (JWT token)

**Parameters:**
- `id` (URL parameter): Laboratory ID to update
- Request Body:
  ```json
  {
    "nomLaboratoire": "New Name",
    "contactEmail": "new@email.com",
    "telephone": "0612345678",
    "adresse": "New Address"
  }
  ```

**Authorization Logic:**
```javascript
if (req.user.role !== 'ADMIN' && existingLab.userId !== req.user.id) {
  return res.status(403).json({ ... });
}
```

**Who Can Update:**
- ✅ Admin users (any laboratory)
- ✅ Laboratory owner (their own laboratory only)
- ❌ Other users (403 Forbidden)

**Key Features:**
1. Verifies laboratory exists
2. Checks authorization (Admin or Owner only)
3. Only updates provided fields (undefined fields are ignored)
4. Returns updated laboratory data

**Security:**
- User authentication via JWT middleware (`req.user`)
- Authorization check before allowing updates
- Prevents unauthorized access to other laboratories

---

#### 3. `getAllLaboratories`

**Purpose:** Retrieve all laboratories with pagination and search capabilities.

**HTTP Method:** `GET`

**Route:** `/api/laboratories`

**Query Parameters:**
- `search` (optional): Search term for filtering
- `limit` (optional, default: 50): Number of results per page
- `skip` (optional, default: 0): Number of results to skip (pagination)

**Example Request:**
```
GET /api/laboratories?search=Pharma&limit=20&skip=0
```

**Search Behavior:**
- Searches in `nomLaboratoire` (laboratory name)
- Searches in `contactEmail`
- Case-insensitive matching

**Response:**
```json
{
  "success": true,
  "data": {
    "laboratories": [...],
    "pagination": {
      "total": 150,
      "limit": 20,
      "skip": 0,
      "hasMore": true
    }
  }
}
```

**Performance Optimization:**
- Uses `Promise.all()` to fetch data and count in parallel
- Includes count of related `prisesEnCharge` for each laboratory
- Ordered by creation date (newest first)

---

#### 4. `getPublicLaboratories`

**Purpose:** Get a simple list of laboratories for public use (event registration).

**HTTP Method:** `GET`

**Route:** `/api/laboratories/public`

**Authorization:** Not required (public endpoint)

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "lab123",
      "nomLaboratoire": "Pharma Lab",
      "contactEmail": "contact@pharmalab.com"
    }
  ]
}
```

**Key Features:**
- Public endpoint (no authentication needed)
- Returns only essential fields (id, name, email)
- Sorted alphabetically by laboratory name
- Used in event registration forms for sponsorship selection

**Use Case:**
When participants register for events, they can select which laboratory might sponsor them. This endpoint provides the dropdown list of available laboratories.

---

## Prise en Charge Controller (Manual Sponsorship)

**File:** `backend/src/controllers/priseEnChargeController.js`

**Concept:** This controller manages **manual sponsorship declarations** created directly by laboratories.

This controller manages "Prise en Charge" (manual sponsorship declarations) - records where laboratories proactively declare that they will sponsor specific participants for events.

**Workflow:**
```
Laboratory → Manually creates declaration → Specifies participant details → Database record created
```

### Dependencies

```javascript
const prisma = require('../config/database');
```

Uses the shared Prisma instance from database configuration.

---

### Functions

#### 1. `createPriseEnCharge`

**Purpose:** Create a new manual sponsorship declaration.

**HTTP Method:** `POST`

**Route:** `/api/prises-en-charge`

**Request Body:**
```json
{
  "nom": "Dupont",
  "prenom": "Jean",
  "dateNaissance": "1980-06-15",
  "carteIdentite": "AB123456",
  "email": "jean.dupont@hospital.fr",
  "specialite": "Cardiologie",
  "eventId": "event123",
  "laboratoireId": "lab456"
}
```

**Validation Steps:**
1. ✅ Verify event exists in database
2. ✅ Verify laboratory exists in database
3. ❌ Return 404 if either not found

**Data Creation:**
```javascript
await prisma.priseEnCharge.create({
  data: {
    nom, prenom, dateNaissance, carteIdentite, email, specialite,
    source: 'manuel',      // Always 'manuel' for manual creation
    statut: 'en_attente',  // Default status: pending
    laboratoireId,
    eventId,
    dateCreation: new Date()
  },
  include: {
    event: { ... },        // Include event details
    laboratoire: { ... }   // Include laboratory details
  }
})
```

**Response:**
```json
{
  "success": true,
  "message": "Prise en charge créée avec succès",
  "data": {
    "id": "...",
    "nom": "Dupont",
    "prenom": "Jean",
    "statut": "en_attente",
    "source": "manuel",
    "event": { "nom": "...", "dateDebut": "...", "location": "..." },
    "laboratoire": { "nomLaboratoire": "...", "contactEmail": "..." }
  }
}
```

**Use Case:**
Allows laboratories to manually declare sponsorship for participants attending medical events.

---

#### 2. `getPrisesEnChargeByLab`

**Purpose:** Get all sponsorship declarations for a specific laboratory with optional filtering.

**HTTP Method:** `GET`

**Route:** `/api/prises-en-charge/laboratory/:laboratoireId`

**Parameters:**
- `laboratoireId` (URL parameter): Laboratory ID
- Query Parameters:
  - `eventId` (optional): Filter by specific event
  - `statut` (optional): Filter by status (en_attente, valide, rejete)

**Example Requests:**
```
GET /api/prises-en-charge/laboratory/lab123
GET /api/prises-en-charge/laboratory/lab123?eventId=event456
GET /api/prises-en-charge/laboratory/lab123?statut=valide
GET /api/prises-en-charge/laboratory/lab123?eventId=event456&statut=en_attente
```

**Response:**
```json
{
  "success": true,
  "data": [...],
  "count": 45
}
```

**Included Relations:**
- Event details (name, dates, location)
- Correspondences with official participants
- Participant official data

**Sorting:**
- Ordered by `dateCreation` descending (newest first)

**Use Case:**
- Laboratory dashboard showing all their sponsorships
- Filtering by specific event or status
- Viewing matching results with official participant lists

---

#### 3. `getPriseEnChargeById`

**Purpose:** Get detailed information about a single sponsorship declaration.

**HTTP Method:** `GET`

**Route:** `/api/prises-en-charge/:id`

**Parameters:**
- `id`: Sponsorship declaration ID

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "...",
    "nom": "Dupont",
    "prenom": "Jean",
    "statut": "valide",
    "event": { ... },
    "laboratoire": { ... },
    "correspondances": [
      {
        "id": "...",
        "scoreGlobal": 95,
        "participantOfficiel": { ... }
      }
    ]
  }
}
```

**Included Data:**
- Complete event information
- Complete laboratory information
- All correspondences (matches) with official participants

**Use Case:**
- Viewing detailed information about a specific declaration
- Checking matching results and scores
- Verifying participant data

---

#### 4. `updatePriseEnCharge`

**Purpose:** Update an existing sponsorship declaration.

**HTTP Method:** `PUT`

**Route:** `/api/prises-en-charge/:id`

**Request Body (all fields optional):**
```json
{
  "nom": "Updated Name",
  "prenom": "Updated First Name",
  "dateNaissance": "1980-01-01",
  "carteIdentite": "NEW123456",
  "email": "new@email.com",
  "specialite": "Nouvelle Spécialité",
  "statut": "valide"
}
```

**Update Logic:**
```javascript
const updateData = {};
if (nom !== undefined) updateData.nom = nom;
if (prenom !== undefined) updateData.prenom = prenom;
// ... only defined fields are updated
```

**Key Features:**
- Only updates provided fields (partial update)
- Checks if declaration exists (404 if not found)
- Returns updated declaration with related event and laboratory

**Use Case:**
- Correcting participant information
- Changing declaration status
- Updating contact details

---

#### 5. `deletePriseEnCharge`

**Purpose:** Delete a sponsorship declaration.

**HTTP Method:** `DELETE`

**Route:** `/api/prises-en-charge/:id`

**Parameters:**
- `id`: Declaration ID to delete

**Response:**
```json
{
  "success": true,
  "message": "Prise en charge supprimée avec succès"
}
```

**Error Cases:**
- 404 if declaration not found
- 500 if database error

**Use Case:**
- Removing incorrect declarations
- Cleaning up duplicate entries
- Laboratory management

---

#### 6. `getPriseEnChargeStats`

**Purpose:** Get statistics about sponsorship declarations for a laboratory.

**HTTP Method:** `GET`

**Route:** `/api/prises-en-charge/laboratory/:laboratoireId/stats`

**Response:**
```json
{
  "success": true,
  "data": {
    "total": 150,
    "enAttente": 25,
    "valide": 100,
    "rejete": 25
  }
}
```

**Statistics Calculated:**
- `total`: Total number of declarations for the laboratory
- `enAttente`: Declarations with status "pending"
- `valide`: Declarations with status "validated"
- `rejete`: Declarations with status "rejected"

**Performance:**
Uses `Promise.all()` to run all count queries in parallel for faster response.

**Use Case:**
- Laboratory dashboard KPI cards
- Overview of sponsorship activity
- Quick status summary

---

## Sponsorship Controller (Request-based Sponsorship)

**File:** `backend/src/controllers/sponsorshipController.js`

**Concept:** This controller manages **sponsorship requests** initiated by participants during event registration.

This controller handles sponsorship requests where participants ask laboratories to sponsor them when registering for events. Laboratories can then approve or reject these requests.

**Workflow:**
```
Participant → Registers for event → Requests lab sponsorship → Laboratory reviews → Approves/Rejects
```

### Functions

#### 1. `getPendingSponsorships`

**Purpose:** Get all pending sponsorship requests for a laboratory.

**HTTP Method:** `GET`

**Route:** `/api/sponsorships/laboratory/:laboratoryId/pending`

**Query Logic:**
```javascript
where: {
  requestedLaboratoryId: laboratoryId,
  sponsorshipStatus: 'pending'
}
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "...",
      "prenom": "Jean",
      "nom": "Dupont",
      "email": "jean@example.com",
      "sponsorshipStatus": "pending",
      "requestedLaboratoryId": "lab123",
      "event": {
        "nom": "Cardiology Congress 2024",
        "dateDebut": "2024-03-15",
        "location": "Paris"
      }
    }
  ],
  "count": 5
}
```

**Use Case:**
- Laboratory dashboard showing pending sponsorship requests
- Notifications for new sponsorship requests
- Action items for laboratory review

---

#### 2. `getAllSponsorshipsByLab`

**Purpose:** Get complete sponsorship history for a laboratory (all statuses).

**HTTP Method:** `GET`

**Route:** `/api/sponsorships/laboratory/:laboratoryId`

**Query Logic:**
```javascript
where: {
  requestedLaboratoryId: laboratoryId,
  sponsorshipStatus: {
    in: ['pending', 'approved', 'rejected']
  }
}
```

**Sorting:** By `sponsorshipDate` descending (most recent first)

**Response:**
```json
{
  "success": true,
  "data": [...]
}
```

**Use Case:**
- Complete sponsorship management dashboard
- Historical view of all requests
- Tracking approvals and rejections

---

#### 3. `approveSponorship`

**Purpose:** Approve a sponsorship request.

**HTTP Method:** `PUT`

**Route:** `/api/sponsorships/:registrationId/approve`

**Request Body:**
```json
{
  "note": "Approved for VIP attendance"
}
```

**Expected Updates:**
- Change `sponsorshipStatus` to "approved"
- Set `sponsorshipDate` to current date
- Add optional note

**Use Case:**
- Laboratory reviews and approves sponsorship requests
- Participant gets notified of approval
- Participant can attend event with sponsorship

---

## Architecture Overview

### The Dual Sponsorship Model

HeadsApp implements a **dual-model architecture** for handling sponsorships (prise en charge):

```
                    SPONSORSHIP CONCEPT
                    (Prise en Charge)
                           |
           +---------------+---------------+
           |                               |
    PUSH MODEL                        PULL MODEL
  (Laboratory-initiated)           (Participant-initiated)
           |                               |
    PriseEnCharge                   EventRegistration
     Controller                       Controller
           |                               |
    Manual Creation                  Request + Approval
```

This design provides flexibility for different business scenarios while maintaining the same core concept.

### Database Models (Prisma Schema)

The controllers interact with these main models:

1. **Laboratoire** (Laboratory)
   - `id`: Unique identifier
   - `nomLaboratoire`: Laboratory name
   - `contactEmail`: Contact email
   - `telephone`: Phone number
   - `adresse`: Address
   - `userId`: Link to User account
   - `prisesEnCharge`: Relation to sponsorship declarations

2. **PriseEnCharge** (Sponsorship Declaration)
   - `id`: Unique identifier
   - `nom`, `prenom`: Participant name
   - `dateNaissance`: Birth date
   - `carteIdentite`: ID card number
   - `email`: Email address
   - `specialite`: Medical specialty
   - `source`: "manuel" or "automatique"
   - `statut`: Status (en_attente, valide, rejete)
   - `laboratoireId`: Link to Laboratory
   - `eventId`: Link to Event
   - `dateCreation`: Creation timestamp

3. **EventRegistration**
   - Registration records for events
   - `requestedLaboratoryId`: Laboratory requested for sponsorship
   - `sponsorshipStatus`: Status (pending, approved, rejected, none)
   - `sponsorshipDate`: Date of sponsorship decision

### Request Flow Example

**Laboratory Updates Their Profile:**

```
Client (Frontend)
    ↓ PUT /api/laboratories/lab123
    ↓ Authorization: Bearer {JWT}
    ↓ Body: { nomLaboratoire: "New Name" }
    ↓
Auth Middleware
    ↓ Verifies JWT token
    ↓ Attaches req.user
    ↓
laboratoryController.updateLaboratory
    ↓ 1. Get laboratory from database
    ↓ 2. Check if req.user owns it OR is admin
    ↓ 3. If authorized → Update database
    ↓ 4. Return updated data
    ↓
Response
    ↓ 200 OK: { success: true, data: {...} }
    ↓ 403 Forbidden: { success: false, message: "..." }
    ↓ 404 Not Found: { success: false, message: "Lab not found" }
```

### Error Handling Pattern

All controllers follow consistent error handling:

```javascript
try {
  // Business logic
  res.json({ success: true, data: ... });
} catch (error) {
  console.error('Error description:', error);
  res.status(500).json({
    success: false,
    message: 'User-friendly error message',
    error: error.message
  });
}
```

### Response Format Convention

**Success Response:**
```json
{
  "success": true,
  "message": "Optional success message",
  "data": { ... }
}
```

**Error Response:**
```json
{
  "success": false,
  "message": "Error description",
  "error": "Technical error details"
}
```

---

## Controller Comparison

| Feature | Laboratory | Prise en Charge (Manual) | Sponsorship (Requests) |
|---------|-----------|---------------------------|------------------------|
| **Business Concept** | Lab Management | Sponsorship (Push) | Sponsorship (Pull) |
| **Entity** | Pharmaceutical Labs | Manual Declarations | Event Registrations |
| **Initiated By** | - | 🏥 Laboratory | 👤 Participant |
| **CRUD** | ✅ Full CRUD | ✅ Full CRUD | ⚠️ Read + Approve |
| **Authorization** | ✅ Owner/Admin | ⚠️ TBD | ⚠️ TBD |
| **Pagination** | ✅ Yes | ❌ No | ❌ No |
| **Search** | ✅ Yes | ❌ No | ❌ No |
| **Statistics** | ❌ No | ✅ Yes | ❌ No |
| **Public Endpoint** | ✅ Yes | ❌ No | ❌ No |
| **Workflow** | - | Direct creation | Request → Approval |

---

## Security Considerations

1. **Authentication:**
   - Laboratory controller uses JWT authentication via middleware
   - `req.user` contains authenticated user information

2. **Authorization:**
   - Owner check: `existingLab.userId !== req.user.id`
   - Admin bypass: `req.user.role === 'ADMIN'`

3. **Validation:**
   - Event and laboratory existence verified before creating declarations
   - 404 responses for non-existent resources

4. **Data Privacy:**
   - Public endpoints return only necessary fields
   - Sensitive data not exposed in public routes

---

## Performance Optimizations

1. **Parallel Queries:**
   - `Promise.all()` used for simultaneous database queries
   - Example: Statistics calculation runs 4 counts in parallel

2. **Selective Data Loading:**
   - Prisma `select` limits returned fields
   - `include` used strategically for relations

3. **Pagination:**
   - `limit` and `skip` prevent loading all records
   - `hasMore` flag helps with infinite scroll UIs

4. **Indexing:**
   - Database indexes on `laboratoireId`, `eventId`, `statut`
   - Improves query performance on filtered searches

---

## Logging Strategy

All controllers use console logging with emojis for easy debugging:

- 🔍 `Fetching/Searching`
- ✅ `Success operations`
- ❌ `Errors`
- 📝 `Creating/Updating`

Example:
```javascript
console.log('🔍 [PriseEnCharge] Fetching for lab:', laboratoireId);
console.log(`✅ Found ${prisesEnCharge.length} declarations`);
```

---

## Future Improvements

1. **Input Validation:**
   - Add request body validation (using express-validator)
   - Sanitize user inputs

2. **Authorization Middleware:**
   - Create reusable authorization middleware
   - Reduce code duplication

3. **Transaction Support:**
   - Use Prisma transactions for complex operations
   - Ensure data consistency

4. **Rate Limiting:**
   - Add rate limiting to prevent abuse
   - Protect API endpoints

5. **Caching:**
   - Cache frequently accessed data (public laboratories)
   - Reduce database load

---

## Workflow Comparison: Manual vs Request-based Sponsorship

Both systems handle the same business concept (laboratory sponsoring participant) but through different entry points:

| Aspect | **Manual Sponsorship** (Prise en Charge) | **Request-based Sponsorship** |
|--------|------------------------------------------|-------------------------------|
| **Initiator** | 🏥 Laboratory | 👤 Participant |
| **Controller** | `priseEnChargeController.js` | `sponsorshipController.js` |
| **Database Model** | `PriseEnCharge` | `EventRegistration` |
| **Use Case** | Lab knows participant beforehand | Participant requests sponsorship |
| **Process** | Lab creates declaration directly | Participant requests → Lab approves |
| **Status Flow** | en_attente → valide/rejete | pending → approved/rejected |
| **When Used** | Pre-event planning | During event registration |
| **Data Entry** | Laboratory dashboard | Event registration form |

### Example Scenarios:

**Scenario 1: Manual Sponsorship (Prise en Charge)**
```
Dr. Dupont works with Pharma Lab regularly.
↓
Pharma Lab creates a sponsorship declaration for Dr. Dupont
↓
Lab enters: Name, specialty, event, etc.
↓
Declaration saved with status "en_attente"
↓
Later validated when Dr. Dupont confirms attendance
```

**Scenario 2: Request-based Sponsorship**
```
Dr. Martin sees an interesting cardiology congress
↓
Dr. Martin registers for the event
↓
During registration, requests sponsorship from Pharma Lab
↓
Pharma Lab receives notification
↓
Pharma Lab reviews request and approves/rejects
↓
Dr. Martin receives confirmation
```

### When to Use Which?

**Use Manual Sponsorship (Prise en Charge) when:**
- ✅ Laboratory has existing relationship with participant
- ✅ Laboratory is proactively inviting participants
- ✅ Bulk sponsorship declarations needed
- ✅ Laboratory wants full control over data entry

**Use Request-based Sponsorship when:**
- ✅ Participant discovers event independently
- ✅ Laboratory wants to review requests before approving
- ✅ Open sponsorship program for qualified participants
- ✅ Participant self-service preferred

---

## Conclusion

These three controllers form the core business logic of the HeadsApp sponsorship management system:

- **laboratoryController**: Manages pharmaceutical laboratory data
- **priseEnChargeController**: Handles **manual sponsorship declarations** (laboratory-initiated)
- **sponsorshipController**: Processes **sponsorship requests** (participant-initiated)

**Key Insight:** While "Sponsorship" and "Prise en Charge" refer to the same business concept (laboratory financially supporting participant attendance), the system implements **two complementary workflows** to accommodate different real-world scenarios:

1. **Push Model** (Prise en Charge): Laboratory pushes sponsorship to participants
2. **Pull Model** (Sponsorship Requests): Participants pull sponsorship from laboratories

Both workflows can coexist, giving maximum flexibility to laboratories and participants.

All controllers follow consistent patterns for error handling, response formats, and database interactions, making the codebase maintainable and scalable.
