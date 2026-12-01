import Business from "../models/Business.js";
import User from "../models/User.js";
import bcrypt from "bcrypt";
import mongoose from "mongoose";
import Warehouse from "../models/Warehouse.js";

async function registerBusiness(business, owner) {
  const badRequest = (message) => Object.assign(new Error(message), { statusCode: 400 });
  if (!business || !owner) {
    throw badRequest("Business and Owner details are required!");
  }

  if (
    typeof business !== "object" ||
    typeof owner !== "object" ||
    business === null ||
    owner === null ||
    Array.isArray(business) ||
    Array.isArray(owner)
  ) {
    throw badRequest("Invalid type of object");
  }

  if (typeof business.name !== "string" || business.name.trim() === "") {
    throw badRequest("Invalid business name");
  }

  if (typeof business.address !== "string" || business.address.trim() === "") {
    throw badRequest("Invalid business address");
  }

  if (typeof owner.name !== "string" || owner.name.trim() === "") {
    throw badRequest("Invalid owner name");
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (typeof business.email !== "string" || business.email.trim() === "") {
    throw badRequest("Invalid business email!");
  }

  const businessEmail = business.email.trim();
  if (!emailPattern.test(businessEmail)) {
    throw badRequest("Invalid business email!");
  }

  if (typeof owner.email !== "string" || owner.email.trim() === "") {
    throw badRequest("Invalid owner email");
  }

  const ownerEmail = owner.email.trim();
  if (!emailPattern.test(ownerEmail)) {
    throw badRequest("Invalid owner email");
  }

  const phonePattern = /^\d{10}$/;
  if (typeof business.phone !== "string" || business.phone.trim() === "") {
    throw badRequest("Invalid business phone");
  }

  const businessPhone = business.phone.trim();
  if (!phonePattern.test(businessPhone)) {
    throw badRequest("Invalid business phone");
  }

  if (
    typeof owner.password !== "string" ||
    owner.password === "" ||
    owner.password.length < 8
  ) {
    throw badRequest("Password must be at least 8 characters long");
  }
  const businessName = business.name.trim();
  const businessAddress = business.address.trim();
  const ownerName = owner.name.trim();

  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const hashedPassword = await bcrypt.hash(owner.password, 12);

    const createdBusiness = await Business.create(
      [
        {
          name: businessName,
          email: businessEmail,
          phone: businessPhone,
          address: businessAddress,
        },
      ],
      { session },
    );

    const businessId = createdBusiness[0]._id;
    const [defaultWarehouse] = await Warehouse.create([{ businessId, code: "MAIN", name: "Main Warehouse" }], { session });

    const createdUser = await User.create(
      [
        {
          name: ownerName,
          email: ownerEmail,
          password: hashedPassword,
          businessId: businessId,
          role: "owner",
          warehouseId: null,
        },
      ],
      { session },
    );

    await session.commitTransaction();
    return {
      businessId: createdBusiness[0]._id,
      businessName: createdBusiness[0].name,
      ownerId: createdUser[0]._id,
      ownerName: createdUser[0].name,
      ownerEmail: createdUser[0].email,
      defaultWarehouseId: defaultWarehouse._id,
    };
  } catch (error) {
    try {
      await session.abortTransaction();
    } catch (rollbackError) {
      console.error(rollbackError);
    }
    throw error;
  } finally {
    await session.endSession();
  }
}

export default registerBusiness;
