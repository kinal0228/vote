# InspireRise Global Awards - Setup Guide

This guide will help you set up the voting platform with Neon database integration and image upload functionality.

## 🚀 Quick Start

### 1. Prerequisites
- Node.js (v18 or higher)
- A Neon database account
- Git

### 2. Install Dependencies
```bash
npm install
```

### 3. Set Up Neon Database

1. **Create a Neon Account**
   - Go to [neon.tech](https://neon.tech)
   - Sign up for a free account
   - Create a new project

2. **Get Your Database URL**
   - Copy your connection string from the Neon dashboard
   - It should look like: `postgresql://username:password@ep-xxx-xxx.us-east-1.aws.neon.tech/neondb?sslmode=require`

3. **Create Environment File**
   ```bash
   cp env.example .env
   ```
   
4. **Update .env File**
   ```env
   DATABASE_URL=postgresql://username:password@ep-xxx-xxx.us-east-1.aws.neon.tech/neondb?sslmode=require
   VITE_DATABASE_URL=postgresql://username:password@ep-xxx-xxx.us-east-1.aws.neon.tech/neondb?sslmode=require
   ```

### 4. Initialize Database
```bash
npm run setup-db
```

This will create all necessary tables and insert default data.

### 5. Start Development Server
```bash
npm run dev
```

### 6. Create Admin Account
1. Visit `http://localhost:5173/admin/signup`
2. Create your first admin account
3. Use this account to manage the voting platform

## 🎯 Features Implemented

### ✅ Neon Database Integration
- **PostgreSQL Database**: Full Neon database integration
- **Schema**: Complete database schema with proper relationships
- **API Layer**: All components now use database instead of local storage
- **Real-time Data**: Live updates across all components

### ✅ Image Upload System
- **File Upload**: Admin can upload nominee photos directly
- **Image Validation**: File type and size validation
- **Preview**: Real-time image preview before upload
- **Fallback**: Manual URL input as backup option
- **Storage**: Local storage for demo (easily replaceable with cloud storage)

### ✅ Enhanced Admin Dashboard
- **Image Management**: Upload and manage nominee photos
- **Database Operations**: All CRUD operations use Neon database
- **Real-time Updates**: Live data synchronization
- **Error Handling**: Comprehensive error handling

## 📁 Project Structure

```
src/
├── lib/
│   ├── neon-db.ts          # Neon database operations
│   ├── database-api.ts     # API layer for components
│   ├── image-upload.ts     # Image upload utilities
│   └── database.ts         # Legacy local storage (deprecated)
├── components/
│   ├── AdminDashboard.tsx  # Enhanced with image upload
│   ├── VotingPage.tsx      # Updated for database
│   ├── PaymentModal.tsx    # Updated for database
│   ├── VerificationPage.tsx # Updated for database
│   ├── AdminLogin.tsx      # Updated for database
│   └── AdminSignUp.tsx     # Updated for database
└── scripts/
    └── setup-database.mjs  # Database initialization script
```

## 🔧 Configuration

### Environment Variables
- `DATABASE_URL`: Neon database connection string
- `VITE_DATABASE_URL`: Client-side database URL (for Vite)
- `VITE_DEV_ADMIN_EMAIL`: Development admin email
- `VITE_DEV_ADMIN_NAME`: Development admin name

### Image Upload Settings
- **Max File Size**: 5MB
- **Allowed Types**: JPEG, PNG, WebP
- **Storage**: Local storage (demo) - easily replaceable with cloud storage

## 🚀 Production Deployment

### 1. Cloud Storage Integration
Replace local image storage with cloud storage:

```typescript
// In src/lib/image-upload.ts
// Replace uploadImage function with cloud storage integration
// Examples: AWS S3, Cloudinary, Supabase Storage
```

### 2. Security Enhancements
- Hash admin passwords with bcrypt
- Add proper authentication middleware
- Implement rate limiting
- Add input validation and sanitization

### 3. Environment Setup
- Set up production environment variables
- Configure CORS settings
- Set up SSL certificates

## 🐛 Troubleshooting

### Database Connection Issues
1. Verify your DATABASE_URL is correct
2. Check if your Neon database is active
3. Ensure your IP is whitelisted (if required)

### Image Upload Issues
1. Check file size (must be < 5MB)
2. Verify file type (JPEG, PNG, WebP only)
3. Check browser console for errors

### Build Issues
1. Run `npm run typecheck` to check TypeScript errors
2. Run `npm run lint` to check ESLint errors
3. Ensure all dependencies are installed

## 📞 Support

If you encounter any issues:
1. Check the browser console for errors
2. Verify your environment variables
3. Ensure your Neon database is properly configured
4. Check the terminal for any error messages

## 🎉 Next Steps

1. **Test the Application**: Create nominees and test voting
2. **Customize Styling**: Modify the UI to match your brand
3. **Add Features**: Implement additional functionality as needed
4. **Deploy**: Deploy to your preferred hosting platform

Your voting platform is now ready with full database integration and image upload functionality! 🚀




