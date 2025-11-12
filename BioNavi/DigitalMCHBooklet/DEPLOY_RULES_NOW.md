# 🚨 DEPLOY FIRESTORE RULES NOW - This Will Fix Your Errors!

## The Problem
You're getting "Missing or insufficient permissions" because Firestore security rules are not deployed.

## Quick Fix (2 minutes)

### Step 1: Open Firebase Console
**Click this link:** https://console.firebase.google.com/project/digital-mch/firestore/rules

(Or manually: Firebase Console → Select project "digital-mch" → Firestore Database → Rules tab)

### Step 2: Copy These Rules
Copy the ENTIRE content below (Ctrl+A, Ctrl+C):

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // DEVELOPMENT RULES - Allow authenticated users to access their data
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

### Step 3: Deploy Rules
1. **Delete** all existing text in the Firebase Console Rules editor
2. **Paste** the rules above
3. Click **"Publish"** button (top right)
4. Wait for confirmation message (usually 5-10 seconds)

### Step 4: Test
1. **Refresh your browser** (Ctrl+F5 or Cmd+Shift+R)
2. Try logging in or registering
3. Permission errors should be **GONE**! ✅

## Why This Works

These rules allow:
- ✅ Any authenticated user to read/write data
- ✅ Queries to work (needed for login by email)
- ✅ All collections accessible (mothers, children, visits, etc.)

## Still Getting Errors?

1. **Wait 30 seconds** after publishing - rules need time to propagate
2. **Clear browser cache** completely
3. **Check Firebase Console** → Make sure rules show "Published" status
4. **Verify project** - Make sure you're in the "digital-mch" project (not bionavi-83d18)
5. **Check authentication** - Make sure users are actually logged in

## Important Notes

- These are **development rules** (less secure but easier to use)
- For production, use the more restrictive rules in `firestore.rules`
- The rules file in your project is just a reference - you MUST deploy them via Firebase Console

