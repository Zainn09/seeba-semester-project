// OpenAPI 3.1 specification — single source of truth for /api/openapi and
// the human-readable /api/docs page. Keep in sync with the route handlers.

const errorSchema = {
  type: 'object',
  properties: {
    error: {
      type: 'object',
      properties: {
        code: { type: 'string' },
        message: { type: 'string' },
      },
      required: ['code', 'message'],
    },
  },
};

const json = (schema: object) => ({
  'application/json': { schema },
});

const err = (description: string) => ({
  description,
  content: json(errorSchema),
});

const productSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    name: { type: 'string' },
    slug: { type: 'string' },
    description: { type: 'string' },
    priceCents: { type: 'integer', description: 'Price in USD cents' },
    sku: { type: 'string' },
    imageUrl: { type: 'string', nullable: true },
    stockQuantity: { type: 'integer' },
    lowStockThreshold: { type: 'integer' },
    isActive: { type: 'boolean' },
    inStock: { type: 'boolean' },
    category: {
      type: 'object',
      properties: { name: { type: 'string' }, slug: { type: 'string' } },
    },
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
  },
};

const orderSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    orderNumber: { type: 'string', example: 'STK-MXG2XTYGXE67' },
    status: {
      type: 'string',
      enum: ['PENDING', 'PAID', 'SHIPPED', 'DELIVERED', 'CANCELLED'],
    },
    customerName: { type: 'string' },
    customerEmail: { type: 'string', format: 'email' },
    totalCents: { type: 'integer' },
    createdAt: { type: 'string', format: 'date-time' },
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          quantity: { type: 'integer' },
          unitPriceCents: { type: 'integer' },
          productId: { type: 'string' },
        },
      },
    },
  },
};

const jsonBody = (schema: object, example?: object) => ({
  required: true,
  content: json(example ? { ...schema, example } : schema),
});

const unauthorized = err('Not logged in');
const forbidden = err('Logged in but not an admin');
const validation = err('Invalid request body or parameters');

