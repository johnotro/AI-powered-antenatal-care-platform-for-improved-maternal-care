# Complete Firebase Setup Guide for DigitalMCHBooklet

This guide will walk you through creating a Firebase project, setting up Firestore database, authentication, and all necessary configurations.

## Step 1: Create Firebase Project

### 1.1 Go to Firebase Console
1. Visit: https://console.firebase.google.com/
2. Click **"Add project"** or **"Create a project"**

### 1.2 Project Setup
1. **Project Name**: Enter `digital-mch` (or your preferred name)
2. **Project ID**: Firebase will auto-generate one (e.g., `digital-mch-xxxxx`)
   - You can edit it if needed
   - Note: This must match your `VITE_FIREBASE_PROJECT_ID` in `.env`
3. Click **"Continue"**

### 1.3 Google Analytics (Optional)
1. Choose whether to enable Google Analytics
   - For development: You can skip this
   - For production: Recommended to enable
2. Click **"Create project"**
3. Wait for project creation (30-60 seconds)
4. Click **"Continue"**

## Step 2: Set Up Firestore Database

### 2.1 Create Firestore Database
1. In Firebase Console, click **"Firestore Database"** in the left sidebar
2. Click **"Create database"**

### 2.2 Choose Security Rules Mode
1. Select **"Start in production mode"** (we'll add custom rules later)
   - This gives you default secure rules
2. Click **"Next"**

### 2.3 Choose Location
1. Select a **Cloud Firestore location** closest to your users
   - For Kenya/East Africa: Choose `europe-west` or `asia-south1`
   - For global: Choose `us-central` or `europe-west`
2. Click **"Enable"**
3. Wait for database creation (1-2 minutes)

### 2.4 Database is Ready!
Your Firestore database is now created. You'll see an empty database.

## Step 3: Set Up Authentication

### 3.1 Enable Authentication
1. Click **"Authentication"** in the left sidebar
2. Click **"Get started"**

### 3.2 Enable Email/Password Sign-in
1. Click on the **"Sign-in method"** tab
2. Click on **"Email/Password"**
3. Toggle **"Enable"** to ON
4. Click **"Save"**

### 3.3 (Optional) Enable Other Providers
You can also enable:
- Phone authentication
- Google Sign-in
- Other providers as needed

## Step 4: Get Firebase Configuration

### 4.1 Get Web App Configuration
1. Click the **gear icon** (⚙️) next to "Project Overview"
2. Click **"Project settings"**
3. Scroll down to **"Your apps"** section
4. Click the **Web icon** (`</>`) to add a web app

### 4.2 Register App
1. **App nickname**: Enter `DigitalMCHBooklet` (or any name)
2. **Firebase Hosting**: You can skip this for now
3. Click **"Register app"**

### 4.3 Copy Configuration
You'll see your Firebase configuration object. It looks like:
```javascript
const firebaseConfig = {
  apiKey: "AIzaSy...",
  authDomain: "digital-mch.firebaseapp.com",
  projectId: "digital-mch",
  storageBucket: "digital-mch.firebasestorage.app",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abc123",
  measurementId: "G-XXXXX"
};
```

### 4.4 Update Your .env File
Copy these values to your `.env` file:
```env
VITE_FIREBASE_API_KEY=your-api-key-here
VITE_FIREBASE_AUTH_DOMAIN=digital-mch.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=digital-mch
VITE_FIREBASE_STORAGE_BUCKET=digital-mch.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:abc123
VITE_FIREBASE_MEASUREMENT_ID=G-XXXXX
```

## Step 5: Deploy Security Rules

### 5.1 Go to Firestore Rules
1. Click **"Firestore Database"** in left sidebar
2. Click on the **"Rules"** tab

### 5.2 Copy and Deploy Rules
1. Copy the rules from `firestore.rules.dev` file in your project
2. Paste into the Rules editor in Firebase Console
3. Click **"Publish"**
4. Wait for confirmation (10-30 seconds)

**Rules to use (Development):**
```javascript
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

## Step 6: Understanding the Database Structure

### 6.1 Collections Will Be Created Automatically
When your app runs, it will automatically create these collections in Firestore:

```
📁 mothers/
  └── {userId}/          (Document ID = Firebase Auth UID)
      ├── profile: { name, email, phone, ... }
      ├── vitals: { bp, weightKg, ... }
      ├── ancVisits: []
      └── ...

📁 children/
  └── {userId}/
      ├── profile: { name, dob, ... }
      └── ...

📁 ancVisits/
  └── {visitId}/
      ├── motherId: "user-id"
      ├── date: timestamp
      └── notes: "..."

📁 vitals/
  └── {vitalId}/
      ├── motherId: "user-id"
      ├── bp: "120/80"
      └── weightKg: 65

... (and other collections)
```

### 6.2 Data is Created When Users Register
- When a mother registers → Creates document in `mothers/{userId}`
- When a child registers → Creates document in `children/{userId}`
- When data is added → Creates documents in respective collections

### 6.3 View Data in Firebase Console
1. Go to **Firestore Database** → **Data** tab
2. You'll see collections appear as users register
3. Click on collections to view documents
4. Click on documents to view their data

## Step 7: Test Your Setup

### 7.1 Test Registration
1. Start your dev server: `npm run dev`
2. Go to registration page
3. Fill in the form and submit
4. Check Firebase Console → Authentication → Users
   - You should see the new user
5. Check Firestore Database → Data
   - You should see a new document in `mothers` collection

### 7.2 Test Login
1. Go to login page
2. Use the email/password you just registered
3. You should be able to login successfully

## Step 8: (Optional) Set Up Storage

If you need to store files (images, documents):

### 8.1 Enable Storage
1. Click **"Storage"** in left sidebar
2. Click **"Get started"**
3. Choose **"Start in production mode"**
4. Select a location (same as Firestore)
5. Click **"Done"**

### 8.2 Storage Rules
Go to **Storage** → **Rules** tab and add:
```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /{allPaths=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

## Troubleshooting

### Issue: "Missing or insufficient permissions"
**Solution**: Deploy Firestore security rules (Step 5)

### Issue: "Project not found"
**Solution**: Check that `VITE_FIREBASE_PROJECT_ID` in `.env` matches your Firebase project ID

### Issue: "Authentication failed"
**Solution**: 
- Make sure Email/Password is enabled (Step 3.2)
- Check that credentials in `.env` are correct

### Issue: "Network error"
**Solution**: 
- Check internet connection
- Verify Firebase project is active
- Check browser console for specific errors

## Quick Reference

### Firebase Console Links
- **Main Console**: https://console.firebase.google.com/
- **Your Project**: https://console.firebase.google.com/project/digital-mch
- **Firestore**: https://console.firebase.google.com/project/digital-mch/firestore
- **Authentication**: https://console.firebase.google.com/project/digital-mch/authentication
- **Project Settings**: https://console.firebase.google.com/project/digital-mch/settings/general

### Important Files in Your Project
- `.env` - Firebase configuration (keep secret!)
- `src/config/firebase.js` - Firebase initialization
- `src/services/firebaseService.js` - Database operations
- `firestore.rules.dev` - Security rules (deploy to Firebase)

## Next Steps

1. ✅ Create Firebase project
2. ✅ Set up Firestore database
3. ✅ Enable authentication
4. ✅ Deploy security rules
5. ✅ Test registration and login
6. 🎉 Your Firebase backend is ready!

## Need Help?

- **Firebase Documentation**: https://firebase.google.com/docs
- **Firestore Docs**: https://firebase.google.com/docs/firestore
- **Firebase Console**: https://console.firebase.google.com/












