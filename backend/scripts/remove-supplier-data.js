import "dotenv/config";
import mongoose from "mongoose";

const collectionNames = ["suppliers", "supplierledgerentries", "supplierratings"];

async function removeSupplierData() {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI must point to the database being cleaned.");
  }

  await mongoose.connect(process.env.MONGODB_URI);
  try {
    const databaseName = mongoose.connection.db.databaseName;
    if (process.env.CONFIRM_SUPPLIER_DATA_PURGE !== databaseName) {
      throw new Error(
        `Set CONFIRM_SUPPLIER_DATA_PURGE=${databaseName} to confirm the target database. No records were changed.`,
      );
    }
    if (
      process.env.NODE_ENV === "production" &&
      process.env.ALLOW_PRODUCTION_DATA_PURGE !== "YES"
    ) {
      throw new Error(
        "Production data purge is blocked unless ALLOW_PRODUCTION_DATA_PURGE=YES is also set.",
      );
    }

    const [products, batches, purchaseOrders] = await Promise.all([
      mongoose.connection.db.collection("products").updateMany(
        { preferredSupplierId: { $exists: true } },
        { $unset: { preferredSupplierId: "" } },
      ),
      mongoose.connection.db.collection("batches").updateMany(
        { supplierId: { $exists: true } },
        { $unset: { supplierId: "" } },
      ),
      mongoose.connection.db.collection("purchaseorders").updateMany(
        { supplierId: { $exists: true } },
        { $unset: { supplierId: "" } },
      ),
    ]);

    const dropped = [];
    for (const name of collectionNames) {
      const exists = await mongoose.connection.db
        .listCollections({ name }, { nameOnly: true })
        .hasNext();
      if (exists) {
        await mongoose.connection.db.dropCollection(name);
        dropped.push(name);
      }
    }

    console.log(`Removed supplier references from ${products.modifiedCount} products, ${batches.modifiedCount} batches, and ${purchaseOrders.modifiedCount} purchase orders.`);
    console.log(`Dropped supplier collections: ${dropped.join(", ") || "none found"}.`);
  } finally {
    await mongoose.disconnect();
  }
}

removeSupplierData().catch((error) => {
  console.error(`Supplier data cleanup failed: ${error.message}`);
  process.exitCode = 1;
});
