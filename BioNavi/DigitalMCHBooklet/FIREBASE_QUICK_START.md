# Firebase Quick Start - 5 Minutes

## 🚀 Fast Setup Checklist

### ✅ Step 1: Create Project (2 min)
1. Go to: https://console.firebase.google.com/
2. Click **"Add project"**
3. Name: `digital-mch`
4. Click through setup (skip Analytics if you want)
5. Click **"Create project"**

### ✅ Step 2: Create Database (1 min)
1. Click **"Firestore Database"** → **"Create database"**
2. Choose **"Start in production mode"**
3. Select location (choose closest to you)
4. Click **"Enable"**

### ✅ Step 3: Enable Auth (1 min)
1. Click **"Authentication"** → **"Get started"**
2. Click **"Sign-in method"** tab
3. Click **"Email/Password"**
4. Toggle **"Enable"** → Click **"Save"**

### ✅ Step 4: Get Config (1 min)
1. Click **⚙️ Settings** → **"Project settings"**
2. Scroll to **"Your apps"** → Click **Web icon** `</>`
3. App name: `DigitalMCHBooklet`
4. Click **"Register app"**
5. **Copy the config values**

### ✅ Step 5: Update .env File
Paste the config values into `BioNavi/DigitalMCHBooklet/.env`:
```env
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=digital-mch.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=digital-mch
VITE_FIREBASE_STORAGE_BUCKET=digital-mch.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
VITE_FIREBASE_APP_ID=your-app-id
VITE_FIREBASE_MEASUREMENT_ID=your-measurement-id
```

### ✅ Step 6: Deploy Rules (1 min)
1. Go to: https://console.firebase.google.com/project/digital-mch/firestore/rules
2. Copy rules from `firestore.rules.dev`
3. Paste in Rules editor
4. Click **"Publish"**

### ✅ Step 7: Test
1. Run: `npm run dev`
2. Try registering a new account
3. Check Firebase Console → Authentication → Users (should see new user)
4. Check Firestore → Data (should see `mothers` collection)

## 🎉 Done!

Your Firebase is set up and ready to use!

## 📍 Where Data is Stored

- **Authentication**: Firebase Console → Authentication → Users
- **Database**: Firebase Console → Firestore Database → Data
- **Collections**: Created automatically when users register/add data

## 🔍 View Your Data

1. Go to: https://console.firebase.google.com/project/digital-mch/firestore/data
2. You'll see collections like:
   - `mothers` - Mother profiles
   - `children` - Child profiles
   - `ancVisits` - ANC visit records
   - `vitals` - Vital signs
   - etc.

## ⚠️ Common Issues

**"Missing permissions"** → Deploy rules (Step 6)
**"Project not found"** → Check `.env` file matches Firebase project
**"Auth failed"** → Make sure Email/Password is enabled (Step 3)

