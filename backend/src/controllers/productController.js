import createProduct, {
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
} from "../services/productService.js";
import { refreshBusinessInventoryAlerts } from "../services/inventoryAlertScheduler.js";
import { lookupBarcode } from "../services/barcodeLookupService.js";

async function lookupByBarcode(req, res, next) {
  try {
    const result = await lookupBarcode(req.params.barcode, req.user.businessId);

    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return next(error);
  }
}

async function create(req, res, next) {
  try {
    const product = await createProduct(req.body, req.user.businessId);
    await refreshBusinessInventoryAlerts(req.user.businessId);

    return res.status(201).json({
      success: true,
      message: "Product created successfully",
      data: product,
    });
  } catch (error) {
    return next(error);
  }
}

async function getAll(req, res, next) {
  try {
    const products = await getAllProducts(req.user.businessId);

    return res.status(200).json({
      success: true,
      count: products.length,
      data: products,
    });
  } catch (error) {
    return next(error);
  }
}

async function getOne(req, res, next) {
  try {
    const product = await getProductById(
      req.params.productId,
      req.user.businessId,
    );

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: product,
    });
  } catch (error) {
    return next(error);
  }
}

async function update(req, res, next) {
  try {
    const product = await updateProduct(
      req.params.productId,
      req.user.businessId,
      req.body,
    );
    await refreshBusinessInventoryAlerts(req.user.businessId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product updated successfully",
      data: product,
    });
  } catch (error) {
    return next(error);
  }
}

async function remove(req, res, next) {
  try {
    const product = await deleteProduct(
      req.params.productId,
      req.user.businessId,
    );
    await refreshBusinessInventoryAlerts(req.user.businessId);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product deleted successfully",
    });
  } catch (error) {
    return next(error);
  }
}

export { create, getAll, getOne, update, remove, lookupByBarcode };
