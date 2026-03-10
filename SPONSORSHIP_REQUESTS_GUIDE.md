# Sponsorship Requests System Guide

## Overview

The HeadsApp platform now includes a complete sponsorship request system that allows participants to request sponsorship from laboratories when registering for events. Laboratories can then review, approve, or reject these requests through their dashboard.

## How It Works

### For Participants

1. **Event Registration with Laboratory Selection**
   - When registering for an event, participants can select a laboratory from which they want to request sponsorship
   - Access the registration form at: `http://localhost:8080/event/register/{eventId}`
   - Fill in all required information (name, email, specialty, function, institution, etc.)
   - Select a laboratory from the "Request Sponsorship from Laboratory" dropdown
   - Submit the registration form

2. **Request Status Tracking**
   - After submitting, the sponsorship status will be "pending"
   - Participants can view their registrations and sponsorship status at: `/participant/registrations`
   - Possible statuses:
     - **Pending**: Waiting for laboratory review
     - **Approved**: Laboratory approved the sponsorship request
     - **Rejected**: Laboratory rejected the sponsorship request
     - **None**: No sponsorship requested

### For Laboratories

1. **Viewing Sponsorship Requests**
   - Navigate to **"Sponsorship Requests"** from the sidebar menu
   - Or access directly at: `/sponsorship-requests`
   - View a table of all pending requests with participant details:
     - Participant name
     - Email
     - Event name
     - Function/Position
     - Request date

2. **Dashboard Statistics**
   - The laboratory dashboard shows real-time statistics:
     - **Pending**: Number of requests awaiting review
     - **Approved**: Number of approved requests
     - **Rejected**: Number of rejected requests
     - **Total**: Total number of requests received

3. **Reviewing Requests**
   
   **To Approve a Request:**
   - Click the green "Approve" button next to the request
   - Optionally add a note for the participant
   - Click "Confirm" to approve
   - The participant will be notified of the approval

   **To Reject a Request:**
   - Click the red "Reject" button next to the request
   - Optionally add a note explaining the rejection reason
   - Click "Confirm" to reject
   - The participant will be notified of the rejection

## Technical Implementation

### Backend Endpoints

All sponsorship endpoints are protected and require authentication with LABORATORY or ADMIN role:

```
GET    /api/sponsorships/laboratory/:laboratoryId/pending
       Get pending sponsorship requests for a laboratory

GET    /api/sponsorships/laboratory/:laboratoryId
       Get all sponsorship requests (all statuses)

GET    /api/sponsorships/laboratory/:laboratoryId/stats
       Get sponsorship statistics

PUT    /api/sponsorships/:registrationId/approve
       Approve a sponsorship request
       Body: { note: "optional note" }

PUT    /api/sponsorships/:registrationId/reject
       Reject a sponsorship request
       Body: { note: "optional rejection reason" }
```

### Database Schema

**EventRegistration Model:**
```prisma
model EventRegistration {
  id                    String    @id @default(auto()) @map("_id") @db.ObjectId
  eventId               String    @db.ObjectId
  
  // Participant info
  prenom                String
  nom                   String
  email                 String
  phone                 String?
  specialty             String
  fonction              String
  institution           String?
  motivation            String?
  
  // Account handling
  accountOption         String    // 'auto', 'manual', 'skip'
  userId                String?   @db.ObjectId
  
  // Sponsorship fields
  requestedLaboratoryId String?   @db.ObjectId
  sponsorshipStatus     String    @default("none") // none, pending, approved, rejected
  sponsorshipNote       String?
  sponsorshipDate       DateTime?
  
  status                String    @default("pending")
  createdAt             DateTime  @default(now())
  updatedAt             DateTime  @updatedAt
}
```

### Frontend Routes

**Laboratory Routes:**
- `/dashboard` - Laboratory dashboard with sponsorship statistics
- `/sponsorship-requests` - View and manage sponsorship requests
- `/laboratory/events` - View events
- `/sponsorships` - Manual sponsorship declarations (PriseEnCharge)

**Participant Routes:**
- `/participant/registrations` - View registration history and sponsorship status

**Public Routes:**
- `/event/register/:eventId` - Event registration form with laboratory selection

## Features

### ✅ Implemented

- [x] Event registration with laboratory selection
- [x] Automatic sponsorship request creation when laboratory is selected
- [x] Laboratory dashboard with real-time statistics
- [x] Sponsorship requests page with approve/reject actions
- [x] Filtering and sorting of requests
- [x] Optional notes for approval/rejection
- [x] Status tracking for participants
- [x] Protected routes with role-based access control
- [x] Responsive UI with modern design
- [x] Real-time updates after actions

### 🚀 Future Enhancements

- [ ] Email notifications to participants when requests are approved/rejected
- [ ] Email notifications to laboratories when new requests arrive
- [ ] Request filtering by event, date, or status
- [ ] Bulk approve/reject functionality
- [ ] Export requests to Excel/CSV
- [ ] Detailed view of participant information
- [ ] Request history and audit log
- [ ] Communication system between laboratory and participant

## Testing the Flow

### Test Scenario 1: Complete Registration Flow

1. Start both servers:
   ```powershell
   # Terminal 1 - Backend
   cd backend
   npm run dev

   # Terminal 2 - Frontend
   cd frontend
   npm run dev
   ```

2. Register as a laboratory user or log in with an existing laboratory account

3. Open event registration page: `http://localhost:8080/event/register/{eventId}`

4. Fill in the registration form and select your laboratory from the dropdown

5. Submit the form

6. Log in as the laboratory user

7. Navigate to "Sponsorship Requests" in the sidebar

8. You should see the new request in the pending list

9. Click "Approve" or "Reject" to process the request

10. Log in as the participant to see the updated sponsorship status

## Important Notes

- The `laboratoireId` field in the User object is automatically populated when a laboratory user logs in
- Sponsorship requests are separate from manual PriseEnCharge declarations
- The system maintains backward compatibility with existing manual declaration workflow
- All API endpoints are protected and require proper authentication
- Laboratories can only see requests directed to them

## Support

For issues or questions, please refer to:
- `authController.js` - Authentication and user profile management
- `eventRegistrationController.js` - Event registration logic
- `sponsorshipController.js` - Sponsorship request management
- `SponsorshipRequests.tsx` - Frontend component for managing requests

---

**Last Updated:** March 9, 2026
**Version:** 2.0.0
