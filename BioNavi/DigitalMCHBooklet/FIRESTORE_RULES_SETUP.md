# Firestore Security Rules Setup Guide

## Problem
You're getting "Missing or insufficient permissions" errors because Firestore security rules haven't been configured in your Firebase project.

## Solution

### Option 1: Deploy Rules via Firebase Console (Recommended)

1. **Go to Firebase Console**
   - Visit: https://console.firebase.google.com/
   - Select your project: `bionavi-83d18`

2. **Navigate to Firestore Rules**
   - Click on "Firestore Database" in the left sidebar
   - Click on the "Rules" tab

3. **Copy and Paste the Rules**
   - Open the file `firestore.rules` in this directory
   - Copy all the content
   - Paste it into the Firebase Console Rules editor
   - Click "Publish" to deploy the rules

### Option 2: Deploy Rules via Firebase CLI

If you have Firebase CLI installed:

```bash
# Install Firebase CLI (if not installed)
npm install -g firebase-tools

# Login to Firebase
firebase login

# Initialize Firebase in your project (if not already done)
cd BioNavi/DigitalMCHBooklet
firebase init firestore

# Deploy the rules
firebase deploy --only firestore:rules
```

### Option 3: Temporary Development Rules (NOT FOR PRODUCTION)

For quick testing during development, you can temporarily use these permissive rules in Firebase Console:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // TEMPORARY: Allow all authenticated users to read/write
    // ⚠️ WARNING: This is NOT secure for production!
    // Only use this for development/testing
    match /{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

**⚠️ IMPORTANT**: Replace these with proper security rules before deploying to production!

## Current Rules Structure

The `firestore.rules` file includes:

- **Mothers**: Users can only read/write their own mother profile (by UID)
- **Children**: Users can only read/write their own child profile (by UID)
- **ANC Visits**: Mothers can read/write their own visits
- **Vitals**: Mothers can read/write their own vitals
- **Lab Tests**: Mothers can read/write their own tests
- **Medications**: Mothers can read/write their own medications
- **Postnatal Visits**: Mothers can read/write their own visits
- **Child Visits**: Children can read/write their own visits
- **Growth Records**: Children can read/write their own records
- **Child Immunizations**: Children can read/write their own immunizations
- **Doctors**: Authenticated users can read, doctors can write their own profile
- **Query Access**: Authenticated users can query collections (needed for login by email/patientId)

## Testing the Rules

After deploying the rules:

1. Try registering a new mother account
2. Try logging in with the registered account
3. Check the browser console for any permission errors

## Troubleshooting

### Still getting permission errors?

1. **Check Authentication**: Make sure the user is authenticated before accessing Firestore
   ```javascript
   // In your code, check:
   console.log('User authenticated:', auth.currentUser);
   ```

2. **Check Document IDs**: The rules expect document IDs to match `request.auth.uid`
   - When creating a mother profile, use: `saveMotherProfile(firebaseUser.uid, data)`
   - When creating a child profile, use: `saveChildProfile(firebaseUser.uid, data)`

3. **Check Collection Names**: Make sure collection names match exactly:
   - `mothers` (not `mother` or `Mothers`)
   - `children` (not `child` or `Children`)
   - etc.

4. **Rules Deployment**: Rules can take a few seconds to propagate. Wait 10-30 seconds after publishing.

5. **Clear Browser Cache**: Sometimes cached rules can cause issues. Clear your browser cache and try again.

## Security Best Practices

For production, consider:

1. **Role-based access**: Add doctor role checks for medical data access
2. **Field-level validation**: Validate data structure and types
3. **Rate limiting**: Prevent abuse with rate limiting rules
4. **Audit logging**: Log all access attempts
5. **Data encryption**: Encrypt sensitive health data

## Need Help?

If you continue to have issues:
1. Check Firebase Console → Firestore → Rules for any syntax errors
2. Check Firebase Console → Authentication to ensure users are being created
3. Check browser console for detailed error messages
4. Verify the Firebase project ID matches in `src/config/firebase.js`

