const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const path = require('path');
const nodemailer = require('nodemailer');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'kellastech_secret_key_change_in_production';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname)));

// Database Setup
const db = new sqlite3.Database('./kellastech.db', (err) => {
    if (err) {
        console.error('Error opening database:', err.message);
    } else {
        console.log('Connected to the SQLite database.');
        initializeDatabase();
    }
});

// Initialize Database Tables
function initializeDatabase() {
    // Users Table
    db.run(`
        CREATE TABLE IF NOT EXISTS users (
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
    `, (err) => {
        if (err) {
            console.error('Error creating users table:', err.message);
        } else {
            console.log('users table ready');
            // Create default admin account if not exists
            createDefaultAdmin();
        }
    });

    // Contact Form Submissions Table
    db.run(`
        CREATE TABLE IF NOT EXISTS contact_submissions (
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
    `, (err) => {
        if (err) {
            console.error('Error creating contact_submissions table:', err.message);
        } else {
            console.log('contact_submissions table ready');
        }
    });

    // Applications Table
    db.run(`
        CREATE TABLE IF NOT EXISTS applications (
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
    `, (err) => {
        if (err) {
            console.error('Error creating applications table:', err.message);
        } else {
            console.log('applications table ready');
        }
    });

    // Newsletter Subscriptions Table
    db.run(`
        CREATE TABLE IF NOT EXISTS newsletter_subscriptions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT NOT NULL UNIQUE,
            name TEXT,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
            status TEXT DEFAULT 'active',
            ip_address TEXT
        )
    `, (err) => {
        if (err) {
            console.error('Error creating newsletter_subscriptions table:', err.message);
        } else {
            console.log('newsletter_subscriptions table ready');
        }
    });

    // Courses/Modules Table
    db.run(`
        CREATE TABLE IF NOT EXISTS courses (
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
    `, (err) => {
        if (err) {
            console.error('Error creating courses table:', err.message);
        } else {
            console.log('courses table ready');
            populateDefaultCourses();
        }
    });

    // Enrollments Table
    db.run(`
        CREATE TABLE IF NOT EXISTS enrollments (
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
    `, (err) => {
        if (err) {
            console.error('Error creating enrollments table:', err.message);
        } else {
            console.log('enrollments table ready');
        }
    });

    // User Progress Table
    db.run(`
        CREATE TABLE IF NOT EXISTS user_progress (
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
    `, (err) => {
        if (err) {
            console.error('Error creating user_progress table:', err.message);
        } else {
            console.log('user_progress table ready');
        }
    });

    // Activity Logs Table
    db.run(`
        CREATE TABLE IF NOT EXISTS activity_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            action TEXT NOT NULL,
            description TEXT,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
            ip_address TEXT,
            FOREIGN KEY(user_id) REFERENCES users(id)
        )
    `, (err) => {
        if (err) {
            console.error('Error creating activity_logs table:', err.message);
        } else {
            console.log('activity_logs table ready');
        }
    });
}

// Populate default courses
function populateDefaultCourses() {
    const defaultCourses = [
        {
            title: 'Python Programming Basics',
            description: 'Learn Python fundamentals including variables, loops, functions, and OOP concepts.',
            instructor: 'John Doe',
            duration_weeks: 8,
            skill_level: 'Beginner',
            capacity: 50
        },
        {
            title: 'Web Development with JavaScript',
            description: 'Master front-end web development with HTML, CSS, and JavaScript.',
            instructor: 'Jane Smith',
            duration_weeks: 10,
            skill_level: 'Beginner',
            capacity: 40
        },
        {
            title: 'Data Analytics with Python',
            description: 'Learn data analysis, visualization, and insights using Python libraries.',
            instructor: 'Mike Johnson',
            duration_weeks: 12,
            skill_level: 'Intermediate',
            capacity: 35
        },
        {
            title: 'Introduction to AI & Machine Learning',
            description: 'Explore artificial intelligence and machine learning concepts and applications.',
            instructor: 'Sarah Williams',
            duration_weeks: 14,
            skill_level: 'Intermediate',
            capacity: 30
        }
    ];

    db.all('SELECT COUNT(*) as count FROM courses', (err, result) => {
        if (err) {
            console.error('Error checking courses:', err.message);
            return;
        }

        if (result[0].count === 0) {
            defaultCourses.forEach(course => {
                db.run(`
                    INSERT INTO courses (title, description, instructor, duration_weeks, skill_level, capacity)
                    VALUES (?, ?, ?, ?, ?, ?)
                `, [course.title, course.description, course.instructor, course.duration_weeks, course.skill_level, course.capacity], (err) => {
                    if (err) {
                        console.error('Error inserting default course:', err.message);
                    }
                });
            });
            console.log('✓ Default courses created');
        }
    });
}

