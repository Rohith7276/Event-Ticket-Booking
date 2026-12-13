export const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "Event Ticket Booking System API",
    version: "1.0.0",
    description:
      "REST API for user authentication, upcoming event discovery & search with backend pagination (default page size 50), transactional ticket booking with PostgreSQL row locking, and admin inventory management.",
  },
  servers: [
    {
      url: "/",
      description: "Current server",
    },
    {
      url: "http://localhost:5000",
      description: "Local development server",
    },
    {
      url: "https://event-ticket-booking-f9t6.onrender.com",
      description: "Production Render deployment",
    },
  ],
  tags: [
    { name: "Health", description: "Service and database health checks" },
    { name: "Auth", description: "Registration, login, and user profile" },
    { name: "Events", description: "Event browsing, search, pagination, and admin CRUD" },
    { name: "Bookings", description: "Ticket booking, cancellation, and seat inventory" },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
    },
    schemas: {
      ErrorResponse: {
        type: "object",
        properties: {
          error: { type: "string", example: "Validation failed" },
        },
      },
      User: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          name: { type: "string", example: "Demo User" },
          email: { type: "string", format: "email", example: "user@ticketbooking.demo" },
          role: { type: "string", enum: ["USER", "ADMIN"], example: "USER" },
          created_at: { type: "string", format: "date-time" },
        },
      },
      Event: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          event_code: { type: "string", example: "EVT-CONCERT-01" },
          name: { type: "string", example: "Midnight Synthwave Tour" },
          venue: { type: "string", example: "Starlight Arena, Bengaluru" },
          category: { type: "string", example: "Concert" },
          date_time: { type: "string", format: "date-time" },
          ticket_price: { type: "string", example: "799.00" },
          seats_available: { type: "integer", example: 120 },
          description: { type: "string" },
          image_url: { type: "string", nullable: true, example: "/banners/concert.svg" },
          organizer: { type: "string", example: "Starlight Live Entertainment" },
          duration_minutes: { type: "integer", example: 150 },
          created_at: { type: "string", format: "date-time" },
        },
      },
      EventInput: {
        type: "object",
        required: [
          "event_code",
          "name",
          "venue",
          "category",
          "date_time",
          "ticket_price",
          "seats_available",
        ],
        properties: {
          event_code: { type: "string", example: "EVT-CONCERT-99" },
          name: { type: "string", example: "Indie Live Night" },
          venue: { type: "string", example: "Starlight Arena, Bengaluru" },
          category: { type: "string", example: "Concert" },
          date_time: { type: "string", format: "date-time" },
          ticket_price: { type: "number", minimum: 0, example: 799 },
          seats_available: { type: "integer", minimum: 0, example: 100 },
          description: { type: "string" },
          image_url: { type: "string", nullable: true },
          organizer: { type: "string", maxLength: 120 },
          duration_minutes: { type: "integer", minimum: 1, example: 120 },
        },
      },
      Pagination: {
        type: "object",
        properties: {
          page: { type: "integer", example: 1 },
          limit: { type: "integer", example: 50 },
          totalItems: { type: "integer", example: 120 },
          totalPages: { type: "integer", example: 3 },
          hasNextPage: { type: "boolean", example: true },
          hasPrevPage: { type: "boolean", example: false },
        },
      },
      Booking: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          user_id: { type: "string", format: "uuid" },
          event_id: { type: "string", format: "uuid" },
          tickets: { type: "integer", example: 2 },
          total_price: { type: "string", example: "1598.00" },
          booked_at: { type: "string", format: "date-time" },
          status: { type: "string", enum: ["CONFIRMED", "CANCELLED"] },
        },
      },
    },
  },
  paths: {
    "/": {
      get: {
        tags: ["Health"],
        summary: "API root status",
        responses: {
          200: {
            description: "API is running",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { message: { type: "string" } },
                },
              },
            },
          },
        },
      },
    },
    "/api/health": {
      get: {
        tags: ["Health"],
        summary: "Database connectivity health check",
        responses: {
          200: {
            description: "Service and PostgreSQL database are healthy",
          },
          503: {
            description: "Database connection failed",
          },
        },
      },
    },
    "/api/auth/register": {
      post: {
        tags: ["Auth"],
        summary: "Register a new USER account",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["name", "email", "password"],
                properties: {
                  name: { type: "string", example: "Alice" },
                  email: { type: "string", format: "email", example: "alice@example.com" },
                  password: { type: "string", minLength: 6, example: "Password123!" },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: "Account registered",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { user: { $ref: "#/components/schemas/User" } },
                },
              },
            },
          },
          400: { description: "Validation error" },
          409: { description: "Email is already registered" },
        },
      },
    },
    "/api/auth/login": {
      post: {
        tags: ["Auth"],
        summary: "Authenticate and receive a JWT bearer token",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email", "password"],
                properties: {
                  email: { type: "string", format: "email", example: "user@ticketbooking.demo" },
                  password: { type: "string", example: "UserPass123!" },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: "Authenticated successfully",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    token: { type: "string" },
                    user: { $ref: "#/components/schemas/User" },
                  },
                },
              },
            },
          },
          401: { description: "Invalid email or password" },
        },
      },
    },
    "/api/auth/me": {
      get: {
        tags: ["Auth"],
        summary: "Get the currently authenticated user's profile",
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: "Current user profile",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { user: { $ref: "#/components/schemas/User" } },
                },
              },
            },
          },
          401: { description: "Unauthorized" },
        },
      },
    },
    "/api/events": {
      get: {
        tags: ["Events"],
        summary: "List paginated events (upcoming by default, page size 50)",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "page",
            in: "query",
            schema: { type: "integer", minimum: 1, default: 1 },
            description: "1-based page number",
          },
          {
            name: "limit",
            in: "query",
            schema: { type: "integer", minimum: 1, maximum: 500, default: 50 },
            description: "Number of events per page (default 50)",
          },
          {
            name: "includePast",
            in: "query",
            schema: { type: "string", enum: ["true", "false"] },
            description: "Admin-only flag to include past events",
          },
        ],
        responses: {
          200: {
            description: "Paginated events list",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    events: {
                      type: "array",
                      items: { $ref: "#/components/schemas/Event" },
                    },
                    pagination: { $ref: "#/components/schemas/Pagination" },
                  },
                },
              },
            },
          },
          400: { description: "Invalid pagination query parameters" },
          401: { description: "Unauthorized" },
        },
      },
      post: {
        tags: ["Events"],
        summary: "Create a new event (ADMIN only)",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/EventInput" },
            },
          },
        },
        responses: {
          201: {
            description: "Event created",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { event: { $ref: "#/components/schemas/Event" } },
                },
              },
            },
          },
          400: { description: "Validation error" },
          403: { description: "Admin access required" },
          409: { description: "Event code already exists" },
        },
      },
    },
    "/api/events/search": {
      get: {
        tags: ["Events"],
        summary: "Search and filter events with backend pagination (default page size 50)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: "q", in: "query", schema: { type: "string" }, description: "Keyword match across name, venue, category, code, organizer, description" },
          { name: "name", in: "query", schema: { type: "string" } },
          { name: "category", in: "query", schema: { type: "string" } },
          { name: "venue", in: "query", schema: { type: "string" } },
          { name: "from", in: "query", schema: { type: "string", format: "date-time" } },
          { name: "to", in: "query", schema: { type: "string", format: "date-time" } },
          { name: "minPrice", in: "query", schema: { type: "number", minimum: 0 } },
          { name: "maxPrice", in: "query", schema: { type: "number", minimum: 0 } },
          { name: "includePast", in: "query", schema: { type: "string", enum: ["true", "false"] } },
          { name: "page", in: "query", schema: { type: "integer", minimum: 1, default: 1 } },
          { name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: 500, default: 50 } },
        ],
        responses: {
          200: {
            description: "Paginated matching events",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    events: {
                      type: "array",
                      items: { $ref: "#/components/schemas/Event" },
                    },
                    pagination: { $ref: "#/components/schemas/Pagination" },
                  },
                },
              },
            },
          },
          400: { description: "Invalid query parameters" },
          401: { description: "Unauthorized" },
        },
      },
    },
    "/api/events/{id}": {
      get: {
        tags: ["Events"],
        summary: "Get a single event by ID",
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } },
        ],
        responses: {
          200: {
            description: "Event details",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { event: { $ref: "#/components/schemas/Event" } },
                },
              },
            },
          },
          404: { description: "Event not found" },
        },
      },
      put: {
        tags: ["Events"],
        summary: "Update an event (ADMIN only)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/EventInput" },
            },
          },
        },
        responses: {
          200: { description: "Event updated" },
          400: { description: "Validation error" },
          403: { description: "Admin access required" },
          404: { description: "Event not found" },
          409: { description: "Event code conflict" },
        },
      },
      delete: {
        tags: ["Events"],
        summary: "Delete an event (ADMIN only)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } },
        ],
        responses: {
          200: { description: "Event deleted" },
          403: { description: "Admin access required" },
          404: { description: "Event not found" },
        },
      },
    },
    "/api/events/{id}/book": {
      post: {
        tags: ["Bookings"],
        summary: "Book tickets for an upcoming event using transactional seat locking",
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["tickets"],
                properties: {
                  tickets: { type: "integer", minimum: 1, example: 2 },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: "Booking confirmed",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { booking: { $ref: "#/components/schemas/Booking" } },
                },
              },
            },
          },
          400: { description: "Invalid ticket count or past event" },
          404: { description: "Event not found" },
          409: { description: "Not enough seats available" },
        },
      },
    },
    "/api/events/{id}/add-seats": {
      post: {
        tags: ["Bookings"],
        summary: "Add seats to an event (ADMIN only)",
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["seats"],
                properties: {
                  seats: { type: "integer", minimum: 1, example: 25 },
                },
              },
            },
          },
        },
        responses: {
          200: { description: "Seats added" },
          403: { description: "Admin access required" },
          404: { description: "Event not found" },
        },
      },
    },
    "/api/bookings/me": {
      get: {
        tags: ["Bookings"],
        summary: "Get bookings for the authenticated user",
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: "User bookings list",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    bookings: {
                      type: "array",
                      items: { $ref: "#/components/schemas/Booking" },
                    },
                  },
                },
              },
            },
          },
          401: { description: "Unauthorized" },
        },
      },
    },
    "/api/bookings/{id}/cancel": {
      post: {
        tags: ["Bookings"],
        summary: "Cancel an existing booking before the event starts and restore seats",
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } },
        ],
        responses: {
          200: { description: "Booking cancelled" },
          400: { description: "Already cancelled or event already started" },
          403: { description: "Not authorized to cancel this booking" },
          404: { description: "Booking not found" },
        },
      },
    },
  },
};
