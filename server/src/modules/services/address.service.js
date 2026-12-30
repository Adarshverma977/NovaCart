import mongoose from "mongoose";
import Address from "../models/address.model.js";
import AppError from "../../shared/errors/AppError.js";

const validateAddressId = (addressId) => {
  if (!mongoose.isValidObjectId(addressId)) {
    throw new AppError("Invalid address ID", 400);
  }
};

const findUserAddress = async (userId, addressId, session = null) => {
  const query = Address.findOne({
    _id: addressId,
    user: userId,
  });

  if (session) {
    query.session(session);
  }

  const address = await query;

  if (!address) {
    throw new AppError("Address not found", 404);
  }

  return address;
};

export const createAddress = async (userId, addressData) => {
  const session = await mongoose.startSession();
  let createdAddress;

  try {
    await session.withTransaction(async () => {
      const addressCount = await Address.countDocuments({
        user: userId,
      }).session(session);

      const shouldBeDefault = addressData.isDefault || addressCount === 0;

      if (shouldBeDefault) {
        await Address.updateMany(
          { user: userId, isDefault: true },
          { $set: { isDefault: false } },
          { session },
        );
      }

      const address = new Address({
        ...addressData,
        user: userId,
        isDefault: shouldBeDefault,
      });

      await address.save({ session });
      createdAddress = address;
    });

    return createdAddress;
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError(
        "Unable to set default address. Please try again",
        409,
      );
    }

    throw error;
  } finally {
    await session.endSession();
  }
};

export const getAddresses = async (userId) => {
  return Address.find({ user: userId })
    .sort({
      isDefault: -1,
      createdAt: -1,
    })
    .lean();
};

export const getAddressById = async (userId, addressId) => {
  validateAddressId(addressId);

  return findUserAddress(userId, addressId);
};

export const updateAddress = async (userId, addressId, updateData) => {
  validateAddressId(addressId);

  const session = await mongoose.startSession();
  let updatedAddress;

  try {
    await session.withTransaction(async () => {
      await findUserAddress(userId, addressId, session);

      if (updateData.isDefault === true) {
        await Address.updateMany(
          {
            user: userId,
            _id: { $ne: addressId },
            isDefault: true,
          },
          { $set: { isDefault: false } },
          { session },
        );
      }

      updatedAddress = await Address.findOneAndUpdate(
        {
          _id: addressId,
          user: userId,
        },
        { $set: updateData },
        {
          new: true,
          runValidators: true,
          session,
        },
      );

      if (!updatedAddress) {
        throw new AppError("Address not found", 404);
      }
    });

    return updatedAddress;
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError(
        "Unable to update default address. Please try again",
        409,
      );
    }

    throw error;
  } finally {
    await session.endSession();
  }
};

export const setDefaultAddress = async (userId, addressId) => {
  validateAddressId(addressId);

  const session = await mongoose.startSession();
  let defaultAddress;

  try {
    await session.withTransaction(async () => {
      await findUserAddress(userId, addressId, session);

      await Address.updateMany(
        {
          user: userId,
          isDefault: true,
          _id: { $ne: addressId },
        },
        { $set: { isDefault: false } },
        { session },
      );

      defaultAddress = await Address.findOneAndUpdate(
        {
          _id: addressId,
          user: userId,
        },
        { $set: { isDefault: true } },
        {
          new: true,
          runValidators: true,
          session,
        },
      );

      if (!defaultAddress) {
        throw new AppError("Address not found", 404);
      }
    });

    return defaultAddress;
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError(
        "Unable to set default address. Please try again",
        409,
      );
    }

    throw error;
  } finally {
    await session.endSession();
  }
};

export const deleteAddress = async (userId, addressId) => {
  validateAddressId(addressId);

  const session = await mongoose.startSession();
  let deletedAddress;

  try {
    await session.withTransaction(async () => {
      const address = await findUserAddress(userId, addressId, session);

      deletedAddress = await Address.findOneAndDelete(
        {
          _id: addressId,
          user: userId,
        },
        { session },
      );

      if (address.isDefault) {
        const nextDefaultAddress = await Address.findOne({
          user: userId,
        })
          .sort({ createdAt: -1, _id: -1 })
          .session(session);

        if (nextDefaultAddress) {
          nextDefaultAddress.isDefault = true;
          await nextDefaultAddress.save({ session });
        }
      }
    });

    return deletedAddress;
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError(
        "Unable to update default address. Please try again",
        409,
      );
    }

    throw error;
  } finally {
    await session.endSession();
  }
};
