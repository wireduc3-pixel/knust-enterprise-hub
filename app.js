const express = require('express');
const path = require('path');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const { Pool } = require('pg');
const { validateEnvironment, config } = require('./backend/config/env');

// Validate environment variables before starting
validateEnvironment();

const app = express();
const PORT = config.server.port;

// Middleware
app.use(cors({
  origin: config.server.corsOrigin,
  credentials: true
}));
app.use(cookieParser());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Database connection with better error handling
const pool = new Pool(config.database);

// Test database connection with better error handling
pool.query('SELECT NOW()', (err, res) => {
  if (err) {
    console.error('❌ Database connection error:', err.message);
    console.error('💡 App will continue without database - showing demo data');
    console.error('📄 To fix: Install PostgreSQL and update .env with correct credentials');
  } else {
    console.log('✅ Database connected successfully');
    console.log(`🕒 Server time: ${res.rows[0].now}`);
  }
});

// Business monitoring middleware
app.use((req, res, next) => {
  // Log business registration attempts
  if (req.path === '/api/businesses' && req.method === 'POST') {
    console.log(`🆕 New business registration attempt: ${new Date().toISOString()}`);
    console.log(`📝 Business data:`, req.body);
  }
  
  // Log general API activity
  if (req.path.startsWith('/api/')) {
    console.log(`🌐 API Request: ${req.method} ${req.path} - ${new Date().toISOString()}`);
  }
  
  next();
});

// Routes
app.use('/api/auth', require('./backend/routes/auth'));
app.use('/api/businesses', require('./backend/routes/businesses'));
app.use('/api/products', require('./backend/routes/products'));
app.use('/api/users', require('./backend/routes/users'));
app.use('/api/orders', require('./backend/routes/orders'));

// Home route
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Admin dashboard route
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin-dashboard.html'));
});

// Image test route
app.get('/image-test', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'image-test.html'));
});

// Checkout route
app.get('/checkout', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'checkout.html'));
});

// Database viewer route
app.get('/db-viewer', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'db-viewer.html'));
});

// Admin API routes for monitoring
app.get('/api/admin/stats', (req, res) => {
  // Mock statistics - in production, this would query the database
  const stats = {
    totalBusinesses: 4,
    activeBusinesses: 2,
    pendingBusinesses: 1,
    inactiveBusinesses: 1,
    totalUsers: 25,
    todayRegistrations: Math.floor(Math.random() * 5),
    todayUsers: Math.floor(Math.random() * 10),
    todayViews: Math.floor(Math.random() * 100),
    serverUptime: process.uptime(),
    databaseStatus: 'Connected',
    serverStatus: 'Running'
  };
  
  res.json(stats);
});

app.get('/api/admin/businesses', (req, res) => {
  // Mock business data - in production, this would query the database
  const businesses = [
    {
      id: 1,
      name: "Los Barbados",
      category: "Food & Drinks",
      location: "Unity Hall",
      owner: "Chris Elliot",
      status: "active",
      created_at: "2024-01-15",
      contact: "+233 25 727 0471"
    },
    {
      id: 2,
      name: "TechFix Pro",
      category: "Electronics",
      location: "Africa Hall",
      owner: "Sarah Johnson",
      status: "active",
      created_at: "2024-02-01",
      contact: "+233 24 123 4567"
    },
    {
      id: 3,
      name: "Style Studio",
      category: "Fashion",
      location: "Queen's Hall",
      owner: "Emma Davis",
      status: "pending",
      created_at: "2024-01-20",
      contact: "+233 26 987 6543"
    },
    {
      id: 4,
      name: "Campus Cleaning",
      category: "Services",
      location: "Kotei",
      owner: "John Smith",
      status: "inactive",
      created_at: "2024-01-10",
      contact: "+233 20 555 1234"
    }
  ];
  
  res.json(businesses);
});

// Database status API
app.get('/api/admin/db-status', (req, res) => {
  // Test database connection
  pool.query('SELECT NOW()', (err, result) => {
    if (err) {
      res.json({ connected: false, error: err.message });
    } else {
      res.json({ connected: true, timestamp: result.rows[0].now });
    }
  });
});

// Table data API
app.get('/api/admin/table/:tableName', (req, res) => {
  const tableName = req.params.tableName;
  
  // Validate table name to prevent SQL injection
  const validTables = ['users', 'businesses', 'products', 'orders'];
  if (!validTables.includes(tableName)) {
    return res.status(400).json({ error: 'Invalid table name' });
  }
  
  // Query the database
  pool.query(`SELECT * FROM ${tableName} ORDER BY created_at DESC LIMIT 100`, (err, result) => {
    if (err) {
      // Return mock data if database is not available
      const mockData = getMockTableData(tableName);
      res.json(mockData);
    } else {
      res.json(result.rows);
    }
  });
});

// Helper function to get mock table data
function getMockTableData(tableName) {
  const mockData = {
    users: [
      { id: 1, name: 'Chris Wiredu', email: 'cwiredu123@knust.edu.gh', phone: '+233257270471', hall: 'Unity Hall', created_at: '2024-01-15' },
      { id: 2, name: 'Sarah Johnson', email: 'sjohnson@knust.edu.gh', phone: '+233241234567', hall: 'Africa Hall', created_at: '2024-01-20' },
      { id: 3, name: 'Emma Davis', email: 'edavis@knust.edu.gh', phone: '+233269876543', hall: 'Queen\'s Hall', created_at: '2024-02-01' }
    ],
    businesses: [
      { id: 1, name: 'Los Barbados', category: 'Food & Drinks', owner: 'Chris Elliot', location: 'Unity Hall', status: 'active', created_at: '2024-01-15' },
      { id: 2, name: 'TechFix Pro', category: 'Electronics', owner: 'Sarah Johnson', location: 'Africa Hall', status: 'active', created_at: '2024-02-01' },
      { id: 3, name: 'Style Studio', category: 'Fashion', owner: 'Emma Davis', location: 'Queen\'s Hall', status: 'pending', created_at: '2024-01-20' }
    ],
    products: [
      { id: 1, name: 'Wireless Mouse', category: 'Electronics', price: 38.66, seller: 'TechFix Pro', status: 'available', created_at: '2024-02-01' },
      { id: 2, name: 'Homemade Pizza', category: 'Food', price: 25.00, seller: 'Los Barbados', status: 'available', created_at: '2024-01-15' },
      { id: 3, name: 'Designer T-Shirt', category: 'Fashion', price: 45.00, seller: 'Style Studio', status: 'sold', created_at: '2024-01-20' }
    ],
    orders: [
      { id: 1, customer: 'Chris Wiredu', product: 'Wireless Mouse', total: 64.66, status: 'completed', created_at: '2024-02-01' },
      { id: 2, customer: 'Sarah Johnson', product: 'Homemade Pizza', total: 25.00, status: 'pending', created_at: '2024-01-25' },
      { id: 3, customer: 'Emma Davis', product: 'Designer T-Shirt', total: 45.00, status: 'cancelled', created_at: '2024-01-22' }
    ]
  };
  
  return mockData[tableName] || [];
}

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

module.exports = app;
