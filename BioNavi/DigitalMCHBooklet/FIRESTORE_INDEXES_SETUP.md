# Firestore Indexes Setup Guide

## ⚠️ Error: "The query requires an index"

Firestore requires **composite indexes** when you query with multiple fields (e.g., `where` + `orderBy`). This is a one-time setup.

## Quick Fix (2 Methods)

### Method 1: Click the Links (Easiest - 2 minutes)

The error messages include direct links to create each index. Simply:

1. **Click each link** from the error messages in your browser console
2. **Click "Create Index"** in Firebase Console
3. **Wait 2-5 minutes** for indexes to build
4. **Refresh your app** - errors should be gone!

**Indexes needed:**
- `ancVisits` (motherId + date)
- `vitals` (motherId + recordedAt)
- `labTests` (motherId + date)
- `medications` (motherId + startDate)
- `postnatalVisits` (motherId + date)
- `childVisits` (childId + date)
- `growthRecords` (childId + recordedAt)
- `childImmunizations` (childId + date)

### Method 2: Deploy Indexes File (Recommended)

#### Step 1: Install Firebase CLI (if not installed)
```bash
npm install -g firebase-tools
```

#### Step 2: Login to Firebase
```bash
firebase login
```

#### Step 3: Initialize Firestore (if not done)
```bash
cd BioNavi/DigitalMCHBooklet
firebase init firestore
```
- Select "Use an existing project"
- Choose "digital-mch"
- Use default file names

#### Step 4: Deploy Indexes
```bash
firebase deploy --only firestore:indexes
```

This will create all indexes automatically!

## What Are Indexes?

Firestore uses indexes to make queries fast. When you query with:
- `where('motherId', '==', userId)` 
- `orderBy('date', 'desc')`

Firestore needs a **composite index** on both fields.

## Index Status

After creating indexes:
1. Go to: https://console.firebase.google.com/project/digital-mch/firestore/indexes
2. You'll see indexes building (takes 2-5 minutes)
3. Status will change from "Building" to "Enabled"

## Troubleshooting

### Indexes Still Building?
- Wait 2-5 minutes
- Check Firebase Console → Firestore → Indexes
- Refresh your app once indexes are enabled

### Can't Deploy via CLI?
- Use Method 1 (click the links)
- Or manually create indexes in Firebase Console

### Still Getting Errors?
- Make sure you're in the correct Firebase project (`digital-mch`)
- Check that indexes show as "Enabled" in Firebase Console
- Clear browser cache and refresh

## Manual Creation (Alternative)

If you prefer to create indexes manually:

1. Go to: https://console.firebase.google.com/project/digital-mch/firestore/indexes
2. Click **"Create Index"**
3. For each collection, add:
   - **Collection ID**: e.g., `ancVisits`
   - **Fields to index**:
     - `motherId` (Ascending)
     - `date` (Descending)
   - Click **"Create"**

Repeat for all collections listed above.

## After Indexes Are Created

✅ Your queries will work
✅ Data will load from Firebase
✅ No more index errors!

The indexes file (`firestore.indexes.json`) is already created in your project. Just deploy it using Method 2 above.












