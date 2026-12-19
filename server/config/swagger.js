const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Smart Business & Content Management Platform (SBCMP) API',
    version: '1.0.0',
    description:
      'RESTful API documentation for SBCMP covering Authentication, User Management, Businesses, Content, Customers, Dashboard Analytics, and Redis Caching.',
  },
  servers: [
    {
      url: 'http://localhost:5001',
      description: 'Local Development Server',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      ErrorResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          message: { type: 'string', example: 'Validation or authorization error' },
        },
      },
      LoginRequest: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email', example: 'admin@sbcmp.com' },
          password: { type: 'string', example: 'admin123' },
        },
      },
      RegisterRequest: {
        type: 'object',
        required: ['name', 'email', 'password'],
        properties: {
          name: { type: 'string', example: 'Test User' },
          email: { type: 'string', format: 'email', example: 'user@example.com' },
          password: { type: 'string', minLength: 6, example: 'secret123' },
          role: { type: 'string', enum: ['admin', 'manager', 'editor'], example: 'editor' },
        },
      },
      BusinessInput: {
        type: 'object',
        required: ['name', 'type', 'email', 'phone'],
        properties: {
          name: { type: 'string', example: 'Apex Tech Solutions' },
          type: {
            type: 'string',
            enum: ['Retail', 'Technology', 'Healthcare', 'Finance', 'Education', 'Manufacturing', 'Food & Beverage', 'Real Estate', 'Consulting', 'Other'],
            example: 'Technology',
          },
          email: { type: 'string', format: 'email', example: 'contact@apextech.com' },
          phone: { type: 'string', example: '+1-555-0199' },
          status: { type: 'string', enum: ['Active', 'Inactive', 'Pending'], example: 'Active' },
          revenue: { type: 'number', example: 250000 },
          employees: { type: 'number', example: 25 },
          website: { type: 'string', example: 'https://apextech.com' },
          description: { type: 'string', example: 'Enterprise software provider' },
        },
      },
      ContentInput: {
        type: 'object',
        required: ['title', 'type'],
        properties: {
          title: { type: 'string', example: 'Redis Caching in Modern Web Apps' },
          type: {
            type: 'string',
            enum: ['Article', 'Blog Post', 'Video', 'Infographic', 'Newsletter', 'Social Media', 'Press Release', 'Case Study', 'Whitepaper'],
            example: 'Article',
          },
          excerpt: { type: 'string', example: 'How Redis lowers database latency.' },
          body: { type: 'string', example: 'Detailed technical guide...' },
          status: { type: 'string', enum: ['Draft', 'Published', 'Archived', 'Scheduled'], example: 'Published' },
          category: { type: 'string', example: 'Technology' },
          tags: { type: 'array', items: { type: 'string' }, example: ['Redis', 'Performance'] },
        },
      },
      CustomerInput: {
        type: 'object',
        required: ['firstName', 'lastName', 'email'],
        properties: {
          firstName: { type: 'string', example: 'John' },
          lastName: { type: 'string', example: 'Doe' },
          email: { type: 'string', format: 'email', example: 'john.doe@example.com' },
          phone: { type: 'string', example: '+1-555-0200' },
          company: { type: 'string', example: 'Acme Corp' },
          status: { type: 'string', enum: ['Active', 'Inactive', 'Lead', 'VIP'], example: 'Active' },
          source: {
            type: 'string',
            enum: ['Website', 'Referral', 'Social Media', 'Email Campaign', 'Walk-in', 'Cold Call', 'Other'],
            example: 'Website',
          },
          totalPurchases: { type: 'number', example: 3 },
          totalSpent: { type: 'number', example: 4500 },
        },
      },
    },
  },
  tags: [
    { name: 'Health', description: 'Service & DB health checks' },
    { name: 'Auth', description: 'Authentication & profile endpoints' },
    { name: 'Users', description: 'Admin user management' },
    { name: 'Businesses', description: 'Business CRUD & analytics' },
    { name: 'Content', description: 'Content CRUD & engagement' },
    { name: 'Customers', description: 'Customer CRM CRUD & analytics' },
    { name: 'Dashboard', description: 'Cached dashboard aggregations' },
    { name: 'Redis', description: 'Redis cache monitoring & benchmarking' },
  ],
  paths: {
    '/api/health': {
      get: {
        tags: ['Health'],
        summary: 'Check server, database, and cache status',
        responses: {
          200: { description: 'Server and database are healthy' },
          503: { description: 'Database disconnected' },
        },
      },
    },
    '/api/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new user account',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/RegisterRequest' } } },
        },
        responses: {
          201: { description: 'User registered and JWT token returned' },
          400: { description: 'Validation error or duplicate email' },
        },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Login with email and password',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginRequest' } } },
        },
        responses: {
          200: { description: 'Login successful with JWT token' },
          400: { description: 'Missing or invalid email format' },
          401: { description: 'Invalid credentials or deactivated account' },
        },
      },
    },
    '/api/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Get authenticated user profile',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Current user details' },
          401: { description: 'Missing or invalid token' },
        },
      },
    },
    '/api/auth/profile': {
      put: {
        tags: ['Auth'],
        summary: 'Update current user profile',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  name: { type: 'string', example: 'Updated Name' },
                  avatar: { type: 'string', example: 'https://example.com/avatar.png' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Profile updated' },
          400: { description: 'Validation error' },
          401: { description: 'Unauthorized' },
        },
      },
    },
    '/api/auth/change-password': {
      put: {
        tags: ['Auth'],
        summary: 'Change user password',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['currentPassword', 'newPassword'],
                properties: {
                  currentPassword: { type: 'string' },
                  newPassword: { type: 'string', minLength: 6 },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Password changed' },
          400: { description: 'Incorrect current password or short new password' },
        },
      },
    },
    '/api/auth/2fa/setup': {
      post: {
        tags: ['Auth'],
        summary: 'Generate a Base32 TOTP secret and otpauth URI for 2FA setup',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Secret and otpauthUrl returned' },
          400: { description: '2FA already enabled' },
        },
      },
    },
    '/api/auth/2fa/enable': {
      post: {
        tags: ['Auth'],
        summary: 'Verify a 6-digit TOTP code to enable 2FA and receive backup codes',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['code'],
                properties: { code: { type: 'string', example: '123456' } },
              },
            },
          },
        },
        responses: {
          200: { description: '2FA enabled with one-time backup codes' },
          400: { description: 'Invalid or expired code' },
        },
      },
    },
    '/api/auth/2fa/verify-login': {
      post: {
        tags: ['Auth'],
        summary: 'Complete 2FA login with tempToken and 6-digit TOTP or backup code',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['tempToken', 'code'],
                properties: {
                  tempToken: { type: 'string' },
                  code: { type: 'string', example: '123456' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Full JWT token returned' },
          401: { description: 'Invalid code or expired tempToken' },
        },
      },
    },
    '/api/auth/2fa/disable': {
      post: {
        tags: ['Auth'],
        summary: 'Disable 2FA after confirming user password',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['password'],
                properties: { password: { type: 'string' } },
              },
            },
          },
        },
        responses: {
          200: { description: '2FA disabled' },
          400: { description: 'Incorrect password' },
        },
      },
    },
    '/api/users': {
      get: {
        tags: ['Users'],
        summary: 'List all users (Admin only)',
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: 'Paginated list of users' },
          403: { description: 'Admins only' },
        },
      },
    },
    '/api/businesses': {
      get: {
        tags: ['Businesses'],
        summary: 'List businesses with search, filter, and pagination',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'status', in: 'query', schema: { type: 'string' } },
          { name: 'type', in: 'query', schema: { type: 'string' } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 10 } },
        ],
        responses: { 200: { description: 'List of businesses' } },
      },
      post: {
        tags: ['Businesses'],
        summary: 'Create a new business',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/BusinessInput' } } },
        },
        responses: {
          201: { description: 'Business created' },
          400: { description: 'Validation error' },
        },
      },
    },
    '/api/businesses/stats': {
      get: {
        tags: ['Businesses'],
        summary: 'Get aggregated business metrics',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Aggregated business metrics' } },
      },
    },
    '/api/businesses/{id}': {
      get: {
        tags: ['Businesses'],
        summary: 'Get business by ID',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          200: { description: 'Business found' },
          400: { description: 'Invalid ID format' },
          404: { description: 'Business not found' },
        },
      },
      put: {
        tags: ['Businesses'],
        summary: 'Update business by ID',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/BusinessInput' } } },
        },
        responses: { 200: { description: 'Business updated' }, 404: { description: 'Not found' } },
      },
      delete: {
        tags: ['Businesses'],
        summary: 'Delete business by ID',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Business deleted' }, 404: { description: 'Not found' } },
      },
    },
    '/api/content': {
      get: {
        tags: ['Content'],
        summary: 'List content items with search, filter, and pagination',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'List of content items' } },
      },
      post: {
        tags: ['Content'],
        summary: 'Create a new content item',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/ContentInput' } } },
        },
        responses: { 201: { description: 'Content created' }, 400: { description: 'Validation error' } },
      },
    },
    '/api/content/stats': {
      get: {
        tags: ['Content'],
        summary: 'Get aggregated content statistics',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Aggregated content stats' } },
      },
    },
    '/api/content/{id}': {
      get: {
        tags: ['Content'],
        summary: 'Get content item by ID (increments views)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Content item' }, 404: { description: 'Not found' } },
      },
      put: {
        tags: ['Content'],
        summary: 'Update content item',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Content updated' } },
      },
      delete: {
        tags: ['Content'],
        summary: 'Delete content item',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Content deleted' } },
      },
    },
    '/api/content/{id}/like': {
      patch: {
        tags: ['Content'],
        summary: 'Increment likes on a content item',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Likes incremented' } },
      },
    },
    '/api/customers': {
      get: {
        tags: ['Customers'],
        summary: 'List customers with search, filter, and pagination',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'List of customers' } },
      },
      post: {
        tags: ['Customers'],
        summary: 'Create a new customer',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/CustomerInput' } } },
        },
        responses: { 201: { description: 'Customer created' }, 400: { description: 'Validation error' } },
      },
    },
    '/api/customers/stats': {
      get: {
        tags: ['Customers'],
        summary: 'Get aggregated customer statistics',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Aggregated customer stats' } },
      },
    },
    '/api/customers/{id}': {
      get: {
        tags: ['Customers'],
        summary: 'Get customer by ID',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Customer found' }, 404: { description: 'Not found' } },
      },
      put: {
        tags: ['Customers'],
        summary: 'Update customer',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Customer updated' } },
      },
      delete: {
        tags: ['Customers'],
        summary: 'Delete customer',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Customer deleted' } },
      },
    },
    '/api/dashboard/stats': {
      get: {
        tags: ['Dashboard'],
        summary: 'Get cached dashboard KPIs, charts, and top businesses',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Dashboard analytics payload with cache metadata' } },
      },
    },
    '/api/redis/stats': {
      get: {
        tags: ['Redis'],
        summary: 'Get Redis/In-Memory cache hit rate, keys, and memory stats',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Cache stats' } },
      },
    },
    '/api/redis/keys': {
      get: {
        tags: ['Redis'],
        summary: 'List active cached keys and TTLs',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'List of cached keys' } },
      },
    },
    '/api/redis/keys/{key}': {
      delete: {
        tags: ['Redis'],
        summary: 'Invalidate a specific cache key',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'key', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Key invalidated' } },
      },
    },
    '/api/redis/warm': {
      post: {
        tags: ['Redis'],
        summary: 'Pre-warm cache with recent businesses, customers, content, and dashboard stats',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Cache pre-warmed' } },
      },
    },
    '/api/redis/flush': {
      post: {
        tags: ['Redis'],
        summary: 'Flush all cached keys',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Cache flushed' } },
      },
    },
    '/api/redis/benchmark': {
      post: {
        tags: ['Redis'],
        summary: 'Run 100-operation cache write/read benchmark',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Benchmark results' } },
      },
    },
  },
};

export default swaggerSpec;
