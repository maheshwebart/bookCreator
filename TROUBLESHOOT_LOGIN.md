# 🔍 Firebase Login Troubleshooting Guide

## Step 1: Test Firebase Connection

I've created a dedicated test page to diagnose the issue:

**Test Page URL:** https://epubcreator.preview.emergentagent.com/test-firebase.html

### What to do:
1. Open the test page in your browser
2. Click **"Check Config"** - verify all fields show ✅
3. Try **"Sign Up"** with the pre-filled test credentials
4. Check the **Debug Log** at the bottom for any errors

---

## Step 2: Check Firebase Console

Go to: https://console.firebase.google.com/project/ebook-and-paper-back/authentication/users

### Verify:
- [ ] **Authentication is enabled** (you should see "Users" tab)
- [ ] **Email/Password is enabled** (Sign-in method tab)
- [ ] You see the "Users" and "Sign-in method" tabs

---

## Step 3: Common Issues & Solutions

### Issue 1: "auth/operation-not-allowed"
**Cause:** Email/Password provider not enabled
**Fix:** 
1. Go to Firebase Console → Authentication → Sign-in method
2. Enable "Email/Password" provider
3. Save and try again

### Issue 2: "auth/invalid-api-key"
**Cause:** API key mismatch
**Fix:** 
1. Verify API key in Firebase Console matches .env file
2. Check: https://console.firebase.google.com/project/ebook-and-paper-back/settings/general

### Issue 3: "auth/network-request-failed"
**Cause:** Browser blocking Firebase requests
**Fix:**
1. Disable browser extensions (especially ad blockers)
2. Try in Incognito/Private mode
3. Clear browser cache

### Issue 4: "auth/popup-blocked" (for Google Sign-in)
**Cause:** Browser blocking popups
**Fix:** Allow popups for this site

### Issue 5: No error message, just fails silently
**Cause:** JavaScript error or Firebase not initialized
**Fix:** 
1. Open browser Developer Tools (F12)
2. Check Console tab for errors
3. Take a screenshot and share with me

---

## Step 4: Manual Test via Browser Console

Open the main app: https://epubcreator.preview.emergentagent.com

1. Press **F12** to open Developer Tools
2. Go to **Console** tab
3. Try signup/login
4. Look for RED error messages

Common errors you might see:
- `Firebase: Error (auth/operation-not-allowed)` → Enable Email/Password in Console
- `Firebase: Error (auth/invalid-email)` → Check email format
- `Firebase: Error (auth/weak-password)` → Use password with 6+ characters
- `Firebase: Error (auth/email-already-in-use)` → User exists, try login instead

---

## Step 5: What to Share with Me

If still having issues, please share:

1. **Screenshot of browser Console (F12 → Console tab)** after trying to sign up
2. **Screenshot of Firebase Console** → Authentication → Sign-in method tab
3. **What happens exactly?**
   - Button doesn't respond?
   - Error message shown?
   - Page reloads?
   - Nothing happens?

---

## Quick Verification Checklist

- [ ] Opened https://epubcreator.preview.emergentagent.com/test-firebase.html
- [ ] Clicked "Check Config" - all show ✅
- [ ] Firebase Console shows Authentication is enabled
- [ ] Email/Password provider is enabled (green toggle)
- [ ] Tried signup with test credentials
- [ ] Checked browser Console (F12) for errors

---

## Expected Behavior (When Working)

### Signup:
1. Fill form with email, password, name
2. Click "Sign Up"
3. See success message
4. Redirected to Dashboard
5. New user appears in Firebase Console → Authentication → Users

### Login:
1. Fill form with email, password
2. Click "Sign In"
3. See success message
4. Redirected to Dashboard

---

## Still Not Working?

Try this direct Firebase test in your browser console:

1. Go to: https://epubcreator.preview.emergentagent.com
2. Press F12 → Console tab
3. Paste this code and press Enter:

```javascript
// Quick Firebase test
import('https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js')
  .then(({ initializeApp }) => {
    const app = initializeApp({
      apiKey: "AIzaSyAmwGZYAYOK-yBzQTPRymIcuBtlCCr_iKY",
      authDomain: "ebook-and-paper-back.firebaseapp.com",
      projectId: "ebook-and-paper-back"
    });
    console.log('✅ Firebase initialized:', app.name);
  })
  .catch(err => console.error('❌ Error:', err));
```

If you see `✅ Firebase initialized: [DEFAULT]`, Firebase connection is working.

---

## Need More Help?

Please provide:
1. Screenshot of test-firebase.html page after trying signup
2. Screenshot of browser Console (F12) showing any errors
3. Screenshot of Firebase Console Authentication page

I'll diagnose the exact issue and fix it! 🔧
