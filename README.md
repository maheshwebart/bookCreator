# 📚 KDP Ebook Generator - AI-Powered Publishing Platform

An intelligent ebook creation platform that uses AI to help authors create, design, and publish professional ebooks for Kindle Direct Publishing (KDP).

## 🌟 Features

### 🤖 AI-Powered Content Generation
- **Topic Refinement**: Enter a broad topic, AI generates 5 focused variations
- **Chapter Structure**: AI creates comprehensive chapter headlines
- **Table of Contents**: Automatic TOC generation with subsections
- **Content Writing**: AI generates 800-1200 words of quality content per chapter
- **Cover Design**: AI-generated professional cover images using Gemini Nano Banana

### ✍️ Complete Editorial Control
- Edit topic variations before selection
- Customize chapter titles and structure
- Modify table of contents and subsections
- Full content editing for each chapter
- Custom cover prompts for style control

### 📤 Export Options
- **EPUB Format**: KDP-ready reflowable ebook format
- **PDF/HTML**: Print-ready manuscript with proper formatting
- **Cover Images**: Download high-quality cover images

### 🔐 User Management
- Firebase Authentication (Email/Password + Google Sign-in)
- Project management and organization
- Cloud storage for all projects

## 🛠️ Tech Stack

### Frontend
- **React 19** - Modern UI framework
- **Tailwind CSS** - Utility-first styling
- **Radix UI** - Accessible component primitives
- **Firebase SDK** - Authentication, Firestore, Storage
- **React Router** - Client-side routing
- **Axios** - API communication

### Backend
- **FastAPI** - High-performance Python API
- **Gemini 5.2** - AI text generation (via Emergent LLM Key)
- **Nano Banana** - AI cover image generation (Gemini)
- **emergentintegrations** - Unified LLM integration library

### Database & Storage
- **Firebase Firestore** - NoSQL cloud database
- **Firebase Storage** - File storage for covers and exports
- **Firebase Auth** - User authentication

## 🚀 Getting Started

### Prerequisites
- Node.js (v16+)
- Python 3.11+
- Firebase account with project configured

### Installation

1. **Clone the repository**
```bash
cd /app
```

2. **Configure Firebase**
   - Follow instructions in `FIREBASE_SETUP_INSTRUCTIONS.md`
   - Copy `/app/frontend/.env.template` to `/app/frontend/.env`
   - Add your Firebase configuration values

3. **Install Dependencies**

Frontend:
```bash
cd /app/frontend
yarn install
```

Backend:
```bash
cd /app/backend
pip install -r requirements.txt
```

4. **Start Services**
```bash
sudo supervisorctl restart all
```

The application will be available at:
- Frontend: https://epubcreator.preview.emergentagent.com
- Backend API: https://epubcreator.preview.emergentagent.com/api

## 📖 User Journey

### 1. Authentication
- Sign up with email/password or Google
- Secure Firebase authentication

### 2. Topic Generation
- Enter a broad topic (e.g., "AI for business")
- AI generates 5 specific topic variations
- Select the one that fits your vision

### 3. Chapter Structure
- AI generates 5-10 chapter headlines
- Edit and refine chapter titles
- Approve the structure

### 4. Table of Contents
- AI expands each chapter into 4-6 subsections
- Edit subsection titles as needed
- Review complete TOC structure

### 5. Content Generation
- AI generates full content for each chapter (800-1200 words)
- Edit content chapter by chapter
- Navigate between chapters easily

### 6. Save Project
- Project saved to Firebase Firestore
- Access from dashboard anytime

### 7. Cover Design
- Generate AI-powered cover images
- Customize with title, subtitle, and style prompts
- Download cover in multiple formats

### 8. Export & Publish
- Export as EPUB for KDP ebook publishing
- Export as PDF/HTML for paperback manuscript
- Download professional cover images

## 🗂️ Project Structure

```
/app/
├── backend/
│   ├── server.py              # FastAPI application with AI endpoints
│   ├── requirements.txt       # Python dependencies
│   └── .env                   # Backend environment variables
├── frontend/
│   ├── src/
│   │   ├── components/        # Reusable UI components
│   │   ├── contexts/          # React contexts (Auth)
│   │   ├── lib/               # Utilities (Firebase config)
│   │   ├── pages/             # Page components
│   │   │   ├── Login.js
│   │   │   ├── Signup.js
│   │   │   ├── Dashboard.js
│   │   │   ├── CreateEbook.js
│   │   │   └── ProjectView.js
│   │   ├── services/          # API services
│   │   │   ├── aiService.js       # AI API calls
│   │   │   └── firestoreService.js # Firestore operations
│   │   ├── App.js             # Main app with routing
│   │   └── index.js           # Entry point
│   ├── package.json           # Node dependencies
│   └── .env                   # Frontend environment variables
└── FIREBASE_SETUP_INSTRUCTIONS.md  # Firebase setup guide
```