// Create default admin account
async function createDefaultAdmin() {
    const adminEmail = 'admin@kellastech.com';
    const adminPassword = 'admin123'; // Change this in production!
    
    db.get('SELECT * FROM users WHERE email = ?', [adminEmail], async (err, row) => {
        if (err) {
            console.error('Error checking admin:', err.message);
            return;
        }
        
        if (!row) {
            const passwordHash = await bcrypt.hash(adminPassword, 10);
            db.run(`
                INSERT INTO users (first_name, last_name, email, phone, password_hash, programme, role)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            `, ['Admin', 'User', adminEmail, '0000000000', passwordHash, 'N/A', 'admin'], (err) => {
                if (err) {
                    console.error('Error creating admin:', err.message);
                } else {
                    console.log('✓ Default admin account created');
                    console.log('  Email: admin@kellastech.com');
                    console.log('  Password: admin123');
                    console.log('  ⚠️  Please change this password in production!');
                }
            });
        }
    });
}

// ============================================
// DATABASE HELPER FUNCTIONS
// ============================================

// Log user activity
function logActivity(userId, action, description, ipAddress) {
    const query = `
        INSERT INTO activity_logs (user_id, action, description, ip_address)
        VALUES (?, ?, ?, ?)
    `;
    db.run(query, [userId, action, description, ipAddress], (err) => {
        if (err) {
            console.error('Error logging activity:', err.message);
        }
    });
}

// Get user by ID
function getUserById(userId, callback) {
    const query = `
        SELECT id, first_name, last_name, email, phone, programme, role, status, enrollment_date
        FROM users WHERE id = ?
    `;
    db.get(query, [userId], callback);
}

// Get all courses
function getAllCourses(callback) {
    const query = `
        SELECT * FROM courses WHERE status = 'active' ORDER BY created_at DESC
    `;
    db.all(query, callback);
}

// Get course by ID
function getCourseById(courseId, callback) {
    const query = `
        SELECT * FROM courses WHERE id = ?
    `;
    db.get(query, [courseId], callback);
}

// Get user enrollments
function getUserEnrollments(userId, callback) {
    const query = `
        SELECT e.*, c.title, c.description, c.instructor, c.duration_weeks, c.skill_level
        FROM enrollments e
        JOIN courses c ON e.course_id = c.id
        WHERE e.user_id = ?
        ORDER BY e.enrollment_date DESC
    `;
    db.all(query, [userId], callback);
}

// Enroll user in course
function enrollUserInCourse(userId, courseId, callback) {
    const query = `
        INSERT INTO enrollments (user_id, course_id)
        VALUES (?, ?)
    `;
    db.run(query, [userId, courseId], function(err) {
        if (err) {
            callback(err);
        } else {
            // Update enrolled count
            db.run(`
                UPDATE courses SET enrolled_count = enrolled_count + 1 WHERE id = ?
            `, [courseId], (err) => {
                callback(err, this.lastID);
            });
        }
    });
}

// Update user progress
function updateUserProgress(userId, courseId, lessonCompleted, totalLessons, callback) {
    const progressPercentage = Math.round((lessonCompleted / totalLessons) * 100);
    
    const query = `
        UPDATE user_progress
        SET lesson_completed = ?, progress_percentage = ?, last_activity = CURRENT_TIMESTAMP
        WHERE user_id = ? AND course_id = ?
    `;
    
    db.run(query, [lessonCompleted, progressPercentage, userId, courseId], function(err) {
        if (this.changes === 0) {
            // If no record updated, insert new one
            const insertQuery = `
                INSERT INTO user_progress (user_id, course_id, lesson_completed, total_lessons, progress_percentage)
                VALUES (?, ?, ?, ?, ?)
            `;
            db.run(insertQuery, [userId, courseId, lessonCompleted, totalLessons, progressPercentage], callback);
        } else {
            callback(err);
        }
    });
}

