import test from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import User from "../../src/models/User.js";

import {
  protect,
  authorizeRoles,
} from "../../src/middleware/authMiddleware.js";

// Test secret
const TEST_SECRET = "stockwise_test_access_secret";

// Set the environment variable before running tests
process.env.JWT_ACCESS_SECRET = TEST_SECRET;

// Helper: create a valid JWT
function createToken(payload = {}) {
  return jwt.sign(
    {
      userId: "user123",
      businessId: "business123",
      role: "owner",
      ...payload,
    },
    TEST_SECRET,
    { expiresIn: "15m" },
  );
}

// Helper: mock Express request
function createRequest(token) {
  return {
    headers: token ? { authorization: `Bearer ${token}` } : {},
    user: undefined,
  };
}

// Helper: mock Express response
function createResponse() {
  return {
    statusCode: null,
    responseBody: null,

    status(code) {
      this.statusCode = code;
      return this;
    },

    json(data) {
      this.responseBody = data;
      return this;
    },
  };
}

// Helper: mock next()
function createNext() {
  let called = false;

  const next = () => {
    called = true;
  };

  next.wasCalled = () => called;

  return next;
}

function mockUserLookup(user) {
  const originalFindById = User.findById;
  User.findById = () => ({
    select() {
      return {
        lean: async () => user,
      };
    },
  });

  return () => {
    User.findById = originalFindById;
  };
}

// ==========================================
// PROTECT MIDDLEWARE TESTS
// ==========================================

test("protect: should return 401 when authorization header is missing", () => {
  const req = createRequest();
  const res = createResponse();
  const next = createNext();

  protect(req, res, next);

  assert.equal(res.statusCode, 401);
  assert.equal(next.wasCalled(), false);
});

test("protect: should return 401 for invalid Bearer format", () => {
  const req = {
    headers: {
      authorization: "InvalidToken abc123",
    },
  };

  const res = createResponse();
  const next = createNext();

  protect(req, res, next);

  assert.equal(res.statusCode, 401);
  assert.equal(next.wasCalled(), false);
});

test("protect: should return 401 for invalid JWT", () => {
  const req = createRequest("invalid.jwt.token");
  const res = createResponse();
  const next = createNext();

  protect(req, res, next);

  assert.equal(res.statusCode, 401);
  assert.equal(next.wasCalled(), false);
});

test("protect: should return 401 for expired JWT", () => {
  const expiredToken = jwt.sign(
    {
      userId: "user123",
      businessId: "business123",
      role: "owner",
    },
    TEST_SECRET,
    { expiresIn: -1 },
  );

  const req = createRequest(expiredToken);
  const res = createResponse();
  const next = createNext();

  protect(req, res, next);

  assert.equal(res.statusCode, 401);
  assert.equal(next.wasCalled(), false);
});

test("protect: should return 401 when JWT payload is missing userId", () => {
  const token = createToken({ userId: undefined });

  const req = createRequest(token);
  const res = createResponse();
  const next = createNext();

  protect(req, res, next);

  assert.equal(res.statusCode, 401);
  assert.equal(next.wasCalled(), false);
});

test("protect: should return 401 when JWT contains an invalid role", () => {
  const token = createToken({ role: "admin" });

  const req = createRequest(token);
  const res = createResponse();
  const next = createNext();

  protect(req, res, next);

  assert.equal(res.statusCode, 401);
  assert.equal(next.wasCalled(), false);
});

test("protect: should authenticate a valid owner token", async () => {
  const token = createToken({
    role: "owner",
  });

  const req = createRequest(token);
  const res = createResponse();
  const next = createNext();

  const restoreLookup = mockUserLookup({ isActive: true });
  try {
    await protect(req, res, next);
  } finally {
    restoreLookup();
  }

  assert.deepEqual(req.user, {
    userId: "user123",
    businessId: "business123",
    role: "owner",
  });

  assert.equal(next.wasCalled(), true);
  assert.equal(res.statusCode, null);
});

test("protect: should authenticate a valid staff token", async () => {
  const token = createToken({
    role: "staff",
  });

  const req = createRequest(token);
  const res = createResponse();
  const next = createNext();

  const restoreLookup = mockUserLookup({ isActive: true });
  try {
    await protect(req, res, next);
  } finally {
    restoreLookup();
  }

  assert.equal(req.user.role, "staff");
  assert.equal(next.wasCalled(), true);
});

test("protect: should reject an inactive user's access token", async () => {
  const token = createToken({ role: "staff" });
  const req = createRequest(token);
  const res = createResponse();
  const next = createNext();
  const restoreLookup = mockUserLookup({ isActive: false });

  try {
    await protect(req, res, next);
  } finally {
    restoreLookup();
  }

  assert.equal(res.statusCode, 401);
  assert.equal(next.wasCalled(), false);
});

test("protect: should reject an access token from before a credential reset", async () => {
  const token = createToken({ role: "staff", tokenVersion: 1 });
  const req = createRequest(token);
  const res = createResponse();
  const next = createNext();
  const restoreLookup = mockUserLookup({ isActive: true, tokenVersion: 2 });

  try {
    await protect(req, res, next);
  } finally {
    restoreLookup();
  }

  assert.equal(res.statusCode, 401);
  assert.equal(next.wasCalled(), false);
});

// ==========================================
// AUTHORIZE ROLES MIDDLEWARE TESTS
// ==========================================

test("authorizeRoles: should return 401 when req.user is missing", () => {
  const req = {};
  const res = createResponse();
  const next = createNext();

  authorizeRoles("owner")(req, res, next);

  assert.equal(res.statusCode, 401);
  assert.equal(next.wasCalled(), false);
});

test("authorizeRoles: should allow owner on owner-only route", () => {
  const req = {
    user: {
      userId: "user123",
      businessId: "business123",
      role: "owner",
    },
  };

  const res = createResponse();
  const next = createNext();

  authorizeRoles("owner")(req, res, next);

  assert.equal(next.wasCalled(), true);
  assert.equal(res.statusCode, null);
});

test("authorizeRoles: should return 403 when staff accesses owner-only route", () => {
  const req = {
    user: {
      userId: "user456",
      businessId: "business123",
      role: "staff",
    },
  };

  const res = createResponse();
  const next = createNext();

  authorizeRoles("owner")(req, res, next);

  assert.equal(res.statusCode, 403);
  assert.equal(next.wasCalled(), false);
});

test("authorizeRoles: should allow staff on staff-only route", () => {
  const req = {
    user: {
      userId: "user456",
      businessId: "business123",
      role: "staff",
    },
  };

  const res = createResponse();
  const next = createNext();

  authorizeRoles("staff")(req, res, next);

  assert.equal(next.wasCalled(), true);
});

test("authorizeRoles: should allow both owner and staff", () => {
  const req = {
    user: {
      userId: "user456",
      businessId: "business123",
      role: "staff",
    },
  };

  const res = createResponse();
  const next = createNext();

  authorizeRoles("owner", "staff")(req, res, next);

  assert.equal(next.wasCalled(), true);
});
