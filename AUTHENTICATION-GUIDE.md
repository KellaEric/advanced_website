# KELLASTECH Authentication System Guide

## Overview

The KELLASTECH website includes a complete authentication system allowing students to register, login, and access their personal dashboard. Admins can manage all users and view detailed statistics.

## 🔐 Features

- **Secure Password Hashing** - bcrypt with salt rounds
- **JWT Authentication** - Stateless token-based auth
- **Role-Based Access Control** - Student and Admin roles
- **Session Management** - 7-day token expiry
- **Password Strength Indicator** - Visual feedback on signup
- **Protected Routes** - Middleware-based protection

---

## 👥 User Roles

### Student Role
- Register via signup form
- Login to personal dashboard
- View profile information
- Track programme enrollment
- Access learning resources

### Admin Role
- Full system access
- View all students
- Manage user accounts
- View all submissions
- Export data to CSV
- Suspend/activate users

---

## 🚀 Getting Started

### For Students

1. **Sign Up**
   - Go to https://yoursite.com/signup.html
   - Fill in personal details
   - Choose your programme
   - Create a secure password (min 8 characters)
   - Submit registration

2. **Login**
   - Go to https://yoursite.com/login.html
   - Enter email and password
   - Click Login
   - Redirected to dashboard

3. **Dashboard**
   - View profile information
   - See programme details
   - Track enrollment status
   - Access quick links

### For Admins

1. **Default Admin Account**
   - Email: admin@kellastech.com
   - Password: admin123
   - ⚠️ Change this immediately!

2. **Login**
   - Same login page as students
   - Automatically redirected to admin dashboard

3. **Admin Dashboard**
   - View all registered students
   - See course selections
   - Manage user status
   - Export student data
   - View all applications

---

## 🔧 Technical Details

### Password Security

**Hashing Algorithm**: bcrypt
**Salt Rounds**: 10
**Minimum Length**: 8 characters

Passwords are never stored in plain text. They are hashed using bcrypt before being saved to the database.

### JWT Tokens

**Algorithm**: HS256
**Expiry**: 7 days
**Storage**: localStorage (client-side)

Token payload includes:
```json
{
  "id": 123,
  "email": "user@example.com",
  "role": "student",
  "iat": 1234567890,
  "exp": 1234567890
}
```

### Protected Routes

All admin routes require:
1. Valid JWT token in Authorization header
2. Admin role in token payload

Example request:
```javascript
fetch('/api/admin/students', {
  headers: {
    'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
  }
})
```

---

## 📋 API Endpoints

### Authentication

**POST /api/auth/signup**
```json
Request:
{
  "first_name": "John",
  "last_name": "Doe",
  "email": "john@example.com",
  "phone": "0201234567",
  "password": "SecurePass123",
  "programme": "Python Programming"
}

Response:
{
  "success": true,
  "message": "Account created successfully",
  "userId": 42
}
```

**POST /api/auth/login**
```json
Request:
{
  "email": "john@example.com",
  "password": "SecurePass123"
}

Response:
{
  "success": true,
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 42,
    "first_name": "John",
    "last_name": "Doe",
    "email": "john@example.com",
    "phone": "0201234567",
    "programme": "Python Programming",
    "role": "student",
    "enrollment_date": "2026-02-01T12:00:00.000Z"
  }
}
```

**GET /api/auth/profile**
```
Headers:
  Authorization: Bearer <token>

Response:
{
  "success": true,
  "user": { /* user object */ }
}
```

### Admin Endpoints

**GET /api/admin/students**
Returns all students with their selected programmes.

**GET /api/admin/users**
Returns all users (students + admins).

**PUT /api/admin/users/:id/status**
Update user status (active/suspended).

**DELETE /api/admin/users/:id**
Delete a user account.

---

## 🎨 Frontend Integration

### Login Form
```javascript
const response = await fetch('/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password })
});

const { token, user } = await response.json();

// Store in localStorage
localStorage.setItem('kellastech_token', token);
localStorage.setItem('kellastech_user', JSON.stringify(user));

// Redirect based on role
if (user.role === 'admin') {
  window.location.href = 'admin.html';
} else {
  window.location.href = 'dashboard.html';
}
```

