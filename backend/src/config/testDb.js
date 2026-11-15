import mongoose from "mongoose";

async function testDatabaseConnection() {
  const testURI = process.env.MONGODB_TEST_URI;

  if (!testURI) {
    throw new Error("MONGODB_TEST_URI is missing from environment variables");
  }

  await mongoose.connect(testURI);

  console.log("Test MongoDB connected successfully!");
}

export default testDatabaseConnection;
