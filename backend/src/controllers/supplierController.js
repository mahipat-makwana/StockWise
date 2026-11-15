import {
  createSupplier as createSupplierService,
  getAllSuppliers,
  getSupplierById,
  updateSupplier as updateSupplierService,
  deleteSupplier as deleteSupplierService,
} from "../services/supplierService.js";

async function createSupplier(req, res, next) {
  try {
    const supplier = await createSupplierService(req.user.businessId, req.body);

    return res.status(201).json({
      success: true,
      message: "Supplier created successfully",
      data: supplier,
    });
  } catch (error) {
    return next(error);
  }
}

async function getSuppliers(req, res, next) {
  try {
    const suppliers = await getAllSuppliers(req.user.businessId);

    return res.status(200).json({
      success: true,
      count: suppliers.length,
      data: suppliers,
    });
  } catch (error) {
    return next(error);
  }
}

async function getSupplier(req, res, next) {
  try {
    const supplier = await getSupplierById(
      req.params.supplierId,
      req.user.businessId,
    );

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: "Supplier not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: supplier,
    });
  } catch (error) {
    return next(error);
  }
}

async function updateSupplier(req, res, next) {
  try {
    const supplier = await updateSupplierService(
      req.params.supplierId,
      req.user.businessId,
      req.body,
    );

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: "Supplier not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Supplier updated successfully",
      data: supplier,
    });
  } catch (error) {
    return next(error);
  }
}

async function deleteSupplier(req, res, next) {
  try {
    const supplier = await deleteSupplierService(
      req.params.supplierId,
      req.user.businessId,
    );

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: "Supplier not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Supplier deleted successfully",
    });
  } catch (error) {
    return next(error);
  }
}

export {
  createSupplier,
  getSuppliers,
  getSupplier,
  updateSupplier,
  deleteSupplier,
};
