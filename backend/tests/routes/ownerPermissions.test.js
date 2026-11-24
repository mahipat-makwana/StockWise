import test, { after } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import request from "supertest";
import User from "../../src/models/User.js";
import app from "../../src/app.js";

const previousAccessSecret = process.env.JWT_ACCESS_SECRET;
const accessSecret = "route-guard-test-secret-with-at-least-32-bytes";
process.env.JWT_ACCESS_SECRET = accessSecret;
const originalFindById = User.findById;
let sessionUser = { isActive: true };
User.findById = () => ({
  select() {
    return {
      lean: async () => sessionUser,
    };
  },
});

const staffToken = jwt.sign(
  {
    userId: "111111111111111111111111",
    businessId: "222222222222222222222222",
    role: "staff",
  },
  accessSecret,
);
const auth = { Authorization: `Bearer ${staffToken}` };

after(() => {
  User.findById = originalFindById;
  if (previousAccessSecret === undefined) {
    delete process.env.JWT_ACCESS_SECRET;
  } else {
    process.env.JWT_ACCESS_SECRET = previousAccessSecret;
  }
});

test("staff cannot list, create, remove, or reactivate staff accounts", async () => {
  const staffId = "666666666666666666666666";
  const [listResponse, createResponse, removeResponse, reactivateResponse] = await Promise.all([
    request(app).get("/api/v1/users/staff").set(auth),
    request(app)
      .post("/api/v1/users/staff")
      .set(auth)
      .send({ name: "Denied Staff", email: "denied@example.test", password: "password123" }),
    request(app)
      .delete(`/api/v1/users/staff/${staffId}`)
      .set(auth),
    request(app)
      .patch(`/api/v1/users/staff/${staffId}/reactivate`)
      .set(auth),
  ]);

  assert.equal(listResponse.status, 403);
  assert.equal(createResponse.status, 403);
  assert.equal(removeResponse.status, 403);
  assert.equal(reactivateResponse.status, 403);
});

test("staff cannot create, update, or delete products", async () => {
  const productId = "333333333333333333333333";
  const [createResponse, updateResponse, deleteResponse] = await Promise.all([
    request(app).post("/api/v1/products").set(auth).send({}),
    request(app).patch(`/api/v1/products/${productId}`).set(auth).send({}),
    request(app).delete(`/api/v1/products/${productId}`).set(auth),
  ]);

  assert.deepEqual(
    [createResponse.status, updateResponse.status, deleteResponse.status],
    [403, 403, 403],
  );
});

test("staff cannot create, update, or delete categories", async () => {
  const categoryId = "444444444444444444444444";
  const [createResponse, updateResponse, deleteResponse] = await Promise.all([
    request(app).post("/api/v1/categories").set(auth).send({}),
    request(app).patch(`/api/v1/categories/${categoryId}`).set(auth).send({}),
    request(app).delete(`/api/v1/categories/${categoryId}`).set(auth),
  ]);

  assert.deepEqual(
    [createResponse.status, updateResponse.status, deleteResponse.status],
    [403, 403, 403],
  );
});

test("staff cannot create, update, or delete suppliers", async () => {
  const supplierId = "555555555555555555555555";
  const [createResponse, updateResponse, deleteResponse] = await Promise.all([
    request(app).post("/api/v1/suppliers").set(auth).send({}),
    request(app).patch(`/api/v1/suppliers/${supplierId}`).set(auth).send({}),
    request(app).delete(`/api/v1/suppliers/${supplierId}`).set(auth),
  ]);

  assert.deepEqual(
    [createResponse.status, updateResponse.status, deleteResponse.status],
    [403, 403, 403],
  );
});

test("inactive staff cannot use an existing access token", async () => {
  sessionUser = { isActive: false };
  const response = await request(app).get("/api/v1/products").set(auth);
  sessionUser = { isActive: true };

  assert.equal(response.status, 401);
});
