# KELLASTECH Website

A complete, modern website for KELLASTECH - A Ghana-based technology skills development programme offering hands-on training in AI, Data Analytics, Machine Learning, and Software Engineering.

## 🌟 Features

### Frontend
- **Modern, Responsive Design** - Works perfectly on desktop, tablet, and mobile devices
- **Professional UI/UX** - Clean, distinctive design with smooth animations
- **Multiple Pages**:
  - Homepage with programme overview and slow-motion video
  - Application form for programme enrollment
  - Login/Signup system for students
  - Student dashboard for enrolled students
  - Admin dashboard for managing everything
- **Accessibility** - Semantic HTML and keyboard navigation support
- **Authentication** - Secure JWT-based login system

### Backend
- **RESTful API** - Built with Express.js
- **SQLite Database** - Lightweight, serverless database
- **Authentication** - bcrypt password hashing + JWT tokens
- **Email Notifications** - Automated confirmation emails (optional)
- **Role-Based Access**:
  - Student role: Access to personal dashboard
  - Admin role: Full system management
- **Data Management**:
  - User registration and authentication
  - Contact form submissions
  - Programme applications
  - Newsletter subscriptions
  - Admin dashboard with statistics

### Database Features
- Automatic table creation on first run
- Three main tables:
  - `contact_submissions` - Contact form data
  - `applications` - Programme applications
  - `newsletter_subscriptions` - Email subscribers
- Export data to CSV from admin dashboard

## 📁 Project Structure

```
kellastech-website/
├── index.html          # Main homepage
├── apply.html          # Application form page
├── login.html          # Student/Admin login
├── signup.html         # Student registration
├── dashboard.html      # Student dashboard
├── admin.html          # Admin dashboard
├── server.js           # Backend API server
├── package.json        # Node.js dependencies
├── .env.example        # Environment variables template
├── kellastech.db       # SQLite database (auto-created)
├── README.md           # This file
└── DEPLOYMENT.md       # Deployment guide
```

## 🚀 Installation & Setup

### Prerequisites
- Node.js (v14 or higher)
- npm (comes with Node.js)

### Step 1: Install Dependencies

```bash
npm install
```

This will install:
- `express` - Web framework
- `sqlite3` - Database
- `cors` - Cross-origin resource sharing
- `nodemailer` - Email sending
- `dotenv` - Environment variables

### Step 2: Configure Environment Variables

1. Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

2. Edit `.env` and add your email credentials (optional for email notifications):
```
EMAIL_USER=kellastechnology@gmail.com
EMAIL_PASS=your_app_specific_password
```

**Note**: If using Gmail, you need an app-specific password:
1. Enable 2-Step Verification in Google Account
2. Go to Security > App passwords
3. Generate new app password
4. Use that password in `.env`

### Step 3: Start the Server

```bash
npm start
```

For development with auto-restart:
```bash
npm run dev
```

The server will start on `http://localhost:3000`

### Step 4: Access the Website

- **Homepage**: http://localhost:3000
- **Sign Up**: http://localhost:3000/signup.html
- **Login**: http://localhost:3000/login.html
- **Student Dashboard**: http://localhost:3000/dashboard.html (after login)
- **Application Form**: http://localhost:3000/apply.html
- **Admin Dashboard**: http://localhost:3000/admin.html (admin only)

### Default Admin Credentials

A default admin account is created automatically:
- **Email**: admin@kellastech.com
- **Password**: admin123

⚠️ **IMPORTANT**: Change this password immediately in production!

To change admin password:
1. Login as admin
2. Or manually update in database
3. Or delete the user and create new admin with secure password

## 📡 API Endpoints

### Authentication Endpoints

#### POST /api/auth/signup
Register a new student
```json
{
  "first_name": "John",
  "last_name": "Doe",
  "email": "john@example.com",
  "phone": "0201234567",
  "password": "securepassword",
  "programme": "Python Programming"
}
```

#### POST /api/auth/login
Login to account
```json
{
  "email": "john@example.com",
  "password": "securepassword"
}
```
Returns JWT token for authentication.

#### GET /api/auth/profile
Get current user profile (requires authentication)
Headers: `Authorization: Bearer <token>`

### Public Endpoints