### Protecting Pages
```javascript
function checkAuth() {
  const token = localStorage.getItem('kellastech_token');
  if (!token) {
    window.location.href = 'login.html';
    return false;
  }
  return true;
}

// Call on page load
document.addEventListener('DOMContentLoaded', checkAuth);
```

### Making Authenticated Requests
```javascript
const token = localStorage.getItem('kellastech_token');

const response = await fetch('/api/admin/students', {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});
```

### Logout
```javascript
function logout() {
  localStorage.removeItem('kellastech_token');
  localStorage.removeItem('kellastech_user');
  window.location.href = 'login.html';
}
```

---

## 🔒 Security Best Practices

### Production Checklist

- [ ] **Change default admin password**
- [ ] **Set strong JWT_SECRET** in .env
- [ ] **Enable HTTPS** (SSL/TLS)
- [ ] **Add rate limiting** to auth endpoints
- [ ] **Implement password reset** functionality
- [ ] **Add email verification** for new accounts
- [ ] **Enable CSRF protection**
- [ ] **Set secure cookie flags** if using cookies
- [ ] **Add account lockout** after failed attempts
- [ ] **Log authentication events**

### JWT_SECRET

Generate a strong secret key:
```bash
# Using Node.js
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

# Using OpenSSL
openssl rand -hex 64
```

Add to `.env`:
```
JWT_SECRET=your_generated_secret_here
```

### Password Policy

Current requirements:
- Minimum 8 characters
- Recommended: Include uppercase, lowercase, numbers, symbols

To enforce stricter policies, update validation in `signup.html` and `server.js`.

---

## 📊 Database Schema

### users table
```sql
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    phone TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    programme TEXT NOT NULL,
    role TEXT DEFAULT 'student',
    status TEXT DEFAULT 'active',
    enrollment_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    last_login DATETIME,
    ip_address TEXT
);
```

### Indexes
```sql
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_status ON users(status);
```

---

## 🐛 Troubleshooting

### Login Issues

**Problem**: "Invalid email or password"
- Check email is correct (case-sensitive)
- Verify password is correct
- Ensure account exists (check admin dashboard)

**Problem**: Token expired
- Token expires after 7 days
- User must login again
- Automatic redirect to login page

**Problem**: Admin access denied
- Verify user role is 'admin' in database
- Check token is valid
- Clear localStorage and login again

### Signup Issues

**Problem**: "Email already registered"
- Email must be unique
- Use different email or reset existing account

**Problem**: "Password too short"
- Minimum 8 characters required
- Check password field

### Database Issues

**Problem**: Admin account not created
- Check server logs for errors
- Manually create admin:
```sql
-- Hash password first using bcrypt
INSERT INTO users (first_name, last_name, email, phone, password_hash, programme, role)
VALUES ('Admin', 'User', 'admin@kellastech.com', '0000000000', 'HASHED_PASSWORD', 'N/A', 'admin');
```

---

## 🔄 Password Reset (Future Enhancement)

To add password reset functionality:

1. Add reset token column to users table
2. Create password reset request endpoint
3. Send email with reset link
4. Create password reset form
5. Verify token and update password

Example implementation:
```javascript
// POST /api/auth/forgot-password
// Send reset email with token

// POST /api/auth/reset-password
// Verify token and update password
```

---

## 📧 Email Integration

When email is configured, users receive:
- Welcome email on signup
- Login notification (optional)
- Password reset link (when implemented)

Configure in `.env`:
```
EMAIL_USER=kellastechnology@gmail.com
EMAIL_PASS=your_app_specific_password
```

---

## 🎓 Student Features Roadmap

Future enhancements:
- [ ] Course progress tracking
- [ ] Assignment submission
- [ ] Grade viewing
- [ ] Certificate downloads
- [ ] Payment integration
- [ ] Live class schedule
- [ ] Mentor messaging
- [ ] Resource library

---

## 👑 Admin Features

Current capabilities:
- ✅ View all students
- ✅ See programme selections
- ✅ Suspend/activate accounts
- ✅ Export student data
- ✅ View enrollment statistics
- ✅ Manage applications
- ✅ View contact submissions

---

## 📞 Support

For authentication issues:
- Email: kellastechnology@gmail.com
- Phone: 0201926457 / 0547983235

---

**Last Updated**: February 2026
**Version**: 1.0.0
