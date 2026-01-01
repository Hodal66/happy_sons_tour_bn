# User Authentication Setup - Complete Integration Guide

## ✅ Admin User Configuration

### Admin Credentials
- **Email**: `mhthodol@gmail.com`
- **Password**: `Mhthodol@2024%`
- **Role**: `admin` (lowercase)
- **Status**: Active, Email Verified

## 🔧 Backend Configuration

### 1. User Model (`src/models/User.model.ts`)
- **Role Enum**: `['admin', 'user', 'agent']` (lowercase)
- **Fields**: email, password, firstName, lastName, role, isActive, emailVerified

### 2. Seed Users Script (`src/scripts/seedUsers.ts`)
Updated with:
- Admin user: `mhthodol@gmail.com` / `Mhthodol@2024%` / `admin`
- Agent user: `agent@travelservices.com` / `agent123456` / `agent`
- Regular user: `user@travelservices.com` / `user123456` / `user`

**To seed users:**
```bash
cd travel-services-platform-bn
ts-node src/scripts/seedUsers.ts
```

### 3. Authentication Resolvers (`src/resolvers/auth/Auth.resolvers.ts`)
- ✅ JWT token includes `role` field
- ✅ Role is normalized to lowercase
- ✅ Login returns user with role
- ✅ Register creates user with default role 'user'

### 4. User Helper (`src/utils/user.helper.ts`)
- ✅ `formatUserResponse()` normalizes role to lowercase
- ✅ Ensures consistent role format across API

### 5. Auth Middleware (`src/middleware/auth.ts`)
- ✅ Extracts role from JWT token
- ✅ Normalizes role to lowercase
- ✅ Returns user context with role

## 🎨 Frontend Configuration

### 1. User Types (`src/types/users/user.ts`)
- **UserRole**: `'user' | 'agent' | 'admin' | 'super_admin'`
- **ROLE_ROUTES**: Maps roles to dashboard routes
- **ROLE_HIERARCHY**: Defines role permissions

### 2. Auth Context (`src/contexts/AuthContext.tsx`)
- ✅ Handles login/register/logout
- ✅ Stores user and token in localStorage
- ✅ Returns user with role from API

### 3. Admin Context (`src/contexts/AdminContext.tsx`)
- ✅ Checks if user has admin role
- ✅ Verifies `user.role === 'admin' || user.role === 'super_admin'`
- ✅ Provides `isAdmin` boolean

### 4. Admin Protected Route (`src/routes/AdminProtectedRoute.tsx`)
- ✅ Checks authentication
- ✅ Checks admin role via `useAdmin()` hook
- ✅ Redirects non-admins to home

### 5. Login Form (`src/components/auth/LoginForm.tsx`)
- ✅ Redirects based on role:
  - `admin` or `super_admin` → `/admin/dashboard`
  - `agent` → `/agent/dashboard`
  - `user` → `/universal_user`

## 🔐 Role-Based Access Control

### Role Hierarchy
1. **user** (Level 1) - Regular users
2. **agent** (Level 2) - Agents
3. **admin** (Level 3) - Administrators
4. **super_admin** (Level 4) - Super Administrators

### Role Checks
- **Backend**: Role stored in database as lowercase
- **Frontend**: Role checked as lowercase
- **JWT**: Role included in token payload

## 📋 Setup Instructions

### Step 1: Seed Admin User
```bash
cd travel-services-platform-bn
ts-node src/scripts/seedUsers.ts
```

This will create:
- Admin: `mhthodol@gmail.com` / `Mhthodol@2024%`
- Agent: `agent@travelservices.com` / `agent123456`
- User: `user@travelservices.com` / `user123456`

### Step 2: Start Backend
```bash
cd travel-services-platform-bn
npm run dev
```

### Step 3: Start Frontend
```bash
cd travel-services-platform-fn
npm run dev
```

### Step 4: Login as Admin
1. Navigate to `/admin/login` or `/login`
2. Enter:
   - Email: `mhthodol@gmail.com`
   - Password: `Mhthodol@2024%`
3. Should redirect to `/admin/dashboard`

## ✅ Verification Checklist

- [x] Admin user seeded with correct email and password
- [x] Role is lowercase 'admin' in database
- [x] JWT token includes role
- [x] Backend normalizes role to lowercase
- [x] Frontend checks role correctly
- [x] Admin protected routes work
- [x] Role-based redirects work
- [x] All role levels (user, agent, admin) configured

## 🧪 Testing

### Test Admin Login
1. Go to login page
2. Enter `mhthodol@gmail.com` / `Mhthodol@2024%`
3. Should redirect to `/admin/dashboard`
4. Should see admin dashboard

### Test Agent Login
1. Go to login page
2. Enter `agent@travelservices.com` / `agent123456`
3. Should redirect to `/agent/dashboard`

### Test User Login
1. Go to login page
2. Enter `user@travelservices.com` / `user123456`
3. Should redirect to `/universal_user`

## 🔍 Troubleshooting

### Issue: "Invalid credentials"
- Check if user exists in database
- Verify password is correct
- Check if user is active (`isActive: true`)

### Issue: "Not redirecting to admin dashboard"
- Check user role in database (should be 'admin')
- Check browser console for errors
- Verify AdminContext is working
- Check if AdminProvider wraps the app

### Issue: "Access denied"
- Verify user role is 'admin' (not 'ADMIN')
- Check AdminProtectedRoute is working
- Verify isAdmin hook returns true

## 📝 Notes

- All roles are stored in lowercase in the database
- JWT tokens include the role for quick access
- Frontend normalizes role checks to lowercase
- Admin routes are protected by AdminProtectedRoute component
- Role-based redirects happen automatically after login

