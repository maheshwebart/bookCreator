# Firebase Setup Instructions

## Step 1: Create Firebase Project
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Add project" or select your existing project
3. Follow the setup wizard

## Step 2: Enable Firebase Services

### Authentication
1. In Firebase Console, go to **Authentication** > **Sign-in method**
2. Enable **Email/Password**
3. Enable **Google** (recommended for easy sign-in)

### Firestore Database
1. Go to **Firestore Database** > **Create database**
2. Start in **Test mode** (for development)
3. Choose a location closest to your users

### Storage
1. Go to **Storage** > **Get started**
2. Start in **Test mode** (for development)

## Step 3: Get Firebase Configuration
1. Go to **Project Settings** (gear icon) > **Your apps**
2. Click **Web** icon (</>) to create a web app
3. Register your app with a nickname (e.g., "KDP Ebook Generator")
4. Copy the **firebaseConfig** object

## Step 4: Update Environment Variables
1. Copy `/app/frontend/.env.template` to `/app/frontend/.env`
2. Paste your Firebase configuration values:
   ```
   REACT_APP_FIREBASE_API_KEY=AIzaSy...
   REACT_APP_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
   REACT_APP_FIREBASE_PROJECT_ID=your-project-id
   REACT_APP_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
   REACT_APP_FIREBASE_MESSAGING_SENDER_ID=123456789
   REACT_APP_FIREBASE_APP_ID=1:123456789:web:abc123
   ```

## Step 5: Update Firestore Security Rules (Production)

Once you're ready for production, update your Firestore rules:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can only read/write their own data
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Projects belong to users
    match /projects/{projectId} {
      allow read, write: if request.auth != null && request.auth.uid == resource.data.userId;
      allow create: if request.auth != null;
    }
  }
}
```

## Step 6: Update Storage Security Rules (Production)

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /users/{userId}/{allPaths=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

## Firestore Database Collections Structure

Your database will have the following collections:

### `users` collection
```javascript
{
  uid: "firebase-auth-uid",
  email: "user@example.com",
  displayName: "John Doe",
  createdAt: timestamp,
  updatedAt: timestamp
}
```

### `projects` collection
```javascript
{
  id: "project-uuid",
  userId: "firebase-auth-uid",
  originalTopic: "AI for business",
  topicVariations: [
    "AI for Startups: From Idea to Scale",
    "AI for Business Process Optimization"
  ],
  selectedTopic: "AI for Startups: From Idea to Scale",
  chapters: [
    {
      id: "chapter-1",
      title: "Introduction to AI",
      order: 1,
      subsections: [
        { id: "sub-1", title: "What is AI?", content: "..." },
        { id: "sub-2", title: "AI in Business", content: "..." }
      ],
      content: "Full chapter content...",
      edited: false
    }
  ],
  coverData: {
    title: "AI for Startups",
    subtitle: "From Idea to Scale",
    imageUrl: "https://...",
    customPrompt: "Modern tech startup theme"
  },
  status: "draft", // draft | manuscript | published
  createdAt: timestamp,
  updatedAt: timestamp
}
```

## Testing Your Setup

Once configured, the app will:
1. ✅ Allow user registration and login
2. ✅ Store project data in Firestore
3. ✅ Upload generated files to Storage
4. ✅ Generate content using Gemini AI
5. ✅ Create cover images using Nano Banana

## Troubleshooting

**Authentication not working?**
- Check that Email/Password is enabled in Firebase Console
- Verify `.env` file has correct Firebase config

**Firestore permission denied?**
- Make sure you're in Test mode during development
- Check that user is logged in before accessing data

**Storage upload failing?**
- Verify Storage is enabled in Firebase Console
- Check storage rules allow authenticated uploads

---

**Need help?** Check the Firebase documentation: https://firebase.google.com/docs