import mongoose from 'mongoose';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import dns from 'node:dns';

try {
  dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);
} catch (e) {
  // Use default
}

dotenv.config();

// Models
import User from './models/User.js';
import Business from './models/Business.js';
import Content from './models/Content.js';
import Customer from './models/Customer.js';

const seed = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('✅ Connected to MongoDB Atlas');

  // Clear existing data
  await Promise.all([
    User.deleteMany({}),
    Business.deleteMany({}),
    Content.deleteMany({}),
    Customer.deleteMany({}),
  ]);
  console.log('🧹 Cleared existing data');

  // Create Users
  const users = await User.create([
    { name: 'Admin User', email: 'admin@sbcmp.com', password: 'admin123', role: 'admin' },
    { name: 'Jane Manager', email: 'jane@sbcmp.com', password: 'manager123', role: 'manager' },
    { name: 'Bob Editor', email: 'bob@sbcmp.com', password: 'editor123', role: 'editor' },
  ]);
  console.log('👤 Users seeded');

  // Create Businesses
  const businesses = await Business.create([
    {
      name: 'TechNova Solutions',
      type: 'Technology',
      email: 'info@technova.com',
      phone: '+1-555-0101',
      address: { street: '123 Silicon Ave', city: 'San Francisco', state: 'CA', country: 'USA', zip: '94105' },
      website: 'https://technova.com',
      description: 'Cutting-edge software and AI solutions for enterprise clients worldwide.',
      status: 'Active',
      revenue: 2850000,
      employees: 85,
      tags: ['AI', 'Software', 'Enterprise'],
      createdBy: users[0]._id,
    },
    {
      name: 'GreenLeaf Retail',
      type: 'Retail',
      email: 'contact@greenleaf.com',
      phone: '+1-555-0202',
      address: { street: '456 Market St', city: 'New York', state: 'NY', country: 'USA', zip: '10001' },
      website: 'https://greenleaf.com',
      description: 'Eco-friendly retail chain offering sustainable products for modern consumers.',
      status: 'Active',
      revenue: 1420000,
      employees: 210,
      tags: ['Eco', 'Sustainable', 'Retail'],
      createdBy: users[0]._id,
    },
    {
      name: 'HealthFirst Clinic',
      type: 'Healthcare',
      email: 'admin@healthfirst.com',
      phone: '+1-555-0303',
      address: { street: '789 Medical Blvd', city: 'Chicago', state: 'IL', country: 'USA', zip: '60601' },
      website: 'https://healthfirst.com',
      description: 'Premium healthcare services with state-of-the-art diagnostic facilities.',
      status: 'Active',
      revenue: 3100000,
      employees: 320,
      tags: ['Healthcare', 'Medical', 'Clinic'],
      createdBy: users[1]._id,
    },
    {
      name: 'CapitalEdge Finance',
      type: 'Finance',
      email: 'info@capitaledge.com',
      phone: '+1-555-0404',
      address: { street: '321 Wall Street', city: 'New York', state: 'NY', country: 'USA', zip: '10005' },
      website: 'https://capitaledge.com',
      description: 'Investment and wealth management solutions for high-net-worth individuals.',
      status: 'Active',
      revenue: 5200000,
      employees: 150,
      tags: ['Finance', 'Investment', 'Wealth'],
      createdBy: users[0]._id,
    },
    {
      name: 'EduBridge Academy',
      type: 'Education',
      email: 'hello@edubridge.com',
      phone: '+1-555-0505',
      address: { street: '654 Campus Drive', city: 'Boston', state: 'MA', country: 'USA', zip: '02101' },
      website: 'https://edubridge.com',
      description: 'Online and in-person learning platform for professionals and students.',
      status: 'Active',
      revenue: 890000,
      employees: 60,
      tags: ['Education', 'Online Learning', 'Training'],
      createdBy: users[1]._id,
    },
    {
      name: 'ByteCraft Labs',
      type: 'Technology',
      email: 'contact@bytecraft.io',
      phone: '+1-555-0606',
      address: { street: '987 Innovation Hub', city: 'Austin', state: 'TX', country: 'USA', zip: '73301' },
      website: 'https://bytecraft.io',
      description: 'Specialized in mobile app development and cloud infrastructure.',
      status: 'Inactive',
      revenue: 450000,
      employees: 32,
      tags: ['Mobile', 'Cloud', 'Development'],
      createdBy: users[2]._id,
    },
    {
      name: 'Savory Bites Co.',
      type: 'Food & Beverage',
      email: 'info@savorybites.com',
      phone: '+1-555-0707',
      address: { street: '222 Culinary Lane', city: 'Los Angeles', state: 'CA', country: 'USA', zip: '90001' },
      website: 'https://savorybites.com',
      description: 'Premium food products and catering services for corporate and private events.',
      status: 'Active',
      revenue: 780000,
      employees: 95,
      tags: ['Food', 'Catering', 'Premium'],
      createdBy: users[1]._id,
    },
    {
      name: 'UrbanNest Realty',
      type: 'Real Estate',
      email: 'sales@urbannest.com',
      phone: '+1-555-0808',
      address: { street: '111 Property Ave', city: 'Miami', state: 'FL', country: 'USA', zip: '33101' },
      website: 'https://urbannest.com',
      description: 'Premium real estate agency specializing in urban properties and commercial spaces.',
      status: 'Pending',
      revenue: 1900000,
      employees: 45,
      tags: ['Real Estate', 'Commercial', 'Residential'],
      createdBy: users[0]._id,
    },
  ]);
  console.log('🏢 Businesses seeded');

  // Create Content
  await Content.create([
    {
      title: 'The Future of AI in Business Operations',
      type: 'Article',
      body: 'Artificial Intelligence is reshaping the way businesses operate. From automating repetitive tasks to providing deep insights through data analytics, AI is becoming an indispensable tool for modern enterprises...',
      excerpt: 'Explore how AI is transforming business operations and driving efficiency across industries.',
      status: 'Published',
      tags: ['AI', 'Technology', 'Business'],
      category: 'Technology',
      business: businesses[0]._id,
      author: users[0]._id,
      views: 1240,
      likes: 87,
      publishedAt: new Date('2024-10-15'),
    },
    {
      title: 'Sustainable Retail: Building an Eco-Friendly Brand',
      type: 'Blog Post',
      body: 'Consumer awareness around sustainability has never been higher. Retailers who embrace eco-friendly practices are not only reducing their environmental footprint but are also gaining a competitive edge...',
      excerpt: 'How GreenLeaf Retail built a thriving sustainable brand in a competitive market.',
      status: 'Published',
      tags: ['Sustainability', 'Retail', 'Eco-friendly'],
      category: 'Business',
      business: businesses[1]._id,
      author: users[1]._id,
      views: 892,
      likes: 56,
      publishedAt: new Date('2024-10-22'),
    },
    {
      title: 'Q4 2024 Healthcare Innovations Newsletter',
      type: 'Newsletter',
      body: 'Welcome to our quarterly healthcare innovations newsletter. This edition covers the latest advancements in telemedicine, AI diagnostics, and patient care technologies...',
      excerpt: 'Stay updated with the latest healthcare technology innovations and industry trends.',
      status: 'Published',
      tags: ['Healthcare', 'Innovation', 'Newsletter'],
      category: 'Healthcare',
      business: businesses[2]._id,
      author: users[0]._id,
      views: 456,
      likes: 34,
      publishedAt: new Date('2024-11-01'),
    },
    {
      title: 'Investment Strategies for Volatile Markets',
      type: 'Whitepaper',
      body: 'Market volatility presents both challenges and opportunities for investors. This whitepaper outlines proven strategies for portfolio diversification and risk management in uncertain economic conditions...',
      excerpt: 'Comprehensive guide to navigating investment decisions during market uncertainty.',
      status: 'Draft',
      tags: ['Finance', 'Investment', 'Strategy'],
      category: 'Finance',
      business: businesses[3]._id,
      author: users[2]._id,
      views: 123,
      likes: 12,
    },
    {
      title: 'Online Learning Trends 2025: What to Expect',
      type: 'Article',
      body: 'The e-learning landscape is rapidly evolving. From microlearning modules to immersive VR experiences, educational institutions and corporate training programs are embracing digital-first approaches...',
      excerpt: 'A comprehensive look at the emerging trends shaping online education in 2025.',
      status: 'Published',
      tags: ['Education', 'E-learning', 'Future'],
      category: 'Education',
      business: businesses[4]._id,
      author: users[1]._id,
      views: 2103,
      likes: 178,
      publishedAt: new Date('2024-09-30'),
    },
    {
      title: 'TechNova Case Study: Scaling Microservices Architecture',
      type: 'Case Study',
      body: 'TechNova Solutions successfully migrated a monolithic application to a microservices architecture, resulting in 60% improvement in deployment frequency and 45% reduction in system downtime...',
      excerpt: 'How TechNova helped a Fortune 500 client achieve 60% faster deployments.',
      status: 'Published',
      tags: ['Microservices', 'Case Study', 'Architecture'],
      category: 'Technology',
      business: businesses[0]._id,
      author: users[0]._id,
      views: 3456,
      likes: 215,
      publishedAt: new Date('2024-08-15'),
    },
    {
      title: 'Social Media Marketing Guide for Food Brands',
      type: 'Social Media',
      body: 'Food brands that leverage social media effectively can build massive loyal communities. This guide covers platform-specific strategies, content calendars, and engagement tactics...',
      excerpt: 'Master social media marketing for food and beverage brands.',
      status: 'Scheduled',
      tags: ['Social Media', 'Marketing', 'Food'],
      category: 'Marketing',
      business: businesses[6]._id,
      author: users[2]._id,
      views: 0,
      likes: 0,
      scheduledAt: new Date('2024-12-01'),
    },
    {
      title: 'Press Release: UrbanNest Realty Opens Miami Office',
      type: 'Press Release',
      body: 'UrbanNest Realty is proud to announce the opening of its flagship Miami office, expanding our portfolio to serve the rapidly growing South Florida real estate market...',
      excerpt: 'UrbanNest Realty expands to Miami, targeting luxury and commercial properties.',
      status: 'Archived',
      tags: ['Real Estate', 'Press Release', 'Expansion'],
      category: 'Corporate',
      business: businesses[7]._id,
      author: users[1]._id,
      views: 234,
      likes: 18,
      publishedAt: new Date('2024-07-10'),
    },
  ]);
  console.log('📄 Content seeded');

  // Create Customers
  await Customer.create([
    {
      firstName: 'Alice', lastName: 'Johnson',
      email: 'alice.johnson@email.com', phone: '+1-555-1001', company: 'Johnson & Co.',
      business: businesses[0]._id, status: 'VIP',
      address: { street: '10 Oak St', city: 'San Francisco', state: 'CA', country: 'USA', zip: '94102' },
      totalPurchases: 12, totalSpent: 48500, source: 'Referral',
      notes: 'Long-term client. Prefers email communication.',
      tags: ['VIP', 'Tech', 'Enterprise'],
      lastContactDate: new Date('2024-11-01'),
    },
    {
      firstName: 'Robert', lastName: 'Smith',
      email: 'robert.smith@email.com', phone: '+1-555-1002', company: 'SmithTech',
      business: businesses[1]._id, status: 'Active',
      address: { street: '25 Elm Ave', city: 'New York', state: 'NY', country: 'USA', zip: '10002' },
      totalPurchases: 7, totalSpent: 15200, source: 'Website',
      notes: 'Interested in bulk orders. Follow up quarterly.',
      tags: ['Retail', 'Bulk'],
      lastContactDate: new Date('2024-10-25'),
    },
    {
      firstName: 'Maria', lastName: 'Garcia',
      email: 'maria.garcia@email.com', phone: '+1-555-1003', company: 'GarciaMed',
      business: businesses[2]._id, status: 'Active',
      address: { street: '50 Maple Dr', city: 'Chicago', state: 'IL', country: 'USA', zip: '60602' },
      totalPurchases: 4, totalSpent: 9800, source: 'Referral',
      notes: 'Healthcare professional, interested in clinic partnership.',
      tags: ['Healthcare', 'Professional'],
      lastContactDate: new Date('2024-11-05'),
    },
    {
      firstName: 'David', lastName: 'Lee',
      email: 'david.lee@email.com', phone: '+1-555-1004', company: 'Lee Investments',
      business: businesses[3]._id, status: 'VIP',
      address: { street: '5 Wall St', city: 'New York', state: 'NY', country: 'USA', zip: '10006' },
      totalPurchases: 25, totalSpent: 125000, source: 'Cold Call',
      notes: 'High-value client. Manages multiple portfolios.',
      tags: ['Finance', 'VIP', 'Investment'],
      lastContactDate: new Date('2024-11-08'),
    },
    {
      firstName: 'Sarah', lastName: 'Brown',
      email: 'sarah.brown@email.com', phone: '+1-555-1005', company: 'BrownEdu',
      business: businesses[4]._id, status: 'Lead',
      address: { street: '30 University Ave', city: 'Boston', state: 'MA', country: 'USA', zip: '02102' },
      totalPurchases: 0, totalSpent: 0, source: 'Social Media',
      notes: 'Potential partner for corporate training programs.',
      tags: ['Education', 'Lead'],
      lastContactDate: new Date('2024-10-30'),
    },
    {
      firstName: 'James', lastName: 'Wilson',
      email: 'james.wilson@email.com', phone: '+1-555-1006', company: 'Wilson Tech',
      business: businesses[0]._id, status: 'Active',
      address: { street: '15 Tech Park', city: 'Austin', state: 'TX', country: 'USA', zip: '73302' },
      totalPurchases: 9, totalSpent: 32000, source: 'Website',
      notes: 'Software developer, needs cloud solutions.',
      tags: ['Tech', 'Cloud'],
      lastContactDate: new Date('2024-11-02'),
    },
    {
      firstName: 'Emily', lastName: 'Davis',
      email: 'emily.davis@email.com', phone: '+1-555-1007', company: 'Davis Catering',
      business: businesses[6]._id, status: 'Active',
      address: { street: '8 Gourmet Blvd', city: 'Los Angeles', state: 'CA', country: 'USA', zip: '90002' },
      totalPurchases: 15, totalSpent: 22500, source: 'Referral',
      notes: 'Regular corporate events client.',
      tags: ['Food', 'Events', 'Corporate'],
      lastContactDate: new Date('2024-10-28'),
    },
    {
      firstName: 'Michael', lastName: 'Martinez',
      email: 'michael.martinez@email.com', phone: '+1-555-1008', company: 'Martinez Properties',
      business: businesses[7]._id, status: 'Lead',
      address: { street: '90 Beach Dr', city: 'Miami', state: 'FL', country: 'USA', zip: '33102' },
      totalPurchases: 1, totalSpent: 5000, source: 'Walk-in',
      notes: 'Interested in commercial properties in downtown Miami.',
      tags: ['Real Estate', 'Commercial'],
      lastContactDate: new Date('2024-11-07'),
    },
    {
      firstName: 'Jennifer', lastName: 'Taylor',
      email: 'jennifer.taylor@email.com', phone: '+1-555-1009', company: 'Taylor Wellness',
      business: businesses[2]._id, status: 'Inactive',
      address: { street: '45 Health St', city: 'Chicago', state: 'IL', country: 'USA', zip: '60603' },
      totalPurchases: 2, totalSpent: 3200, source: 'Email Campaign',
      notes: 'Was active client, follow up to re-engage.',
      tags: ['Healthcare', 'Wellness'],
      lastContactDate: new Date('2024-08-15'),
    },
    {
      firstName: 'Christopher', lastName: 'Anderson',
      email: 'chris.anderson@email.com', phone: '+1-555-1010', company: 'Anderson Group',
      business: businesses[1]._id, status: 'Active',
      address: { street: '72 Commerce Rd', city: 'Seattle', state: 'WA', country: 'USA', zip: '98101' },
      totalPurchases: 6, totalSpent: 11800, source: 'Website',
      notes: 'Eco-conscious buyer, interested in sustainable products.',
      tags: ['Retail', 'Eco', 'Sustainable'],
      lastContactDate: new Date('2024-11-03'),
    },
  ]);
  console.log('👥 Customers seeded');

  console.log('\n✅ Database seeded successfully into MongoDB Atlas!');
  console.log('📧 Demo Admin Login: admin@sbcmp.com / admin123');
  mongoose.connection.close();
};

seed().catch((err) => {
  console.error('❌ Seed error:', err);
  mongoose.connection.close();
  process.exit(1);
});