## 🔑 Environment Variables

### Frontend (.env)
```
REACT_APP_BACKEND_URL=https://your-backend-url.com
REACT_APP_FIREBASE_API_KEY=your-api-key
REACT_APP_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
REACT_APP_FIREBASE_PROJECT_ID=your-project-id
REACT_APP_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
REACT_APP_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
REACT_APP_FIREBASE_APP_ID=your-app-id
```

### Backend (.env)
```
EMERGENT_LLM_KEY=your-emergent-key
CORS_ORIGINS=https://your-frontend-url.com
```

## 🎨 Key Features Explained

### AI Content Generation
Powered by **Gemini 5.2**, the platform generates:
- Focused topic variations from broad concepts
- Well-structured chapter outlines
- Detailed subsections for each chapter
- Professional, engaging content (800-1200 words per chapter)

### Cover Design with Nano Banana
- AI-generated professional cover images
- Customizable with style prompts
- Optimized for KDP requirements
- High-resolution output for print and digital

### Firebase Integration
- **Authentication**: Secure user management
- **Firestore**: Real-time project database
- **Storage**: Cloud storage for generated assets

## 📋 API Endpoints

### AI Generation Endpoints

**POST /api/generate-topics**
- Generates topic variations from broad topic
- Input: `{ "topic": "AI for business" }`
- Output: `{ "variations": [...] }`

**POST /api/generate-headlines**
- Generates chapter headlines
- Input: `{ "topic": "...", "num_chapters": 7 }`
- Output: `{ "headlines": [...] }`

**POST /api/generate-toc**
- Generates chapter subsections
- Input: `{ "topic": "...", "chapter_title": "..." }`
- Output: `{ "subsections": [...] }`

**POST /api/generate-content**
- Generates chapter content
- Input: `{ "topic": "...", "chapter_title": "...", "subsections": [...] }`
- Output: `{ "content": "..." }`

**POST /api/generate-cover**
- Generates cover image
- Input: `{ "title": "...", "subtitle": "...", "custom_prompt": "..." }`
- Output: `{ "image_base64": "...", "mime_type": "..." }`

## 🔒 Security

- Firebase Authentication for user management
- Firestore security rules for data protection
- API key stored securely in backend environment
- CORS configured for frontend-backend communication

## 🧪 Testing

The application includes comprehensive test IDs for automated testing:
- Authentication flows
- Project creation workflow
- Content editing
- Cover generation
- Export functionality

## 📝 Firestore Data Model

### Users Collection
```javascript
{
  uid: "firebase-auth-uid",
  email: "user@example.com",
  displayName: "John Doe",
  createdAt: "2025-01-29T...",
  updatedAt: "2025-01-29T..."
}
```

### Projects Collection
```javascript
{
  id: "project-uuid",
  userId: "firebase-auth-uid",
  originalTopic: "AI for business",
  topicVariations: [...],
  selectedTopic: "AI for Startups: From Idea to Scale",
  chapters: [
    {
      id: "chapter-1",
      title: "Introduction to AI",
      order: 1,
      subsections: [...],
      content: "...",
      edited: false
    }
  ],
  coverData: {
    title: "...",
    subtitle: "...",
    imageUrl: "...",
    customPrompt: "..."
  },
  status: "draft", // draft | manuscript | published
  createdAt: "2025-01-29T...",
  updatedAt: "2025-01-29T..."
}
```

## 🤝 Contributing

This is a production application built with Emergent AI. For issues or feature requests, please contact support.

## 📄 License

Proprietary - All rights reserved

## 🙋 Support

For setup help, refer to:
- `FIREBASE_SETUP_INSTRUCTIONS.md` - Firebase configuration guide
- Backend logs: `/var/log/supervisor/backend.*.log`
- Frontend logs: `/var/log/supervisor/frontend.*.log`

## 🎯 Roadmap

- [ ] DOCX import for existing manuscripts
- [ ] Advanced EPUB customization
- [ ] Direct KDP API integration
- [ ] Multiple cover template styles
- [ ] Collaborative editing
- [ ] Version history
- [ ] Publishing analytics

---

**Built with ❤️ using Emergent AI Platform**
