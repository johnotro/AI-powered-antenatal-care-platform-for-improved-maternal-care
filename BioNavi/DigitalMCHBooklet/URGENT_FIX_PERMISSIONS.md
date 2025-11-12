# ⚠️ URGENT: Fix Permission Errors

## The Problem
You're getting "Missing or insufficient permissions" because Firestore security rules haven't been deployed to Firebase.

## Quick Fix (2 minutes)

### Step 1: Open Firebase Console
Go to: **https://console.firebase.google.com/project/bionavi-83d18/firestore/rules**

### Step 2: Copy Rules
I've created two rule files for you:

**Option A: Development Rules (Easier - Use This First)**
- Open `firestore.rules.dev` 
- Copy ALL the content (Ctrl+A, Ctrl+C)

**Option B: Production Rules (More Secure)**
- Open `firestore.rules`
- Copy ALL the content (Ctrl+A, Ctrl+C)

### Step 3: Paste and Publish
1. In Firebase Console, **delete all existing rules** in the editor
2. **Paste** the copied rules
3. Click **"Publish"** button
4. Wait 10-30 seconds for rules to deploy

### Step 4: Test
1. Refresh your browser
2. Try registering a new account
3. Permission errors should be gone!

## Why This Happens

Firestore requires security rules to be explicitly set. By default, Firebase blocks all access for security. You must deploy rules to allow access.

## What the Rules Do

**Development Rules (`firestore.rules.dev`):**
- ✅ Any authenticated user can read/write any data
- ✅ Good for testing and development
- ⚠️ Less secure - use for development only

**Production Rules (`firestore.rules`):**
- ✅ Users can only read/write their own data
- ✅ More secure
- ✅ Better for production

## Still Getting Errors?

1. **Wait 30 seconds** after publishing - rules need time to propagate
2. **Clear browser cache** (Ctrl+Shift+Delete)
3. **Check Firebase Console** → Make sure rules show as "Published"
4. **Check Authentication** - Make sure you're logged in
5. **Check Browser Console** - Look for specific error messages

## Need Help?

If errors persist:
1. Check the browser console for the exact error message
2. Verify rules are published in Firebase Console
3. Make sure you're using the correct Firebase project ID

