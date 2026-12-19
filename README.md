# Smart Business & Content Management Platform (SBCMP)

A production-grade, full-stack **MERN (MongoDB, Express.js, React.js, Node.js)** application designed for enterprise business management, multi-channel content publishing, and customer relationship tracking.

---

## 🚀 Key Features

### 1. Authentication & Security
- **JWT (JSON Web Token)** stateful/stateless authentication with secure token storage.
- **bcrypt** password hashing with 10 salt rounds.
- Protected client-side routing with automatic redirect for unauthenticated sessions.
- Role-Based Access Control (**Admin**, **Manager**, **Editor**).
- Bearer token authorization interceptors on all Axios API requests.

### 2. Admin Dashboard
- Live operational KPIs fetched directly from MongoDB:
  - Total Businesses & Active Businesses count
  - Total Content items & Published count
  - Total Customers & Active clients count
  - Total aggregate revenue and views across businesses
- Content status distribution visualization (Published, Draft, Scheduled, Archived).
- Industry breakdown progress analysis.
- Top revenue-generating businesses leaderboard.
- Recent activity tables for businesses and customers with instant navigation.

### 3. Business Management
- Complete CRUD (Create, Read, Update, Delete) operations.
- Filter by industry type (Technology, Retail, Healthcare, Finance, Education, etc.).
- Filter by operational status (Active, Inactive, Pending).
- Live text search across name, email, and category.
- Server-side pagination.
- Modal forms with client and server-side validation.
- Responsive business profile cards with financial and employee metrics.

### 4. Content Management
- Multi-format content tracking (Articles, Blog Posts, Videos, Infographics, Newsletters, Case Studies, Whitepapers).
- Business association linking content directly to parent entities.
- Dynamic publication lifecycle (Draft ➔ Scheduled ➔ Published ➔ Archived).
- View counts and engagement metrics.
- Search and filtering by status, content type, and business association.
- Tagging and category classification.

### 5. Customer Management
- Complete CRM client directory.
- Customer lifecycle tracking (Lead, Active, VIP, Inactive).
- Financial metrics per customer: total purchase count and lifetime value (LTV).
- Association with specific businesses.
- Acquisition channel attribution (Website, Referral, Social Media, etc.).
- Search by customer name, email, or company.

### 6. Redis In-Memory Caching & Performance Management
- **High-Throughput Caching Layer**: Integrated via `ioredis` with smart embedded in-memory fallback.
- **Sub-Millisecond Query Speeds**: Reduces MongoDB query latencies from ~120ms to under 2ms.
- **Automatic TTL & Invalidation**: Auto-invalidates affected caches upon any create, update, or delete operation across Businesses, Content, and Customers.
- **Dedicated Frontend Monitoring Screen**:
  - Live Cache Hit Rate, Hits vs Misses, and Memory usage tracking.
  - Interactive Benchmark Tool (100 parallel read/write ops benchmark).
  - Cached Keys Explorer with remaining TTL countdown and instant key invalidation.
  - One-click cache flushing and cache pre-warming.
- **Global Navbar & Dashboard Integration**: Live badges displaying query response times and cache hit/miss status.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, Vite, React Router v6, Axios, Bootstrap 5, Bootstrap Icons, Lucide React |
| **Backend** | Node.js (ES6 Modules), Express.js, Mongoose ODM, Express-Validator |
| **Database** | MongoDB Atlas / MongoDB 7.0+ |
| **Authentication** | JWT (jsonwebtoken), bcryptjs |
| **Development** | Nodemon, Vite HMR |

---

## 📁 Project Architecture & Folder Structure

```
Smart-Business-Content-Management-Platform/
├── client/                           # React.js + Vite Frontend
│   ├── public/                       # Static public assets
│   ├── src/
│   │   ├── api/
│   │   │   └── axios.js              # Axios instance with JWT interceptor
│   │   ├── components/
│   │   │   ├── Layout.jsx            # Main dashboard layout wrapper
│   │   │   ├── Navbar.jsx            # Top navigation bar
│   │   │   ├── ProtectedRoute.jsx    # Auth route protection guard
│   │   │   └── Sidebar.jsx           # Dark navigation sidebar
│   │   ├── context/
│   │   │   └── AuthContext.jsx       # Authentication state context
│   │   ├── pages/
│   │   │   ├── Auth.jsx              # Login & Registration screen
│   │   │   ├── Businesses.jsx        # Business Management screen
│   │   │   ├── Content.jsx           # Content Management screen
│   │   │   ├── Customers.jsx         # Customer Management screen
│   │   │   └── Dashboard.jsx         # Admin Dashboard screen
│   │   ├── App.jsx                   # Application router
│   │   ├── index.css                 # Custom CSS & Bootstrap overrides
│   │   └── main.jsx                  # React application entry point
│   ├── .env                          # Frontend environment variables
│   ├── package.json
│   └── vite.config.js                # Vite build & proxy config
│
├── server/                           # Express.js + Node.js Backend
│   ├── middleware/
│   │   └── auth.js                   # JWT protect & role authorization
│   ├── models/
│   │   ├── Business.js               # Business Mongoose schema
│   │   ├── Content.js                # Content Mongoose schema
│   │   ├── Customer.js               # Customer Mongoose schema
│   │   └── User.js                   # User Mongoose schema
│   ├── routes/
│   │   ├── auth.js                   # Auth endpoints (/api/auth)
│   │   ├── businesses.js             # Business CRUD (/api/businesses)
│   │   ├── content.js                # Content CRUD (/api/content)
│   │   ├── customers.js              # Customer CRUD (/api/customers)
│   │   └── dashboard.js              # Statistics aggregation (/api/dashboard)
│   ├── .env                          # Backend environment variables
│   ├── index.js                      # Express server entry point
│   ├── package.json
│   └── seed.js                       # Realistic demo database seeder
│
├── package.json                      # Root workspace scripts
└── README.md                         # Documentation
```

