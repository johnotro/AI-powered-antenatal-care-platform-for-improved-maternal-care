# Quick Guide: Deploy Firestore Rules

## ⚠️ URGENT: You need to deploy Firestore rules to fix permission errors!

## Method 1: Firebase Console (Easiest - 2 minutes)

1. **Open Firebase Console**
   - Go to: https://console.firebase.google.com/project/bionavi-83d18/firestore/rules

2. **Copy Rules**
   - Open the file `firestore.rules` in this directory
   - Select all (Ctrl+A) and copy (Ctrl+C)

3. **Paste and Deploy**
   - In Firebase Console, paste the rules into the editor
   - Click the **"Publish"** button
   - Wait for confirmation (usually 5-10 seconds)

4. **Test**
   - Try registering a new account
   - The permission errors should be gone!

## Method 2: Firebase CLI (If you have it installed)

```bash
# Navigate to the project directory
cd BioNavi/DigitalMCHBooklet

# Deploy rules
firebase deploy --only firestore:rules
```

## What the Rules Do

- ✅ Authenticated users can read mother/child profiles (needed for login queries)
- ✅ Users can only write their own data (security)
- ✅ Mothers can manage their own visits, vitals, tests, etc.
- ✅ Children can manage their own visits, growth records, immunizations

## Still Having Issues?

1. **Wait 30 seconds** after publishing - rules need time to propagate
2. **Clear browser cache** and refresh
3. **Check Firebase Console** → Firestore → Rules to verify rules are published
4. **Check Authentication** - Make sure users are actually authenticated

## Temporary Test Rules (Development Only)

If you need to test quickly, you can temporarily use these in Firebase Console:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

⚠️ **WARNING**: These are NOT secure! Only use for testing. Replace with proper rules before production.