// Middleware to verify JWT token
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) {
        return res.status(401).json({ error: 'Access token required' });
    }
    
    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ error: 'Invalid or expired token' });
        }
        req.user = user;
        next();
    });
}

// Middleware to check admin role
function requireAdmin(req, res, next) {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
    }
    next();
}

// Email Configuration (Optional - configure with your email service)
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER || 'kellastechnology@gmail.com',
        pass: process.env.EMAIL_PASS || '' // Use app-specific password
    }
});

// Routes

// Home route
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'), (err) => {
        if (err) {
            console.error('Error sending index.html:', err);
            res.status(500).send('Error loading home page');
        }
    });
});

// Authentication Routes

// Sign Up
app.post('/api/auth/signup', async (req, res) => {
    const { first_name, last_name, email, phone, password, programme } = req.body;
    const ip_address = req.ip || req.connection.remoteAddress;

    // Validation
    if (!first_name || !last_name || !email || !phone || !password || !programme) {
        return res.status(400).json({ error: 'All fields are required' });
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        return res.status(400).json({ error: 'Please provide a valid email address' });
    }

    // Password validation
    if (password.length < 8) {
        return res.status(400).json({ error: 'Password must be at least 8 characters long' });
    }

    try {
        // Check if email already exists
        db.get('SELECT email FROM users WHERE email = ?', [email], async (err, row) => {
            if (err) {
                console.error('Database error:', err.message);
                return res.status(500).json({ error: 'Failed to create account' });
            }

            if (row) {
                return res.status(400).json({ error: 'Email already registered' });
            }

            // Hash password
            const passwordHash = await bcrypt.hash(password, 10);

            // Insert user
            const query = `
                INSERT INTO users (first_name, last_name, email, phone, password_hash, programme, ip_address)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            `;

            db.run(query, [first_name, last_name, email, phone, passwordHash, programme, ip_address], function(err) {
                if (err) {
                    console.error('Database error:', err.message);
                    return res.status(500).json({ error: 'Failed to create account' });
                }

                // Send welcome email (optional)
                const mailOptions = {
                    from: 'kellastechnology@gmail.com',
                    to: email,
                    subject: 'Welcome to KELLASTECH!',
                    html: `
                        <h2>Welcome ${first_name}!</h2>
                        <p>Your account has been created successfully.</p>
                        <p><strong>Programme:</strong> ${programme}</p>
                        <p>Login to your dashboard to get started: <a href="https://dev-kellatech.pantheonsite.io/login.html">Login Here</a></p>
                        <br>
                        <p>Best regards,<br>The KELLASTECH Team</p>
                    `
                };

                res.status(201).json({
                    success: true,
                    message: 'Account created successfully',
                    userId: this.lastID
                });
            });
        });
    } catch (error) {
        console.error('Signup error:', error);
        res.status(500).json({ error: 'Failed to create account' });
    }
});

// Login
app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;
    const ip_address = req.ip || req.connection.remoteAddress;

    if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
    }

    try {
        db.get('SELECT * FROM users WHERE email = ?', [email], async (err, user) => {
            if (err) {
                console.error('Database error:', err.message);
                return res.status(500).json({ error: 'Login failed' });
            }

            if (!user) {
                return res.status(401).json({ error: 'Invalid email or password' });
            }

            // Check password
            const validPassword = await bcrypt.compare(password, user.password_hash);
            if (!validPassword) {
                return res.status(401).json({ error: 'Invalid email or password' });
            }

            // Update last login
            db.run('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?', [user.id]);

            // Generate JWT token
            const token = jwt.sign(
                { id: user.id, email: user.email, role: user.role },
                JWT_SECRET,
                { expiresIn: '7d' }
            );

            // Return user data (without password)
            const userData = {
                id: user.id,
                first_name: user.first_name,
                last_name: user.last_name,
                email: user.email,
                phone: user.phone,
                programme: user.programme,
                role: user.role,
                enrollment_date: user.enrollment_date
            };

            res.json({
                success: true,
                message: 'Login successful',
                token: token,
                user: userData
            });
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Login failed' });
    }
});

// Get current user profile
app.get('/api/auth/profile', authenticateToken, (req, res) => {
    db.get('SELECT id, first_name, last_name, email, phone, programme, role, enrollment_date, last_login FROM users WHERE id = ?', 
        [req.user.id], (err, user) => {
        if (err) {
            return res.status(500).json({ error: 'Failed to get profile' });
        }
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        res.json({ success: true, user });
    });
});