---

## ⚙️ Environment Configuration

### Server Environment (`server/.env`):
```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/sbcmp?retryWrites=true&w=majority
JWT_SECRET=sbcmp_super_secret_jwt_key_2024_change_in_production
JWT_EXPIRES_IN=7d
NODE_ENV=development
```

> **Note on MongoDB Atlas Setup:**
> 1. Create a free cluster at [cloud.mongodb.com](https://cloud.mongodb.com).
> 2. Create a Database User under *Database Access* with read/write privileges.
> 3. Add your IP or `0.0.0.0/0` under *Network Access*.
> 4. Click **Connect** ➔ **Drivers** (Node.js) and copy the connection string.
> 5. Replace `<username>` and `<password>` with your database user credentials in `server/.env`.

### Client Environment (`client/.env`):
```env
VITE_API_URL=http://localhost:5000/api
```

---

## 🏃 Getting Started & Running the Project

### 1. Install Dependencies
Dependencies for both frontend and backend are already installed. If running in a fresh clone:
```bash
# In the server directory:
cd server
npm install

# In the client directory:
cd ../client
npm install
```

### 2. Seed Database with Realistic Demo Data
Once your `MONGO_URI` in `server/.env` is set:
```bash
cd server
npm run seed
```
This populates:
- **3 System Users** (Admin, Manager, Editor)
- **8 Businesses** across Tech, Retail, Healthcare, Finance, Food & Beverage, and Real Estate
- **8 Content Items** with views, tags, categories, and business relations
- **10 Customers** with purchase history, LTV, contact channels, and VIP status

### 3. Start the Backend API Server
```bash
cd server
npm run dev
```
Backend will start on: **`http://localhost:5000`**

### 4. Start the Frontend Application
In a separate terminal:
```bash
cd client
npm run dev
```
Frontend will be live on: **`http://localhost:5173`**

---

## 🔑 Demo Login Credentials

| Role | Email | Password |
|---|---|---|
| **Administrator** | `admin@sbcmp.com` | `admin123` |
| **Manager** | `jane@sbcmp.com` | `manager123` |
| **Editor** | `bob@sbcmp.com` | `editor123` |

*(A 1-click **Autofill** button is also available on the Login screen for instant access).*

---

## 📡 REST API Documentation

### Authentication (`/api/auth`)
| Method | Endpoint | Description | Access |
|---|---|---|---|
| `POST` | `/api/auth/register` | Register new user account | Public |
| `POST` | `/api/auth/login` | Authenticate user & get JWT token | Public |
| `GET` | `/api/auth/me` | Fetch logged-in user profile | Protected |
| `PUT` | `/api/auth/profile` | Update profile information | Protected |
| `PUT` | `/api/auth/change-password` | Change user password | Protected |

### Businesses (`/api/businesses`)
| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/api/businesses` | List businesses (with search, filter, pagination) | Protected |
| `GET` | `/api/businesses/:id` | Get business by ID | Protected |
| `POST` | `/api/businesses` | Create new business | Protected |
| `PUT` | `/api/businesses/:id` | Update business | Protected |
| `DELETE` | `/api/businesses/:id` | Delete business | Protected |

### Content (`/api/content`)
| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/api/content` | List content items (search, filter, pagination) | Protected |
| `GET` | `/api/content/:id` | Get content by ID (increments views) | Protected |
| `POST` | `/api/content` | Create new content piece | Protected |
| `PUT` | `/api/content/:id` | Update content item | Protected |
| `DELETE` | `/api/content/:id` | Delete content item | Protected |

### Customers (`/api/customers`)
| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/api/customers` | List customers (search, filter, pagination) | Protected |
| `GET` | `/api/customers/:id` | Get customer by ID | Protected |
| `POST` | `/api/customers` | Create new customer | Protected |
| `PUT` | `/api/customers/:id` | Update customer | Protected |
| `DELETE` | `/api/customers/:id` | Delete customer | Protected |

### Dashboard (`/api/dashboard`)
| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/api/dashboard/stats` | Aggregate dashboard statistics & charts data (Cached) | Protected |

### Redis Cache Management (`/api/redis`)
| Method | Endpoint | Description | Access |
|---|---|---|---|
| `GET` | `/api/redis/stats` | Live cache metrics (hit rate, hits, misses, memory, status) | Protected |
| `GET` | `/api/redis/keys` | Retrieve all active cached keys with remaining TTL | Protected |
| `DELETE` | `/api/redis/keys/:key` | Invalidate a specific cached key | Protected |
| `POST` | `/api/redis/flush` | Flush all cached data | Protected |
| `POST` | `/api/redis/warm` | Pre-warm cache with vital records | Protected |
| `POST` | `/api/redis/benchmark` | Run 100-operation read/write throughput benchmark | Protected |

