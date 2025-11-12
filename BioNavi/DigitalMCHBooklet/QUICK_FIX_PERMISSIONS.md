# ⚠️ QUICK FIX: Deploy Firestore Rules to Fix Permission Errors

## Your Firebase Project: `digital-mch`

## Step-by-Step Fix (2 minutes)

### 1. Open Firebase Console
**Direct Link:** https://console.firebase.google.com/project/digital-mch/firestore/rules

### 2. Copy These Rules
Copy everything below (Ctrl+A, Ctrl+C):

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /mothers/{motherId} {
      allow read, write: if request.auth != null;
      allow create: if request.auth != null;
    }
    
    match /children/{childId} {
      allow read, write: if request.auth != null;
      allow create: if request.auth != null;
    }
    
    match /ancVisits/{visitId} {
      allow read, write: if request.auth != null;
      allow create: if request.auth != null;
    }
    
    match /vitals/{vitalId} {
      allow read, write: if request.auth != null;
      allow create: if request.auth != null;
    }
    
    match /labTests/{testId} {
      allow read, write: if request.auth != null;
      allow create: if request.auth != null;
    }
    
    match /medications/{medId} {
      allow read, write: if request.auth != null;
      allow create: if request.auth != null;
    }
    
    match /postnatalVisits/{visitId} {
      allow read, write: if request.auth != null;
      allow create: if request.auth != null;
    }
    
    match /childVisits/{visitId} {
      allow read, write: if request.auth != null;
      allow create: if request.auth != null;
    }
    
    match /growthRecords/{recordId} {
      allow read, write: if request.auth != null;
      allow create: if request.auth != null;
    }
    
    match /childImmunizations/{immId} {
      allow read, write: if request.auth != null;
      allow create: if request.auth != null;
    }
    
    match /doctors/{doctorId} {
      allow read, write: if request.auth != null;
      allow create: if request.auth != null;
    }
  }
}
```

### 3. Deploy
1. Delete all text in the Rules editor
2. Paste the rules above
3. Click **"Publish"**
4. Wait 10-30 seconds

### 4. Test
- Refresh browser (Ctrl+F5)
- Try login/registration
- Errors should be gone!

## Important
- Make sure you're in the **"digital-mch"** project (check top-left of Firebase Console)
- Rules must be published via Firebase Console (the file in your project is just a reference)