export const openApiSpec = {
  openapi: '3.1.0',
  info: {
    title: 'Stocky API',
    version: '1.0.0',
    description:
      'REST API for the Stocky e-commerce & inventory platform. Authentication uses an HttpOnly session cookie set by /api/auth/login. Mutating endpoints are rate limited.',
  },
  servers: [{ url: '/', description: 'Current host' }],
  components: {
    securitySchemes: {
      sessionCookie: {
        type: 'apiKey',
        in: 'cookie',
        name: 'stocky_session',
        description: 'HttpOnly session cookie issued by POST /api/auth/login',
      },
    },
    schemas: { Product: productSchema, Order: orderSchema, Error: errorSchema },
  },
  paths: {
    '/api/health': {
      get: {
        summary: 'Health check',
        description: 'Liveness and database connectivity. Returns 503 when degraded.',
        responses: {
          '200': { description: 'Service healthy', content: json({ type: 'object' }) },
          '503': { description: 'Degraded — database unreachable' },
        },
      },
    },
    '/api/products': {
      get: {
        summary: 'List products',
        parameters: [
          { name: 'q', in: 'query', schema: { type: 'string' }, description: 'Search name/description/SKU' },
          { name: 'category', in: 'query', schema: { type: 'string' }, description: 'Category slug' },
          {
            name: 'sort',
            in: 'query',
            schema: { type: 'string', enum: ['newest', 'price-asc', 'price-desc', 'name'] },
          },
          { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1 } },
        ],
        responses: {
          '200': {
            description: 'Paginated active products',
            content: json({
              type: 'object',
              properties: {
                items: { type: 'array', items: productSchema },
                total: { type: 'integer' },
                page: { type: 'integer' },
                totalPages: { type: 'integer' },
              },
            }),
          },
          '500': err('Internal error'),
        },
      },
      post: {
        summary: 'Create a product (admin)',
        security: [{ sessionCookie: [] }],
        requestBody: jsonBody(
          {
            type: 'object',
            required: ['name', 'slug', 'sku', 'price', 'categoryId'],
            properties: {
              name: { type: 'string', minLength: 2, maxLength: 120 },
              slug: { type: 'string', pattern: '^[a-z0-9]+(-[a-z0-9]+)*$' },
              description: { type: 'string', maxLength: 4000 },
              price: { type: 'string', example: '19.99', description: 'USD amount (or priceCents integer)' },
              sku: { type: 'string' },
              imageUrl: { type: 'string', nullable: true },
              stockQuantity: { type: 'integer', minimum: 0 },
              lowStockThreshold: { type: 'integer', minimum: 0 },
              isActive: { type: 'boolean' },
              categoryId: { type: 'string' },
            },
          },
          {
            name: 'Wireless Speaker',
            slug: 'wireless-speaker',
            description: 'Portable Bluetooth speaker',
            price: '39.99',
            sku: 'EL-1010',
            categoryId: 'cat_id_here',
            stockQuantity: 25,
            lowStockThreshold: 5,
          }
        ),
        responses: {
          '201': { description: 'Created', content: json({ type: 'object', properties: { product: productSchema } }) },
          '400': validation,
          '401': unauthorized,
          '403': forbidden,
          '409': err('Duplicate slug or SKU'),
          '429': err('Rate limited'),
        },
      },
    },
    '/api/products/{id}': {
      get: {
        summary: 'Get one product by id, or by ?slug=',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          '200': { description: 'Product', content: json({ type: 'object', properties: { /* productSchema inline */ } }) },
          '404': err('Not found'),
        },
      },
      patch: {
        summary: 'Update a product (admin)',
        security: [{ sessionCookie: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: jsonBody({
          type: 'object',
          description: 'Any subset of the create-product fields',
          properties: { name: { type: 'string' }, price: { type: 'string' }, isActive: { type: 'boolean' } },
        }),
        responses: {
          '200': { description: 'Updated', content: json({ type: 'object', properties: { product: productSchema } }) },
          '400': validation,
          '401': unauthorized,
          '403': forbidden,
          '404': err('Not found'),
        },
      },
      delete: {
        summary: 'Deactivate a product (admin) — soft delete, hidden from store',
        security: [{ sessionCookie: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          '200': { description: 'Deactivated', content: json({ type: 'object' }) },
          '401': unauthorized,
          '403': forbidden,
          '404': err('Not found'),
        },
      },
    },
    '/api/orders': {
      post: {
        summary: 'Place an order (logged-in users)',
        description:
          'Validates live stock and prices, decrements inventory, and records stock movements atomically. Send an Idempotency-Key header to make retries safe.',
        security: [{ sessionCookie: [] }],
        parameters: [
          {
            name: 'Idempotency-Key',
            in: 'header',
            required: false,
            schema: { type: 'string' },
            description: 'UUID reused on retries — same key returns the same order',
          },
        ],
        requestBody: jsonBody(
          {
            type: 'object',
            required: ['customerName', 'customerEmail', 'items'],
            properties: {
              customerName: { type: 'string' },
              customerEmail: { type: 'string', format: 'email' },
              items: {
                type: 'array',
                items: {
                  type: 'object',
                  required: ['productId', 'quantity'],
                  properties: { productId: { type: 'string' }, quantity: { type: 'integer', minimum: 1 } },
                },
              },
            },
          },
          {
            customerName: 'Demo Customer',
            customerEmail: 'customer@stocky.dev',
            items: [{ productId: 'clx…', quantity: 2 }],
          }
        ),
        responses: {
          '201': { description: 'Order created', content: json({ type: 'object', properties: { order: orderSchema } }) },
          '400': err('Empty cart or invalid items'),
          '401': unauthorized,
          '409': err('Insufficient stock'),
          '422': err('Product unavailable'),
          '429': err('Rate limited'),
        },
      },
      get: {
        summary: "List the current user's orders",
        security: [{ sessionCookie: [] }],
        responses: {
          '200': {
            description: 'Orders',
            content: json({ type: 'object', properties: { orders: { type: 'array', items: orderSchema } } }),
          },
          '401': unauthorized,
        },
      },
    },
    '/api/orders/{orderNumber}': {
      patch: {
        summary: 'Update order status (admin)',
        description: 'Cancelling returns the order stock to inventory with RETURN movements.',
        security: [{ sessionCookie: [] }],
        parameters: [{ name: 'orderNumber', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: jsonBody({
          type: 'object',
          required: ['status'],
          properties: {
            status: { type: 'string', enum: ['PENDING', 'PAID', 'SHIPPED', 'DELIVERED', 'CANCELLED'] },
          },
        }),
        responses: {
          '200': { description: 'Updated', content: json({ type: 'object', properties: { order: orderSchema } }) },
          '400': validation,
          '401': unauthorized,
          '403': forbidden,
          '404': err('Not found'),
        },
      },
    },
    '/api/inventory/adjust': {
      post: {
        summary: 'Adjust stock (admin)',
        description:
          'Records a StockMovement and updates the product quantity. Stock can never go below zero.',
        security: [{ sessionCookie: [] }],
        requestBody: jsonBody(
          {
            type: 'object',
            required: ['productId', 'change', 'reason'],
            properties: {
              productId: { type: 'string' },
              change: { type: 'integer', description: 'Positive = stock in, negative = stock out' },
              reason: { type: 'string', enum: ['RESTOCK', 'ADJUSTMENT', 'DAMAGE', 'RETURN', 'PURCHASE'] },
              note: { type: 'string', maxLength: 500 },
            },
          },
          { productId: 'clx…', change: 24, reason: 'RESTOCK', note: 'Supplier delivery #4821' }
        ),
        responses: {
          '200': { description: 'Adjusted', content: json({ type: 'object', properties: { product: productSchema } }) },
          '400': validation,
          '401': unauthorized,
          '403': forbidden,
          '404': err('Product not found'),
          '409': err('Would make stock negative'),
          '429': err('Rate limited'),
        },
      },
    },
    '/api/auth/register': {
      post: {
        summary: 'Create a customer account and start a session',
        requestBody: jsonBody(
          {
            type: 'object',
            required: ['name', 'email', 'password'],
            properties: {
              name: { type: 'string', minLength: 2, maxLength: 80 },
              email: { type: 'string', format: 'email' },
              password: { type: 'string', minLength: 8, maxLength: 128 },
            },
          },
          { name: 'Ali Khan', email: 'ali@example.com', password: 'supersecret1' }
        ),
        responses: {
          '201': { description: 'Account created, session cookie set', content: json({ type: 'object' }) },
          '400': validation,
          '409': err('Email already registered'),
          '429': err('Rate limited'),
        },
      },
    },
    '/api/auth/login': {
      post: {
        summary: 'Verify credentials and start a session',
        requestBody: jsonBody(
          { type: 'object', required: ['email', 'password'], properties: { email: { type: 'string' }, password: { type: 'string' } } },
          { email: 'customer@stocky.dev', password: 'customer123' }
        ),
        responses: {
          '200': { description: 'Logged in, session cookie set', content: json({ type: 'object' }) },
          '400': validation,
          '401': err('Incorrect email or password'),
          '429': err('Rate limited'),
        },
      },
    },
    '/api/auth/logout': {
      post: {
        summary: 'Clear the session cookie',
        responses: { '200': { description: 'Logged out', content: json({ type: 'object' }) } },
      },
    },
    '/api/auth/me': {
      get: {
        summary: 'Current session user',
        security: [{ sessionCookie: [] }],
        responses: {
          '200': { description: 'User', content: json({ type: 'object' }) },
          '401': unauthorized,
        },
      },
    },
  },
} as const;
