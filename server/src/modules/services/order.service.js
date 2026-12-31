import mongoose from "mongoose";
import crypto from "crypto";
import Order from "../models/order.model.js";
import Cart from "../models/cart.model.js";
import Address from "../models/address.model.js";
import Product from "../models/product.model.js";
import ProductSku from "../models/product-sku.model.js";
import StockMovement from "../models/stock-movement.model.js";
import Coupon from "../models/coupon.model.js";
import CouponRedemption from "../models/coupon-redemption.model.js";
import Seller from "../models/seller.model.js";
import AppError from "../../shared/errors/AppError.js";

const roundMoney = (value) => Math.round(value * 100) / 100;

const generateOrderNumber = () =>
  `NC-${Date.now()}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

const snapshotAddress = (address) => ({
  fullName: address.fullName,
  phone: address.phone,
  alternatePhone: address.alternatePhone,
  addressLine1: address.addressLine1,
  addressLine2: address.addressLine2,
  landmark: address.landmark,
  city: address.city,
  state: address.state,
  postalCode: address.postalCode,
  country: address.country,
  addressType: address.addressType,
});

const getOwnedAddress = async (addressId, userId, session) => {
  const address = await Address.findOne({
    _id: addressId,
    user: userId,
  })
    .session(session)
    .lean();

  if (!address) {
    throw new AppError("Address not found", 404);
  }

  return address;
};

const getOrderStatus = (items) => {
  const statuses = items.map((item) => item.status);

  if (statuses.every((status) => status === "cancelled")) {
    return "cancelled";
  }

  if (statuses.every((status) => status === "delivered")) {
    return "delivered";
  }

  if (
    statuses.every(
      (status) =>
        status === "shipped" ||
        status === "delivered" ||
        status === "cancelled",
    )
  ) {
    return statuses.includes("cancelled") ? "partially_cancelled" : "shipped";
  }

  if (
    statuses.some((status) => status === "shipped" || status === "delivered")
  ) {
    return "partially_shipped";
  }

  if (statuses.some((status) => status === "cancelled")) {
    return "partially_cancelled";
  }

  if (
    statuses.every(
      (status) => status === "processing" || status === "cancelled",
    )
  ) {
    return "processing";
  }

  return "confirmed";
};

const validateAndCalculateCoupon = async (code, userId, cartItems, session) => {
  const coupon = await Coupon.findOne({
    code: code.toUpperCase(),
    isActive: true,
  }).session(session);

  if (!coupon) {
    throw new AppError("Invalid or inactive coupon", 404);
  }

  const now = new Date();

  if (now < coupon.startsAt || now >= coupon.expiresAt) {
    throw new AppError("Coupon is not currently active", 400);
  }

  if (coupon.usageLimit !== null && coupon.usageCount >= coupon.usageLimit) {
    throw new AppError("Coupon usage limit reached", 409);
  }

  const userUsageCount = await CouponRedemption.countDocuments({
    coupon: coupon._id,
    user: userId,
    status: { $in: ["reserved", "redeemed"] },
  }).session(session);

  if (userUsageCount >= coupon.perUserLimit) {
    throw new AppError("You have reached this coupon's usage limit", 409);
  }

  let cartSubtotal = 0;
  let eligibleSubtotal = 0;

  for (const item of cartItems) {
    const lineTotal = item.unitPrice * item.quantity;
    cartSubtotal += lineTotal;

    const excluded = coupon.excludedProducts.some(
      (id) => id.toString() === item.product.toString(),
    );

    const productIncluded =
      coupon.applicableProducts.length === 0 ||
      coupon.applicableProducts.some(
        (id) => id.toString() === item.product.toString(),
      );

    const categoryIncluded =
      coupon.applicableCategories.length === 0 ||
      coupon.applicableCategories.some(
        (id) => id.toString() === item.category.toString(),
      );

    const sellerIncluded =
      coupon.ownerType === "platform" ||
      item.seller.toString() === coupon.seller.toString();

    if (!excluded && productIncluded && categoryIncluded && sellerIncluded) {
      eligibleSubtotal += lineTotal;
    }
  }

  if (cartSubtotal < coupon.minimumOrderValue) {
    throw new AppError(
      `Minimum order value of ${coupon.minimumOrderValue} is required`,
      400,
    );
  }

  if (eligibleSubtotal <= 0) {
    throw new AppError("Coupon is not applicable to these products", 400);
  }

  let discount =
    coupon.discountType === "percentage"
      ? (eligibleSubtotal * coupon.discountValue) / 100
      : coupon.discountValue;

  if (coupon.discountType === "percentage" && coupon.maximumDiscount !== null) {
    discount = Math.min(discount, coupon.maximumDiscount);
  }

  discount = roundMoney(Math.min(discount, eligibleSubtotal));

  return {
    coupon,
    cartSubtotal: roundMoney(cartSubtotal),
    eligibleSubtotal: roundMoney(eligibleSubtotal),
    discount,
  };
};


const allocateDiscount = (items, discount) => {
  const eligibleItems = items.filter((item) => item.eligibleSubtotal > 0);

  const eligibleSubtotal = eligibleItems.reduce(
    (sum, item) => sum + item.eligibleSubtotal,
    0,
  );

  let allocated = 0;
  let eligibleIndex = 0;

  return items.map((item) => {
    let itemDiscount = 0;

    if (item.eligibleSubtotal > 0 && eligibleSubtotal > 0) {
      eligibleIndex += 1;

      itemDiscount =
        eligibleIndex === eligibleItems.length
          ? roundMoney(discount - allocated)
          : roundMoney((discount * item.eligibleSubtotal) / eligibleSubtotal);

      itemDiscount = Math.min(itemDiscount, item.subtotal);
      allocated += itemDiscount;
    }

    return {
      ...item,
      discountAmount: itemDiscount,
      total: roundMoney(item.subtotal - itemDiscount),
    };
  });
};


const syncOrderStatus = (order) => {
  order.status = getOrderStatus(order.items);
};

export const createOrder = async (userId, orderData) => {
  const session = await mongoose.startSession();
  let createdOrder;

  try {
    await session.withTransaction(async () => {
      const cart = await Cart.findOne({ user: userId }).session(session);

      if (!cart || cart.items.length === 0) {
        throw new AppError("Your cart is empty", 400);
      }

      const shippingAddress = await getOwnedAddress(
        orderData.shippingAddressId,
        userId,
        session,
      );

      const billingAddress = orderData.billingAddressSameAsShipping
        ? shippingAddress
        : await getOwnedAddress(orderData.billingAddressId, userId, session);

      const productIds = cart.items.map((item) => item.product);

      const products = await Product.find({
        _id: { $in: productIds },
        status: "active",
      }).session(session);

      const productMap = new Map(
        products.map((product) => [product._id.toString(), product]),
      );

      const skuRecords = await ProductSku.find({
        product: { $in: productIds },
      })
        .session(session)
        .lean();

      const skuMap = new Map(
        skuRecords.map((record) => [
          `${record.product}:${record.variantId}`,
          record,
        ]),
      );

      const preparedItems = [];

      for (const cartItem of cart.items) {
        const product = productMap.get(cartItem.product.toString());

        if (!product) {
          throw new AppError("One or more products are unavailable", 409);
        }

        const variant = product.variants.id(cartItem.variantId);

        if (!variant || !variant.isActive) {
          throw new AppError("One or more variants are unavailable", 409);
        }

        if (variant.stock < cartItem.quantity) {
          throw new AppError(`${product.name} has insufficient stock`, 409);
        }

        const skuRecord = skuMap.get(`${product._id}:${variant._id}`);

        if (!skuRecord) {
          throw new AppError("Product SKU record not found", 409);
        }

        const image =
          product.images.find((entry) => entry.isPrimary)?.url ??
          product.images[0]?.url ??
          null;

        const subtotal = roundMoney(variant.price * cartItem.quantity);

        preparedItems.push({
          product: product._id,
          variantId: variant._id,
          seller: product.seller,
          productName: product.name,
          productSlug: product.slug,
          sku: variant.sku,
          variantAttributes: variant.attributes,
          image,
          unitPrice: variant.price,
          quantity: cartItem.quantity,
          subtotal,
          category: product.category,
          eligibleSubtotal: 0,
          total: subtotal,
          discountAmount: 0,
          productDocument: product,
          variantDocument: variant,
          skuRecord,
        });
      }

      const subtotal = roundMoney(
        preparedItems.reduce((sum, item) => sum + item.subtotal, 0),
      );

      let discount = 0;
      let coupon = null;

      if (orderData.couponCode) {
        const couponResult = await validateAndCalculateCoupon(
          orderData.couponCode,
          userId,
          preparedItems,
          session,
        );

        coupon = couponResult.coupon;
        discount = couponResult.discount;

        for (const item of preparedItems) {
          const excluded = coupon.excludedProducts.some(
            (id) => id.toString() === item.product.toString(),
          );

          const productIncluded =
            coupon.applicableProducts.length === 0 ||
            coupon.applicableProducts.some(
              (id) => id.toString() === item.product.toString(),
            );

          const categoryIncluded =
            coupon.applicableCategories.length === 0 ||
            coupon.applicableCategories.some(
              (id) => id.toString() === item.category.toString(),
            );

          const sellerIncluded =
            coupon.ownerType === "platform" ||
            item.seller.toString() === coupon.seller.toString();

          if (
            !excluded &&
            productIncluded &&
            categoryIncluded &&
            sellerIncluded
          ) {
            item.eligibleSubtotal = item.subtotal;
          }
        }
      }

      const allocatedItems = allocateDiscount(preparedItems, discount);

      const orderItems = allocatedItems.map((item) => ({
        product: item.product,
        variantId: item.variantId,
        seller: item.seller,
        productName: item.productName,
        productSlug: item.productSlug,
        sku: item.sku,
        variantAttributes: item.variantAttributes,
        image: item.image,
        unitPrice: item.unitPrice,
        quantity: item.quantity,
        subtotal: item.subtotal,
        discountAmount: item.discountAmount,
        total: item.total,
      }));

      for (const item of preparedItems) {
        const product = item.productDocument;
        const variant = item.variantDocument;
        const previousStock = variant.stock;
        const newStock = previousStock - item.quantity;

        const stockUpdate = await Product.updateOne(
          {
            _id: product._id,
            status: "active",
            variants: {
              $elemMatch: {
                _id: variant._id,
                isActive: true,
                stock: { $gte: item.quantity },
              },
            },
          },
          {
            $inc: {
              "variants.$.stock": -item.quantity,
            },
          },
          { session },
        );

        if (stockUpdate.modifiedCount !== 1) {
          throw new AppError(
            `${item.productName} is no longer available in the requested quantity`,
            409,
          );
        }

        await StockMovement.create(
          [
            {
              sku: item.sku,
              product: item.product,
              variantId: item.variantId,
              seller: item.seller,
              performedBy: userId,
              type: "decrease",
              previousStock,
              quantity: item.quantity,
              newStock,
              reason: "Customer order placed",
            },
          ],
          { session },
        );
      }

      const orderNumber = generateOrderNumber();

      const [order] = await Order.create(
        [
          {
            orderNumber,
            user: userId,
            items: orderItems,
            shippingAddress: snapshotAddress(shippingAddress),
            billingAddress: snapshotAddress(billingAddress),
            billingAddressSameAsShipping:
              orderData.billingAddressSameAsShipping,
            coupon: {
              coupon: coupon?._id ?? null,
              code: coupon?.code ?? null,
              discountAmount: discount,
            },
            pricing: {
              subtotal,
              discount,
              shipping: 0,
              tax: 0,
              total: roundMoney(subtotal - discount),
            },
            payment: {
              method: orderData.paymentMethod,
              status: "pending",
            },
            status: "confirmed",
          },
        ],
        { session },
      );

      if (coupon) {
        const couponUpdate = await Coupon.updateOne(
          {
            _id: coupon._id,
            isActive: true,
            ...(coupon.usageLimit !== null
              ? { usageCount: { $lt: coupon.usageLimit } }
              : {}),
          },
          {
            $inc: { usageCount: 1 },
          },
          { session },
        );

        if (couponUpdate.modifiedCount !== 1) {
          throw new AppError("Coupon usage limit reached", 409);
        }

        await CouponRedemption.create(
          [
            {
              coupon: coupon._id,
              user: userId,
              order: order._id,
              couponCode: coupon.code,
              discountAmount: discount,
              status:
                orderData.paymentMethod === "online" ? "reserved" : "redeemed",
              redeemedAt: new Date(),
            },
          ],
          { session },
        );
      }

      cart.items = [];
      await cart.save({ session });

      createdOrder = order;
    });

    return createdOrder;
  } finally {
    await session.endSession();
  }
};

export const getMyOrders = async (
  userId,
  { page = 1, limit = 20, status } = {},
) => {
  const filter = { user: userId };

  if (status) filter.status = status;

  const skip = (page - 1) * limit;

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Order.countDocuments(filter),
  ]);

  return {
    orders,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page < Math.ceil(total / limit),
      hasPreviousPage: page > 1 && total > 0,
    },
  };
};

export const getOrderById = async (orderId, userId, role) => {
  const filter = { _id: orderId };

  if (role === "customer") filter.user = userId;

  const order = await Order.findOne(filter).lean();

  if (!order) {
    throw new AppError("Order not found", 404);
  }

  if (role === "seller") {
    const seller = await Seller.findOne({
      user: userId,
      status: "approved",
    }).select("_id");

    if (!seller) {
      throw new AppError("Approved seller profile required", 403);
    }

    order.items = order.items.filter(
      (item) => item.seller.toString() === userId.toString(),
    );

    if (!order.items.length) {
      throw new AppError("Order not found", 404);
    }
  }

  return order;
};

export const cancelOrder = async (orderId, userId, reason) => {
  const session = await mongoose.startSession();
  let result;

  try {
    await session.withTransaction(async () => {
      const order = await Order.findOne({
        _id: orderId,
        user: userId,
      }).session(session);

      if (!order) {
        throw new AppError("Order not found", 404);
      }

      const refundableItems = order.items.filter(
        (item) =>
          item.status !== "cancelled" &&
          item.status !== "shipped" &&
          item.status !== "delivered",
      );

      if (!refundableItems.length) {
        throw new AppError("This order cannot be cancelled", 409);
      }

      let restoredValue = 0;

      for (const item of refundableItems) {
        const product = await Product.findById(item.product).session(session);

        if (!product) {
          throw new AppError(
            `Product ${item.productName} is unavailable for stock restoration`,
            409,
          );
        }

        const variant = product.variants.id(item.variantId);

        if (!variant) {
          throw new AppError(
            `Variant for ${item.productName} was not found`,
            409,
          );
        }

        const previousStock = variant.stock;
        const newStock = previousStock + item.quantity;

        if (!Number.isSafeInteger(newStock)) {
          throw new AppError("Invalid stock restoration quantity", 409);
        }

        const stockUpdate = await Product.updateOne(
          {
            _id: item.product,
            "variants._id": item.variantId,
          },
          {
            $inc: {
              "variants.$.stock": item.quantity,
            },
          },
          { session },
        );

        if (stockUpdate.modifiedCount !== 1) {
          throw new AppError("Unable to restore product stock", 409);
        }

        await StockMovement.create(
          [
            {
              sku: item.sku,
              product: item.product,
              variantId: item.variantId,
              seller: item.seller,
              performedBy: userId,
              type: "increase",
              previousStock,
              quantity: item.quantity,
              newStock,
              reason: `Order cancelled: ${order.orderNumber}`,
            },
          ],
          { session },
        );

        restoredValue += item.total;
        item.status = "cancelled";
        item.cancellationReason = reason;
        item.cancelledAt = new Date();
      }

      syncOrderStatus(order);

      if (
        order.coupon.coupon &&
        order.items.every((item) => item.status === "cancelled")
      ) {
        const redemption = await CouponRedemption.findOne({
          order: order._id,
          status: { $in: ["reserved", "redeemed"] },
        }).session(session);

        if (redemption) {
          redemption.status = "released";
          await redemption.save({ session });

          await Coupon.updateOne(
            { _id: redemption.coupon, usageCount: { $gt: 0 } },
            { $inc: { usageCount: -1 } },
            { session },
          );
        }
      }

      order.cancelledAt = order.status === "cancelled" ? new Date() : null;

      order.cancellationReason = reason;

      await order.save({ session });

      result = {
        order,
        restoredValue: roundMoney(restoredValue),
      };
    });

    return result;
  } finally {
    await session.endSession();
  }
};

export const getSellerOrders = async (
  sellerId,
  { page = 1, limit = 20, status } = {},
) => {
  const seller = await Seller.findOne({
    user: sellerId,
    status: "approved",
  }).select("_id");

  if (!seller) {
    throw new AppError("Approved seller profile required", 403);
  }

  const filter = { "items.seller": sellerId };

  if (status) filter.items = { $elemMatch: { seller: sellerId, status } };

  const skip = (page - 1) * limit;

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Order.countDocuments(filter),
  ]);

  const filteredOrders = orders.map((order) => ({
    ...order,
    items: order.items.filter(
      (item) => item.seller.toString() === sellerId.toString(),
    ),
  }));

  return {
    orders: filteredOrders,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page < Math.ceil(total / limit),
      hasPreviousPage: page > 1 && total > 0,
    },
  };
};

export const updateSellerOrderItemStatus = async (
  orderId,
  itemId,
  sellerId,
  nextStatus,
) => {
  const seller = await Seller.findOne({
    user: sellerId,
    status: "approved",
  }).select("_id");

  if (!seller) {
    throw new AppError("Approved seller profile required", 403);
  }

  const order = await Order.findOne({
    _id: orderId,
    items: {
      $elemMatch: {
        _id: itemId,
        seller: sellerId,
      },
    },
  });

  if (!order) {
    throw new AppError("Order item not found", 404);
  }

  const item = order.items.id(itemId);

  const allowedTransitions = {
    confirmed: ["processing"],
    processing: ["shipped"],
    shipped: ["delivered"],
  };

  if (!allowedTransitions[item.status]?.includes(nextStatus)) {
    throw new AppError(
      `Cannot change order item status from ${item.status} to ${nextStatus}`,
      409,
    );
  }

  item.status = nextStatus;

  if (nextStatus === "shipped") item.shippedAt = new Date();
  if (nextStatus === "delivered") item.deliveredAt = new Date();

  syncOrderStatus(order);

  await order.save();

  return order;
};

export const getAdminOrders = async ({
  page = 1,
  limit = 20,
  status,
  paymentStatus,
  search,
} = {}) => {
  const filter = {};

  if (status) filter.status = status;
  if (paymentStatus) filter["payment.status"] = paymentStatus;

  if (search) {
    filter.$or = [{ orderNumber: { $regex: search, $options: "i" } }];
  }

  const skip = (page - 1) * limit;

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate("user", "name email")
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Order.countDocuments(filter),
  ]);

  return {
    orders,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page < Math.ceil(total / limit),
      hasPreviousPage: page > 1 && total > 0,
    },
  };
};
