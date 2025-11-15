# Troubleshooting: "Failed to load data" Error

## Common Causes & Solutions

### 1. ⚠️ Firestore Indexes Not Created (Most Common)

**Error**: "The query requires an index"

**Solution**:
1. **Click the links** in your browser console error messages
2. Or go to: https://console.firebase.google.com/project/digital-mch/firestore/indexes
3. Click "Create Index" for each missing index
4. **Wait 2-5 minutes** for indexes to build
5. Refresh your app

**Quick Links** (from error messages):
- Check browser console for clickable index creation links
- Or see `QUICK_FIX_INDEXES.md` for all direct links

### 2. 🔐 Firestore Security Rules Not Deployed

**Error**: "Missing or insufficient permissions"

**Solution**:
1. Go to: https://console.firebase.google.com/project/digital-mch/firestore/rules
2. Copy rules from `firestore.rules.dev`
3. Paste and click "Publish"
4. Wait 10-30 seconds
5. Refresh app

### 3. 👤 User Not Authenticated

**Error**: "Profile not found" or "User not authenticated"

**Solution**:
- Make sure you're logged in
- Try logging out and logging back in
- Check that your account exists in Firebase Console → Authentication → Users

### 4. 📊 No Profile Data

**Error**: "No profile data found"

**Solution**:
- Complete your registration first
- Make sure registration was successful
- Check Firebase Console → Firestore → Data to see if your profile exists

### 5. 🌐 Network Issues

**Error**: Generic "Failed to load data"

**Solution**:
- Check your internet connection
- Try refreshing the page
- Check browser console for specific errors
- Verify Firebase project is active

## Step-by-Step Debugging

### Step 1: Check Browser Console
1. Open browser DevTools (F12)
2. Go to "Console" tab
3. Look for specific error messages
4. Click any index creation links if present

### Step 2: Check Firebase Console
1. Go to: https://console.firebase.google.com/project/digital-mch
2. Check **Authentication** → **Users** (are you logged in?)
3. Check **Firestore Database** → **Data** (does your profile exist?)
4. Check **Firestore Database** → **Indexes** (are indexes building/enabled?)
5. Check **Firestore Database** → **Rules** (are rules deployed?)

### Step 3: Verify Configuration
1. Check `.env` file has correct Firebase config
2. Verify `VITE_FIREBASE_PROJECT_ID` matches your Firebase project
3. Restart dev server if you changed `.env`

### Step 4: Test Authentication
1. Try logging out and back in
2. Check if you can see your profile in Firebase Console
3. Verify your user ID matches the document ID in Firestore

## Quick Checklist

- [ ] Firestore indexes created and enabled?
- [ ] Firestore security rules deployed?
- [ ] User authenticated?
- [ ] Profile exists in Firestore?
- [ ] `.env` file configured correctly?
- [ ] Internet connection working?
- [ ] Firebase project active?

## Still Having Issues?

1. **Check specific error** in browser console
2. **Check Firebase Console** for data/rules/indexes
3. **Try logging out and back in**
4. **Clear browser cache** and refresh
5. **Check network tab** in DevTools for failed requests

## Getting Help

When asking for help, provide:
- Exact error message from console
- Screenshot of Firebase Console → Firestore → Indexes
- Screenshot of Firebase Console → Firestore → Rules
- Whether you're logged in
- What you were trying to do when error occurred












