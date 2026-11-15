import Business from "../models/Business.js";
import User from "../models/User.js";
import bcrypt from "bcrypt";
import mongoose from "mongoose";

async function registerBusiness(business, owner) {
  if (!business || !owner) {
    throw new Error("Business and Owner details are required!");
  }

  if (
    typeof business !== "object" ||
    typeof owner !== "object" ||
    business === null ||
    owner === null ||
    Array.isArray(business) ||
    Array.isArray(owner)
  ) {
    throw new Error("Invalid type of object");
  }

  if (typeof business.name !== "string" || business.name.trim() === "") {
    throw new Error("Invalid business name");
  }

  if (typeof business.address !== "string" || business.address.trim() === "") {
    throw new Error("Invalid business address");
  }

  if (typeof owner.name !== "string" || owner.name.trim() === "") {
    throw new Error("Invalid owner name");
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (typeof business.email !== "string" || business.email.trim() === "") {
    throw new Error("Invalid business email!");
  }

  const businessEmail = business.email.trim();
  if (!emailPattern.test(businessEmail)) {
    throw new Error("Invalid business email!");
  }

  if (typeof owner.email !== "string" || owner.email.trim() === "") {
    throw new Error("Invalid owner email");
  }

  const ownerEmail = owner.email.trim();
  if (!emailPattern.test(ownerEmail)) {
    throw new Error("Invalid owner email");
  }

  const phonePattern = /^\d{10}$/;
  if (typeof business.phone !== "string" || business.phone.trim() === "") {
    throw new Error("Invalid business phone");
  }

  const businessPhone = business.phone.trim();
  if (!phonePattern.test(businessPhone)) {
    throw new Error("Invalid business phone");
  }

  if (
    typeof owner.password !== "string" ||
    owner.password === "" ||
    owner.password.length < 8
  ) {
    throw new Error("Invalid password");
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

    const createdUser = await User.create(
      [
        {
          name: ownerName,
          email: ownerEmail,
          password: hashedPassword,
          businessId: businessId,
          role: "owner",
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