// Contact Form Submission
app.post('/api/contact', (req, res) => {
    const { name, email, phone, programme, message } = req.body;
    const ip_address = req.ip || req.connection.remoteAddress;

    // Validation
    if (!name || !email || !phone || !message) {
        return res.status(400).json({ 
            error: 'Please provide all required fields: name, email, phone, and message' 
        });
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        return res.status(400).json({ error: 'Please provide a valid email address' });
    }

    // Insert into database
    const query = `
        INSERT INTO contact_submissions (name, email, phone, programme, message, ip_address)
        VALUES (?, ?, ?, ?, ?, ?)
    `;

    db.run(query, [name, email, phone, programme || 'General Inquiry', message, ip_address], function(err) {
        if (err) {
            console.error('Database error:', err.message);
            return res.status(500).json({ error: 'Failed to save your message. Please try again.' });
        }

        // Send confirmation email (optional)
        const mailOptions = {
            from: 'kellastechnology@gmail.com',
            to: email,
            subject: 'Thank you for contacting KELLASTECH',
            html: `
                <h2>Hello ${name},</h2>
                <p>Thank you for reaching out to KELLASTECH!</p>
                <p>We have received your message regarding <strong>${programme || 'General Inquiry'}</strong> and will get back to you as soon as possible.</p>
                <p><strong>Your Message:</strong></p>
                <p>${message}</p>
                <br>
                <p>Best regards,<br>The KELLASTECH Team</p>
                <hr>
                <p style="font-size: 12px; color: #666;">
                    Phone/WhatsApp: 0201926457 / 0547983235<br>
                    Email: kellastechnology@gmail.com<br>
                    Web: https://dev-kellatech.pantheonsite.io/
                </p>
            `
        };

        // Uncomment to enable email sending
        // transporter.sendMail(mailOptions, (error, info) => {
        //     if (error) {
        //         console.error('Email error:', error);
        //     } else {
        //         console.log('Email sent:', info.response);
        //     }
        // });

        res.status(200).json({ 
            success: true,
            message: 'Your message has been sent successfully!',
            id: this.lastID
        });
    });
});

