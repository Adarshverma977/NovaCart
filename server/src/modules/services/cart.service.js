import mongoose from "mongoose";
import Cart from "../models/cart.model.js";
import Product from "../models/product.model.js";
import AppError from "../../shared/errors/AppError.js";

const getProductVariant = async (productId, variantId) => {
  if (
    !mongoose.isValidObjectId(productId) ||
    !mongoose.isValidObjectId(variantId)
  ) {
    throw new AppError("Invalid product or variant ID", 400);
  }

  const product = await Product.findById(productId).select(
    "name slug images status variants",
  );

  if (!product || product.status !== "active") {
    throw new AppError("Product is unavailable", 404);
  }

  const variant = product.variants.id(variantId);

  if (!variant || !variant.isActive) {
    throw new AppError("Product variant is unavailable", 404);
  }

  return { product, variant };
};

const getPopulatedCart = async (userId) => {
  const cart = await Cart.findOne({ user: userId }).populate({
    path: "items.product",
    select: "name slug images status variants",
  });

  if (!cart) {
    return {
      items: [],
      summary: {
        totalItems: 0,
        subtotal: 0,
      },
    };
  }

  let totalItems = 0;
  let subtotal = 0;

  const items = cart.items.map((item) => {
    const product = item.product;

    if (!product) {
      return {
        _id: item._id,
        product: null,
        variant: null,
        quantity: item.quantity,
        isAvailable: false,
        subtotal: 0,
      };
    }

    const variant = product.variants.id(item.variantId);

    const isAvailable =
      product.status === "active" &&
      Boolean(variant) &&
      variant.isActive &&
      variant.stock >= item.quantity;

    const itemSubtotal = variant ? variant.price * item.quantity : 0;

    totalItems += item.quantity;

    if (isAvailable) {
      subtotal += itemSubtotal;
    }

    return {
      _id: item._id,
      product: {
        _id: product._id,
        name: product.name,
        slug: product.slug,
        images: product.images,
      },
      variant: variant
        ? {
            _id: variant._id,
            sku: variant.sku,
            attributes: variant.attributes,
            price: variant.price,
            stock: variant.stock,
            isActive: variant.isActive,
          }
        : null,
      quantity: item.quantity,
      isAvailable,
      subtotal: itemSubtotal,
    };
  });

  return {
    items,
    summary: {
      totalItems,
      subtotal,
    },
  };
};

export const getCart = async (userId) => {
  return getPopulatedCart(userId);
};

export const addCartItem = async (userId, itemData) => {
  const { productId, variantId, quantity } = itemData;

  const { product, variant } = await getProductVariant(productId, variantId);

  if (variant.stock < quantity) {
    throw new AppError(`Only ${variant.stock} units are available`, 409);
  }

  let cart = await Cart.findOne({ user: userId });

  if (!cart) {
    try {
      cart = await Cart.create({
        user: userId,
        items: [],
      });
    } catch (error) {
      if (error.code !== 11000) {
        throw error;
      }

      cart = await Cart.findOne({ user: userId });
    }
  }

  const existingItem = cart.items.find(
    (item) =>
      item.product.toString() === product._id.toString() &&
      item.variantId.toString() === variant._id.toString(),
  );

  if (existingItem) {
    const updatedQuantity = existingItem.quantity + quantity;

    if (updatedQuantity > variant.stock) {
      throw new AppError(`Only ${variant.stock} units are available`, 409);
    }

    existingItem.quantity = updatedQuantity;
  } else {
    cart.items.push({
      product: product._id,
      variantId: variant._id,
      quantity,
    });
  }

  await cart.save();

  return getPopulatedCart(userId);
};

export const updateCartItemQuantity = async (userId, itemData) => {
  const { productId, variantId, quantity } = itemData;

  const { product, variant } = await getProductVariant(productId, variantId);

  if (variant.stock < quantity) {
    throw new AppError(`Only ${variant.stock} units are available`, 409);
  }

  const cart = await Cart.findOne({ user: userId });

  if (!cart) {
    throw new AppError("Cart not found", 404);
  }

  const item = cart.items.find(
    (cartItem) =>
      cartItem.product.toString() === product._id.toString() &&
      cartItem.variantId.toString() === variant._id.toString(),
  );

  if (!item) {
    throw new AppError("Cart item not found", 404);
  }

  item.quantity = quantity;

  await cart.save();

  return getPopulatedCart(userId);
};

export const removeCartItem = async (userId, itemData) => {
  const { productId, variantId } = itemData;

  if (
    !mongoose.isValidObjectId(productId) ||
    !mongoose.isValidObjectId(variantId)
  ) {
    throw new AppError("Invalid product or variant ID", 400);
  }

  const cart = await Cart.findOne({ user: userId });

  if (!cart) {
    throw new AppError("Cart not found", 404);
  }

  const initialLength = cart.items.length;

  cart.items = cart.items.filter(
    (item) =>
      item.product.toString() !== productId.toString() ||
      item.variantId.toString() !== variantId.toString(),
  );

  if (cart.items.length === initialLength) {
    throw new AppError("Cart item not found", 404);
  }

  await cart.save();

  return getPopulatedCart(userId);
};

export const clearCart = async (userId) => {
  const cart = await Cart.findOne({ user: userId });

  if (!cart) {
    return {
      items: [],
      summary: {
        totalItems: 0,
        subtotal: 0,
      },
    };
  }

  cart.items = [];

  await cart.save();

  return getPopulatedCart(userId);
};
