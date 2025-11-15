# Firebase Data Flow - How Data is Stored and Retrieved

## 📊 Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    YOUR REACT APP                          │
│  (DigitalMCHBooklet - Frontend)                           │
└────────────────────┬──────────────────────────────────────┘
                     │
                     │ Uses Firebase SDK
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│              FIREBASE SERVICES                              │
│                                                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐    │
│  │  Firebase    │  │  Firestore   │  │  Storage     │    │
│  │  Auth        │  │  Database    │  │  (Files)     │    │
│  └──────────────┘  └──────────────┘  └──────────────┘    │
│                                                             │
│  • User Login    • Store Data    • Store Images            │
│  • Registration  • Read Data     • Documents              │
│  • Sessions      • Query Data                              │
└─────────────────────────────────────────────────────────────┘
                     │
                     │ Cloud (Google Servers)
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│              FIREBASE CONSOLE                               │
│  (Where you view/manage data)                              │
│                                                             │
│  https://console.firebase.google.com/                       │
│                                                             │
│  • View Users (Authentication)                             │
│  • View Data (Firestore Database)                           │
│  • Manage Rules (Security)                                 │
│  • Analytics & Monitoring                                  │
└─────────────────────────────────────────────────────────────┘
```

## 🔄 How Data Flows

### 1. **User Registration Flow**

```
User fills form
    ↓
RegisterMother.jsx
    ↓
MockAuthContext.registerMother()
    ↓
Firebase Auth: createUserWithEmailAndPassword()
    ↓
✅ User created in Firebase Auth
    ↓
firebaseService.saveMotherProfile()
    ↓
Firestore: setDoc(mothers/{userId}, data)
    ↓
✅ Data saved in Firestore Database
```

### 2. **User Login Flow**

```
User enters email/password
    ↓
Login.jsx
    ↓
MockAuthContext.loginMother()
    ↓
Firebase Auth: signInWithEmailAndPassword()
    ↓
✅ User authenticated
    ↓
firebaseService.getMotherByEmail()
    ↓
Firestore: query(mothers, where email == ...)
    ↓
✅ Profile data retrieved
    ↓
User logged in with profile data
```

### 3. **Data Retrieval Flow**

```
User opens dashboard
    ↓
MotherDashboard.jsx
    ↓
firebaseService.getMotherProfile(userId)
    ↓
Firestore: getDoc(mothers/{userId})
    ↓
✅ Profile data loaded
    ↓
firebaseService.getANCVisits(userId)
    ↓
Firestore: query(ancVisits, where motherId == ...)
    ↓
✅ Visit history loaded
    ↓
Dashboard displays data
```

## 📁 Where Data is Stored

### Firebase Authentication
**Location**: Firebase Console → Authentication → Users
**Stores**:
- Email addresses
- Password hashes (encrypted)
- User IDs (UIDs)
- Account creation dates

**Example**:
```
Users:
  - user@example.com (UID: abc123xyz)
  - another@example.com (UID: def456uvw)
```

### Firestore Database
**Location**: Firebase Console → Firestore Database → Data
**Stores**: All application data

**Collections Structure**:
```
📁 mothers/
  └── {userId}/                    ← Document ID = Firebase Auth UID
      ├── profile: {
      │     name: "Jane Doe",
      │     email: "jane@example.com",
      │     phone: "+254712345678",
      │     ...
      │   }
      ├── vitals: { ... }
      └── ...

📁 children/
  └── {userId}/
      └── profile: { ... }

📁 ancVisits/
  └── {auto-generated-id}/
      ├── motherId: "abc123xyz"
      ├── date: Timestamp
      └── notes: "..."

📁 vitals/
  └── {auto-generated-id}/
      ├── motherId: "abc123xyz"
      ├── bp: "120/80"
      └── weightKg: 65
```

## 🔍 How to View Your Data

### Method 1: Firebase Console (Web Interface)
1. Go to: https://console.firebase.google.com/project/digital-mch
2. Click **"Firestore Database"** → **"Data"** tab
3. Browse collections and documents
4. Click on documents to see their data

### Method 2: Firebase Console (Authentication)
1. Go to: https://console.firebase.google.com/project/digital-mch/authentication
2. Click **"Users"** tab
3. See all registered users

### Method 3: In Your Code
Use `firebaseService.js` functions:
```javascript
// Get mother profile
const mother = await getMotherProfile(userId);

// Get all ANC visits
const visits = await getANCVisits(motherId);

// Get vitals
const vitals = await getVitals(motherId);
```

## 🗄️ Database Collections Explained

### `mothers` Collection
- **Document ID**: Firebase Auth UID (e.g., `abc123xyz`)
- **Contains**: Complete mother profile
- **Created**: When mother registers
- **Updated**: When profile is modified

### `children` Collection
- **Document ID**: Firebase Auth UID
- **Contains**: Child profile and health records
- **Created**: When child is registered

### `ancVisits` Collection
- **Document ID**: Auto-generated
- **Contains**: Individual ANC visit records
- **Created**: When a visit is added
- **Linked**: Via `motherId` field

### `vitals` Collection
- **Document ID**: Auto-generated
- **Contains**: Blood pressure, weight, etc.
- **Created**: When vitals are recorded
- **Linked**: Via `motherId` field

### Other Collections
- `labTests` - Laboratory test results
- `medications` - Prescribed medications
- `postnatalVisits` - Postnatal care visits
- `childVisits` - Child health checkups
- `growthRecords` - Child growth measurements
- `childImmunizations` - Vaccination records
- `doctors` - Doctor profiles

## 🔐 Security & Access

### How Security Works
1. **User authenticates** → Gets Firebase Auth token
2. **Makes request** → Token sent with request
3. **Firestore Rules check** → Verify user has permission
4. **Allow/Deny** → Based on rules

### Example Rule
```javascript
match /mothers/{motherId} {
  // Only authenticated users can read
  allow read: if request.auth != null;
  
  // Only the owner can write
  allow write: if request.auth.uid == motherId;
}
```

## 📝 Data Operations

### Creating Data
```javascript
// Save mother profile
await saveMotherProfile(userId, {
  profile: { name: "Jane", email: "jane@example.com" }
});
// Creates: mothers/{userId}
```

### Reading Data
```javascript
// Get by ID
const mother = await getMotherProfile(userId);

// Get by email (query)
const mother = await getMotherByEmail("jane@example.com");

// Get all visits
const visits = await getANCVisits(motherId);
```

### Updating Data
```javascript
// Update profile
await saveMotherProfile(userId, {
  profile: { ...existingData, name: "Jane Updated" }
}, { merge: true });
```

## 🎯 Key Points

1. **Data is in the Cloud**: Stored on Google's servers, not locally
2. **Automatic Creation**: Collections created when first document is added
3. **Real-time**: Can listen to changes (if you add listeners)
4. **Secure**: Protected by Firestore security rules
5. **Scalable**: Handles millions of documents automatically

## 🔗 Quick Links

- **View Data**: https://console.firebase.google.com/project/digital-mch/firestore/data
- **View Users**: https://console.firebase.google.com/project/digital-mch/authentication/users
- **Manage Rules**: https://console.firebase.google.com/project/digital-mch/firestore/rules












