# Database Documentation - KELLASTECH

## Overview
The KELLASTECH application uses SQLite3 for data persistence. This document outlines the database schema, tables, and API endpoints.

## Database File
- **Location**: `./kellastech.db`
- **Type**: SQLite3
- **Auto-initialization**: Database and tables are created automatically on first run

---

## Database Tables

### 1. Users Table
Stores user account information and authentication data.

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
)
```

**Fields**:
- `id`: Unique user identifier
- `first_name`, `last_name`: User's name
- `email`: Unique email address
- `phone`: Contact phone number
- `password_hash`: Bcrypt hashed password
- `programme`: Enrolled programme/course
- `role`: 'student' or 'admin'
- `status`: 'active' or 'suspended'
- `enrollment_date`: Registration timestamp
- `last_login`: Last login timestamp
- `ip_address`: Registration IP address

**Roles**:
- `student`: Regular student account with limited access
- `admin`: Administrator with full system access

---

### 2. Courses Table
Stores available courses and programmes.

```sql
CREATE TABLE courses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    instructor TEXT,
    duration_weeks INTEGER,
    skill_level TEXT,
    capacity INTEGER,
    enrolled_count INTEGER DEFAULT 0,
    start_date DATETIME,
    end_date DATETIME,
    status TEXT DEFAULT 'active',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
)
```

**Fields**:
- `id`: Unique course identifier
- `title`: Course name
- `description`: Course description
- `instructor`: Instructor name
- `duration_weeks`: Course duration in weeks
- `skill_level`: 'Beginner', 'Intermediate', 'Advanced'
- `capacity`: Maximum number of students
- `enrolled_count`: Current enrollment count
- `start_date`, `end_date`: Course dates
- `status`: 'active' or 'inactive'

---

### 3. Enrollments Table
Tracks student enrollment in courses.

```sql
CREATE TABLE enrollments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    course_id INTEGER NOT NULL,
    enrollment_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    completion_status TEXT DEFAULT 'in-progress',
    progress_percentage INTEGER DEFAULT 0,
    completion_date DATETIME,
    certificate_issued INTEGER DEFAULT 0,
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(course_id) REFERENCES courses(id),
    UNIQUE(user_id, course_id)
)
```

**Fields**:
- `id`: Unique enrollment identifier
- `user_id`: Reference to user
- `course_id`: Reference to course
- `enrollment_date`: When user enrolled
- `completion_status`: 'in-progress', 'completed', 'dropped'
- `progress_percentage`: 0-100
- `completion_date`: When completed
- `certificate_issued`: 0 (no) or 1 (yes)

---

### 4. User Progress Table
Tracks detailed progress for each course.

```sql
CREATE TABLE user_progress (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    course_id INTEGER NOT NULL,
    lesson_completed INTEGER DEFAULT 0,
    total_lessons INTEGER,
    last_activity DATETIME DEFAULT CURRENT_TIMESTAMP,
    quiz_scores TEXT,
    assignment_scores TEXT,
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(course_id) REFERENCES courses(id)
)
```

**Fields**:
- `lesson_completed`: Number of completed lessons
- `total_lessons`: Total lessons in course
- `last_activity`: Last interaction timestamp
- `quiz_scores`: JSON array of quiz scores
- `assignment_scores`: JSON array of assignment scores

---

### 5. Contact Submissions Table
Stores form submissions from the contact form.

```sql
CREATE TABLE contact_submissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    programme TEXT,
    message TEXT NOT NULL,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    status TEXT DEFAULT 'new',
    ip_address TEXT
)
```

---

### 6. Newsletter Subscriptions Table
Manages newsletter subscribers.

```sql
CREATE TABLE newsletter_subscriptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    name TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    status TEXT DEFAULT 'active',
    ip_address TEXT
)
```

---

### 7. Applications Table
Stores course applications.

```sql
CREATE TABLE applications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    programme TEXT NOT NULL,
    education_level TEXT,
    occupation TEXT,
    motivation TEXT,
    laptop_available TEXT,
    payment_option TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    status TEXT DEFAULT 'pending',
    ip_address TEXT
)
```

---

### 8. Activity Logs Table
Tracks user actions for audit purposes.

```sql
CREATE TABLE activity_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    action TEXT NOT NULL,
    description TEXT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    ip_address TEXT,
    FOREIGN KEY(user_id) REFERENCES users(id)
)
```

**Common Actions**:
- `COURSE_ENROLLMENT`: User enrolled in a course
- `PROGRESS_UPDATE`: User progress updated
- `COURSE_COMPLETED`: User completed a course
- `LOGIN`: User logged in
- `LOGOUT`: User logged out

---

## API Endpoints

### Authentication Routes

#### Sign Up
```
POST /api/auth/signup
Content-Type: application/json

{
    "first_name": "John",
    "last_name": "Doe",
    "email": "john@example.com",
    "phone": "+233123456789",
    "password": "securePassword123",
    "programme": "Python Programming Basics"
}
```

#### Login
```
POST /api/auth/login
Content-Type: application/json