// Programme Application Submission
app.post('/api/apply', (req, res) => {
    const { 
        full_name, email, phone, programme, education_level, 
        occupation, motivation, laptop_available, payment_option 
    } = req.body;
    const ip_address = req.ip || req.connection.remoteAddress;

    // Validation
    if (!full_name || !email || !phone || !programme) {
        return res.status(400).json({ 
            error: 'Please provide all required fields' 
        });
    }

    const query = `
        INSERT INTO applications 
        (full_name, email, phone, programme, education_level, occupation, 
         motivation, laptop_available, payment_option, ip_address)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    db.run(query, [
        full_name, email, phone, programme, education_level, occupation,
        motivation, laptop_available, payment_option, ip_address
    ], function(err) {
        if (err) {
            console.error('Database error:', err.message);
            return res.status(500).json({ error: 'Failed to submit application. Please try again.' });
        }

        // Send confirmation email
        const mailOptions = {
            from: 'kellastechnology@gmail.com',
            to: email,
            subject: 'Application Received - KELLASTECH',
            html: `
                <h2>Hello ${full_name},</h2>
                <p>Thank you for applying to KELLASTECH's <strong>${programme}</strong> programme!</p>
                <p>We have received your application and our team will review it shortly.</p>
                <p>We will contact you within 2-3 business days with next steps.</p>
                <br>
                <p>Best regards,<br>The KELLASTECH Team</p>
                <hr>
                <p style="font-size: 12px; color: #666;">
                    Phone/WhatsApp: 0201926457 / 0547983235<br>
                    Email: kellastechnology@gmail.com<br>
                    Web: https://dev-kellatech.pantheonsite.io/
                </p>
            `
        };

        res.status(200).json({ 
            success: true,
            message: 'Application submitted successfully!',
            id: this.lastID
        });
    });
});

// Newsletter Subscription
app.post('/api/newsletter', (req, res) => {
    const { email, name } = req.body;
    const ip_address = req.ip || req.connection.remoteAddress;

    if (!email) {
        return res.status(400).json({ error: 'Email is required' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        return res.status(400).json({ error: 'Please provide a valid email address' });
    }

    const query = `
        INSERT INTO newsletter_subscriptions (email, name, ip_address)
        VALUES (?, ?, ?)
    `;

    db.run(query, [email, name || null, ip_address], function(err) {
        if (err) {
            if (err.message.includes('UNIQUE constraint failed')) {
                return res.status(400).json({ error: 'This email is already subscribed' });
            }
            console.error('Database error:', err.message);
            return res.status(500).json({ error: 'Failed to subscribe. Please try again.' });
        }

        res.status(200).json({ 
            success: true,
            message: 'Successfully subscribed to newsletter!',
            id: this.lastID
        });
    });
});

// Admin Routes - Get all submissions (Add authentication in production!)

// Get all students/users
app.get('/api/admin/students', authenticateToken, requireAdmin, (req, res) => {
    const query = `
        SELECT id, first_name, last_name, email, phone, programme, role, status, 
               enrollment_date, last_login, ip_address
        FROM users 
        WHERE role = 'student'
        ORDER BY enrollment_date DESC
    `;
    
    db.all(query, [], (err, rows) => {
        if (err) {
            console.error('Database error:', err.message);
            return res.status(500).json({ error: 'Failed to retrieve students' });
        }
        res.json({ success: true, data: rows, count: rows.length });
    });
});

// Get all users (including admins)
app.get('/api/admin/users', authenticateToken, requireAdmin, (req, res) => {
    const query = `
        SELECT id, first_name, last_name, email, phone, programme, role, status, 
               enrollment_date, last_login, ip_address
        FROM users 
        ORDER BY enrollment_date DESC
    `;
    
    db.all(query, [], (err, rows) => {
        if (err) {
            console.error('Database error:', err.message);
            return res.status(500).json({ error: 'Failed to retrieve users' });
        }
        res.json({ success: true, data: rows, count: rows.length });
    });
});

// Update user status
app.put('/api/admin/users/:id/status', authenticateToken, requireAdmin, (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    if (!status) {
        return res.status(400).json({ error: 'Status is required' });
    }

    const query = 'UPDATE users SET status = ? WHERE id = ?';

    db.run(query, [status, id], function(err) {
        if (err) {
            console.error('Database error:', err.message);
            return res.status(500).json({ error: 'Failed to update user status' });
        }

        if (this.changes === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.json({ success: true, message: 'User status updated' });
    });
});

// Delete user
app.delete('/api/admin/users/:id', authenticateToken, requireAdmin, (req, res) => {
    const { id } = req.params;

    // Prevent deleting yourself
    if (parseInt(id) === req.user.id) {
        return res.status(400).json({ error: 'Cannot delete your own account' });
    }

    db.run('DELETE FROM users WHERE id = ?', [id], function(err) {
        if (err) {
            console.error('Database error:', err.message);
            return res.status(500).json({ error: 'Failed to delete user' });
        }

        if (this.changes === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.json({ success: true, message: 'User deleted successfully' });
    });
});

// Get all contact submissions
app.get('/api/admin/contacts', (req, res) => {
    const query = 'SELECT * FROM contact_submissions ORDER BY timestamp DESC';
    
    db.all(query, [], (err, rows) => {
        if (err) {
            console.error('Database error:', err.message);
            return res.status(500).json({ error: 'Failed to retrieve contacts' });
        }
        res.json({ success: true, data: rows });
    });
});

// Get all applications
app.get('/api/admin/applications', (req, res) => {
    const query = 'SELECT * FROM applications ORDER BY timestamp DESC';
    
    db.all(query, [], (err, rows) => {
        if (err) {
            console.error('Database error:', err.message);
            return res.status(500).json({ error: 'Failed to retrieve applications' });
        }
        res.json({ success: true, data: rows });
    });
});

// Get all newsletter subscriptions
app.get('/api/admin/newsletters', (req, res) => {
    const query = 'SELECT * FROM newsletter_subscriptions ORDER BY timestamp DESC';
    
    db.all(query, [], (err, rows) => {
        if (err) {
            console.error('Database error:', err.message);
            return res.status(500).json({ error: 'Failed to retrieve subscriptions' });
        }
        res.json({ success: true, data: rows });
    });
});

// Get statistics
app.get('/api/admin/stats', (req, res) => {
    const queries = {
        students: 'SELECT COUNT(*) as count FROM users WHERE role = "student"',
        contacts: 'SELECT COUNT(*) as count FROM contact_submissions',
        applications: 'SELECT COUNT(*) as count FROM applications',
        newsletters: 'SELECT COUNT(*) as count FROM newsletter_subscriptions',
        pending_applications: 'SELECT COUNT(*) as count FROM applications WHERE status = "pending"'
    };

    const stats = {};
    let completed = 0;

    Object.keys(queries).forEach(key => {
        db.get(queries[key], [], (err, row) => {
            if (err) {
                console.error(`Error getting ${key}:`, err.message);
                stats[key] = 0;
            } else {
                stats[key] = row.count;
            }
            
            completed++;
            if (completed === Object.keys(queries).length) {
                res.json({ success: true, stats });
            }
        });
    });
});

// Update application status
app.put('/api/admin/applications/:id', (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    if (!status) {
        return res.status(400).json({ error: 'Status is required' });
    }

    const query = 'UPDATE applications SET status = ? WHERE id = ?';

    db.run(query, [status, id], function(err) {
        if (err) {
            console.error('Database error:', err.message);
            return res.status(500).json({ error: 'Failed to update application' });
        }

        if (this.changes === 0) {
            return res.status(404).json({ error: 'Application not found' });
        }

        res.json({ success: true, message: 'Application status updated' });
    });
});

// ============================================
// COURSES & ENROLLMENTS ROUTES
// ============================================

// Get all courses
app.get('/api/courses', (req, res) => {
    getAllCourses((err, courses) => {
        if (err) {
            console.error('Database error:', err.message);
            return res.status(500).json({ error: 'Failed to retrieve courses' });
        }
        res.json({ success: true, courses });
    });
});

// Get single course details
app.get('/api/courses/:id', (req, res) => {
    const { id } = req.params;
    getCourseById(id, (err, course) => {
        if (err) {
            console.error('Database error:', err.message);
            return res.status(500).json({ error: 'Failed to retrieve course' });
        }
        if (!course) {
            return res.status(404).json({ error: 'Course not found' });
        }
        res.json({ success: true, course });
    });
});

// Get user's enrolled courses
app.get('/api/user/enrollments', authenticateToken, (req, res) => {
    const userId = req.user.id;
    
    getUserEnrollments(userId, (err, enrollments) => {
        if (err) {
            console.error('Database error:', err.message);
            return res.status(500).json({ error: 'Failed to retrieve enrollments' });
        }
        res.json({ success: true, enrollments });
    });
});

// Enroll user in a course
app.post('/api/user/enroll', authenticateToken, (req, res) => {
    const userId = req.user.id;
    const { course_id } = req.body;

    if (!course_id) {
        return res.status(400).json({ error: 'Course ID is required' });
    }

    // Check if already enrolled
    const checkQuery = `
        SELECT * FROM enrollments WHERE user_id = ? AND course_id = ?
    `;
    
    db.get(checkQuery, [userId, course_id], (err, row) => {
        if (err) {
            console.error('Database error:', err.message);
            return res.status(500).json({ error: 'Failed to check enrollment' });
        }

        if (row) {
            return res.status(400).json({ error: 'You are already enrolled in this course' });
        }

        // Check course capacity
        getCourseById(course_id, (err, course) => {
            if (err) {
                console.error('Database error:', err.message);
                return res.status(500).json({ error: 'Failed to retrieve course' });
            }

            if (!course) {
                return res.status(404).json({ error: 'Course not found' });
            }

            if (course.enrolled_count >= course.capacity) {
                return res.status(400).json({ error: 'Course is at full capacity' });
            }

            // Enroll user
            enrollUserInCourse(userId, course_id, (err, enrollmentId) => {
                if (err) {
                    console.error('Database error:', err.message);
                    return res.status(500).json({ error: 'Failed to enroll in course' });
                }

                logActivity(userId, 'COURSE_ENROLLMENT', `Enrolled in course ${course_id}`, req.ip);
                
                res.json({ 
                    success: true, 
                    message: 'Successfully enrolled in course',
                    enrollmentId 
                });
            });
        });
    });
});

// Update course progress
app.put('/api/user/progress/:courseId', authenticateToken, (req, res) => {
    const userId = req.user.id;
    const { courseId } = req.params;
    const { lessonCompleted, totalLessons } = req.body;

    if (lessonCompleted === undefined || totalLessons === undefined) {
        return res.status(400).json({ error: 'Lesson completed and total lessons are required' });
    }

    updateUserProgress(userId, courseId, lessonCompleted, totalLessons, (err) => {
        if (err) {
            console.error('Database error:', err.message);
            return res.status(500).json({ error: 'Failed to update progress' });
        }

        logActivity(userId, 'PROGRESS_UPDATE', `Updated progress for course ${courseId}`, req.ip);
        
        res.json({ success: true, message: 'Progress updated successfully' });
    });
});

// Get course enrollments (admin only)
app.get('/api/admin/courses/:courseId/enrollments', authenticateToken, requireAdmin, (req, res) => {
    const { courseId } = req.params;

    const query = `
        SELECT e.*, u.first_name, u.last_name, u.email
        FROM enrollments e
        JOIN users u ON e.user_id = u.id
        WHERE e.course_id = ?
        ORDER BY e.enrollment_date DESC
    `;

    db.all(query, [courseId], (err, enrollments) => {
        if (err) {
            console.error('Database error:', err.message);
            return res.status(500).json({ error: 'Failed to retrieve enrollments' });
        }
        res.json({ success: true, enrollments });
    });
});

// Add new course (admin only)
app.post('/api/admin/courses', authenticateToken, requireAdmin, (req, res) => {
    const { title, description, instructor, duration_weeks, skill_level, capacity } = req.body;

    if (!title || !description || !instructor || !duration_weeks || !skill_level || !capacity) {
        return res.status(400).json({ error: 'All fields are required' });
    }

    const query = `
        INSERT INTO courses (title, description, instructor, duration_weeks, skill_level, capacity)
        VALUES (?, ?, ?, ?, ?, ?)
    `;

    db.run(query, [title, description, instructor, duration_weeks, skill_level, capacity], function(err) {
        if (err) {
            console.error('Database error:', err.message);
            return res.status(500).json({ error: 'Failed to create course' });
        }

        logActivity(req.user.id, 'COURSE_CREATED', `Created course: ${title}`, req.ip);

        res.status(201).json({ 
            success: true, 
            message: 'Course created successfully',
            courseId: this.lastID 
        });
    });
});

// Update course (admin only)
app.put('/api/admin/courses/:id', authenticateToken, requireAdmin, (req, res) => {
    const { id } = req.params;
    const { title, description, instructor, duration_weeks, skill_level, capacity, status } = req.body;

    const query = `
        UPDATE courses 
        SET title = ?, description = ?, instructor = ?, duration_weeks = ?, skill_level = ?, capacity = ?, status = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
    `;

    db.run(query, [title, description, instructor, duration_weeks, skill_level, capacity, status, id], function(err) {
        if (err) {
            console.error('Database error:', err.message);
            return res.status(500).json({ error: 'Failed to update course' });
        }

        if (this.changes === 0) {
            return res.status(404).json({ error: 'Course not found' });
        }

        logActivity(req.user.id, 'COURSE_UPDATED', `Updated course: ${id}`, req.ip);

        res.json({ success: true, message: 'Course updated successfully' });
    });
});

// Get user activity logs (admin only)
app.get('/api/admin/activity-logs', authenticateToken, requireAdmin, (req, res) => {
    const query = `
        SELECT al.*, u.first_name, u.last_name, u.email
        FROM activity_logs al
        LEFT JOIN users u ON al.user_id = u.id
        ORDER BY al.timestamp DESC
        LIMIT 100
    `;

    db.all(query, [], (err, logs) => {
        if (err) {
            console.error('Database error:', err.message);
            return res.status(500).json({ error: 'Failed to retrieve activity logs' });
        }
        res.json({ success: true, logs });
    });
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'OK', 
        timestamp: new Date().toISOString(),
        database: 'connected'
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ error: 'Endpoint not found' });
});

// Error handler
app.use((err, req, res, next) => {
    console.error('Error:', err.stack);
    res.status(500).json({ error: 'Something went wrong!' });
});

// Start server
app.listen(PORT, () => {
    console.log(`KELLASTECH server running on port ${PORT}`);
    console.log(`Visit: http://localhost:${PORT}`);
});

// Graceful shutdown
process.on('SIGINT', () => {
    db.close((err) => {
        if (err) {
            console.error('Error closing database:', err.message);
        } else {
            console.log('Database connection closed.');
        }
        process.exit(0);
    });
});

module.exports = app;
