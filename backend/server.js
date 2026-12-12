const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const connectDB = require('./config/db');

// Load environment variables
dotenv.config();

// Connect to database
connectDB().catch((error) => console.error(`MongoDB connection error: ${error.message}`));

const app = express();

// Middleware
app.use(cors());
app.use(express.json()); // Body parser

// Routes
// app.use('/api/works', require('./routes/workRoutes'));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/features', require('./routes/featureRoutes'));
app.use('/api/projects', require('./routes/projectRoutes'));
app.use('/api/services', require('./routes/serviceRoutes'));
app.use('/api/banners', require('./routes/bannerRoutes'));
app.use('/api/team-activities', require('./routes/teamActivityRoutes'));
app.use('/api/team-members', require('./routes/teamMemberRoutes'));
app.use('/api/partners', require('./routes/partnerRoutes'));
app.use('/api/contact-banners', require('./routes/contactBannerRoutes'));
app.use('/api/portfolio-banners', require('./routes/portfolioBannerRoutes'));
app.use('/api/contact-submissions', require('./routes/contactSubmissionRoutes'));
// app.use('/api/users', require('./routes/userRoutes')); // User auth removed
app.get('/', (req, res) => {
  res.send('API is running...');
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