{
    "email": "john@example.com",
    "password": "securePassword123"
}
```

**Response**:
```json
{
    "success": true,
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "user": {
        "id": 1,
        "first_name": "John",
        "last_name": "Doe",
        "email": "john@example.com",
        "role": "student"
    }
}
```

---

### Course Routes

#### Get All Courses
```
GET /api/courses
```

**Response**:
```json
{
    "success": true,
    "courses": [
        {
            "id": 1,
            "title": "Python Programming Basics",
            "description": "Learn Python fundamentals...",
            "instructor": "John Doe",
            "duration_weeks": 8,
            "skill_level": "Beginner",
            "capacity": 50,
            "enrolled_count": 25,
            "status": "active"
        }
    ]
}
```

#### Get Course Details
```
GET /api/courses/:id
```

#### Add New Course (Admin Only)
```
POST /api/admin/courses
Authorization: Bearer <token>
Content-Type: application/json

{
    "title": "Advanced Python",
    "description": "Advanced Python concepts...",
    "instructor": "Jane Smith",
    "duration_weeks": 12,
    "skill_level": "Advanced",
    "capacity": 30
}
```

#### Update Course (Admin Only)
```
PUT /api/admin/courses/:id
Authorization: Bearer <token>
Content-Type: application/json

{
    "title": "Advanced Python",
    "description": "Updated description...",
    "instructor": "Jane Smith",
    "duration_weeks": 12,
    "skill_level": "Advanced",
    "capacity": 35,
    "status": "active"
}
```

---

### Enrollment Routes

#### Get User's Enrollments
```
GET /api/user/enrollments
Authorization: Bearer <token>
```

**Response**:
```json
{
    "success": true,
    "enrollments": [
        {
            "id": 1,
            "user_id": 1,
            "course_id": 1,
            "enrollment_date": "2026-02-01T10:00:00",
            "completion_status": "in-progress",
            "progress_percentage": 45,
            "title": "Python Programming Basics",
            "instructor": "John Doe"
        }
    ]
}
```

#### Enroll in Course
```
POST /api/user/enroll
Authorization: Bearer <token>
Content-Type: application/json

{
    "course_id": 1
}
```

#### Update Course Progress
```
PUT /api/user/progress/:courseId
Authorization: Bearer <token>
Content-Type: application/json

{
    "lessonCompleted": 5,
    "totalLessons": 20
}
```

---

### Admin Routes

#### Get All Users
```
GET /api/admin/users
Authorization: Bearer <token>
```

#### Get User Details
```
GET /api/admin/users/:id
Authorization: Bearer <token>
```

#### Update User Status
```
PUT /api/admin/users/:id
Authorization: Bearer <token>
Content-Type: application/json

{
    "status": "active"
}
```

#### Get Course Enrollments
```
GET /api/admin/courses/:courseId/enrollments
Authorization: Bearer <token>
```

#### Get Activity Logs
```
GET /api/admin/activity-logs
Authorization: Bearer <token>
```

---

## Default Data

### Default Admin Account
- **Email**: admin@kellastech.com
- **Password**: admin123
- **⚠️ IMPORTANT**: Change this password in production!

### Default Courses
1. Python Programming Basics
2. Web Development with JavaScript
3. Data Analytics with Python
4. Introduction to AI & Machine Learning

---

## Security Notes

1. **Password Hashing**: All passwords are hashed using bcrypt with salt rounds = 10
2. **JWT Tokens**: Tokens expire after 7 days
3. **SQL Injection**: Use parameterized queries (? placeholders)
4. **CORS**: Configure CORS_ORIGIN in .env file
5. **Email**: Use app-specific passwords for email services

---

## Backup & Maintenance

### Backup Database
```bash
cp kellastech.db kellastech.backup.db
```

### Reset Database
```bash
rm kellastech.db
```
The database will be recreated on server restart.

---

## Performance Tips

1. Add indexes on frequently queried columns:
```sql
CREATE INDEX idx_user_email ON users(email);
CREATE INDEX idx_enrollment_user ON enrollments(user_id);
CREATE INDEX idx_progress_user ON user_progress(user_id);
```

2. Archive old activity logs periodically
3. Optimize queries with proper WHERE clauses
4. Consider pagination for large result sets

---

## Troubleshooting

### Database Lock Error
- Ensure only one server instance is running
- Close any external database editors
- Restart the server

### Permission Denied
- Check file permissions: `chmod 644 kellastech.db`
- Ensure write access to directory

### Tables Not Created
- Delete kellastech.db and restart server
- Check server console for error messages

---

## Future Enhancements

1. Add backup/restore functionality
2. Implement database transactions
3. Add data export to CSV/Excel
4. Implement full-text search
5. Add caching layer (Redis)
6. Implement pagination for large datasets