#### POST /api/contact
Submit contact form
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "phone": "0201234567",
  "programme": "Python Programming",
  "message": "I'm interested in learning Python"
}
```

#### POST /api/apply
Submit programme application
```json
{
  "full_name": "Jane Doe",
  "email": "jane@example.com",
  "phone": "0201234567",
  "programme": "Data Analytics",
  "education_level": "Bachelor's Degree",
  "occupation": "Working Professional",
  "motivation": "Want to transition to data analytics",
  "laptop_available": "Yes",
  "payment_option": "Installment Plan"
}
```

#### POST /api/newsletter
Subscribe to newsletter
```json
{
  "email": "subscriber@example.com",
  "name": "John Doe"
}
```

### Admin Endpoints (Requires Authentication + Admin Role)

#### GET /api/admin/students
Get all registered students
Headers: `Authorization: Bearer <token>`

#### GET /api/admin/users
Get all users (students + admins)

#### PUT /api/admin/users/:id/status
Update user status
```json
{
  "status": "active" // or "suspended"
}
```

#### DELETE /api/admin/users/:id
Delete a user

#### GET /api/admin/contacts
Get all contact submissions

#### GET /api/admin/applications
Get all programme applications

#### GET /api/admin/newsletters
Get all newsletter subscriptions

#### GET /api/admin/stats
Get statistics (counts)

#### PUT /api/admin/applications/:id
Update application status
```json
{
  "status": "approved"
}
```

#### GET /api/health
Health check endpoint

## 🗄️ Database Schema

### users
- id (PRIMARY KEY)
- first_name
- last_name
- email (UNIQUE)
- phone
- password_hash
- programme
- role (student/admin)
- status (active/suspended)
- enrollment_date
- last_login
- ip_address

### contact_submissions
- id (PRIMARY KEY)
- name
- email
- phone
- programme
- message
- timestamp
- status
- ip_address

### applications
- id (PRIMARY KEY)
- full_name
- email
- phone
- programme
- education_level
- occupation
- motivation
- laptop_available
- payment_option
- timestamp
- status
- ip_address

### newsletter_subscriptions
- id (PRIMARY KEY)
- email (UNIQUE)
- name
- timestamp
- status
- ip_address

## 🔒 Security Considerations

### For Production Deployment:

1. **Add Authentication** to admin endpoints
   - Implement login system
   - Use JWT tokens or session management
   - Add middleware to protect admin routes

2. **Use HTTPS**
   - Get SSL certificate (Let's Encrypt is free)
   - Configure HTTPS in production

3. **Environment Variables**
   - Never commit `.env` to version control
   - Use secure environment variable management in production

4. **Rate Limiting**
   - Add rate limiting to prevent spam
   - Consider using `express-rate-limit`

5. **Input Validation**
   - Already includes basic validation
   - Consider adding `express-validator` for more robust validation

6. **CORS Configuration**
   - Update CORS settings for production domain only

7. **Database Backups**
   - Regular backups of `kellastech.db`
   - Consider using PostgreSQL or MySQL for production

## 🌐 Deployment Options

### Option 1: Traditional Hosting (VPS)

1. **DigitalOcean, Linode, or AWS EC2**
   ```bash
   # On server
   git clone <your-repo>
   cd kellastech-website
   npm install
   npm start
   ```

2. **Use PM2 for process management**
   ```bash
   npm install -g pm2
   pm2 start server.js --name kellastech
   pm2 startup
   pm2 save
   ```

3. **Set up Nginx as reverse proxy**
   ```nginx
   server {
       listen 80;
       server_name dev-kellatech.pantheonsite.io;
       
       location / {
           proxy_pass http://localhost:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```

### Option 2: Heroku

1. Create `Procfile`:
   ```
   web: node server.js
   ```

2. Deploy:
   ```bash
   heroku create kellastech
   git push heroku main
   ```

### Option 3: Vercel/Netlify (Serverless)

Requires adapting the backend to serverless functions.

### Option 4: Docker

1. Create `Dockerfile`:
   ```dockerfile
   FROM node:14
   WORKDIR /app
   COPY package*.json ./
   RUN npm install
   COPY . .
   EXPOSE 3000
   CMD ["node", "server.js"]
   ```

2. Build and run:
   ```bash
   docker build -t kellastech .
   docker run -p 3000:3000 kellastech
   ```

## 📧 Email Configuration

The website can send automated confirmation emails. To enable:

1. Configure email credentials in `.env`
2. Uncomment email sending code in `server.js`:
   ```javascript
   // Find this in server.js and uncomment:
   transporter.sendMail(mailOptions, (error, info) => {
       if (error) {
           console.error('Email error:', error);
       } else {
           console.log('Email sent:', info.response);
       }
   });
   ```

## 🎨 Customization

### Change Colors
Edit CSS variables in `index.html`, `apply.html`, and `admin.html`:
```css
:root {
    --primary: #FF6B35;      /* Main brand color */
    --secondary: #004E89;    /* Secondary color */
    --accent: #F7B801;       /* Accent color */
    --success: #06D6A0;      /* Success color */
}
```

### Add New Programme
1. Update dropdown options in `index.html` and `apply.html`
2. Add programme card to homepage
3. Update pricing table

### Modify Contact Information
Update contact details in:
- `index.html` (footer and contact section)
- `apply.html` (error messages)
- `server.js` (email configuration)

## 📊 Admin Dashboard Features

- View all submissions in real-time
- Statistics dashboard with key metrics
- Export data to CSV
- Update application status
- Filter and search functionality

**Access**: http://localhost:3000/admin.html

⚠️ **Important**: Add authentication before deploying to production!

## 🐛 Troubleshooting

### Database errors
```bash
# Delete database and restart (will create fresh tables)
rm kellastech.db
npm start
```

### Port already in use
```bash
# Change port in .env or kill process using port 3000
lsof -ti:3000 | xargs kill
```

### Email not sending
- Check `.env` credentials
- Ensure email code is uncommented in `server.js`
- Check Gmail "Less secure app access" or use app password

## 📞 Support

**KELLASTECH Contact Information:**
- Phone/WhatsApp: 0201926457 / 0547983235
- Email: kellastechnology@gmail.com
- Website: https://dev-kellatech.pantheonsite.io/

## 📄 License

© 2026 KELLASTECH. All rights reserved.

---

**Built with ❤️ for KELLASTECH**
#   a d v a n c e d _ w e b s i t e  
 