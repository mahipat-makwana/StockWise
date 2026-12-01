import { getAllBatches, getBatchById } from "../services/batchService.js";

async function getAll(req, res, next) {
  try {
    const batches = await getAllBatches(req.user.businessId, {
      productId: req.query.productId,
      supplierId: req.query.supplierId,
      warehouseId: req.user.warehouseId || req.query.warehouseId || req.user.activeWarehouseId,
    });

    return res.status(200).json({
      success: true,
      count: batches.length,
      data: batches,
    });
  } catch (error) {
    return next(error);
  }
}

async function getOne(req, res, next) {
  try {
    const batch = await getBatchById(req.params.batchId, req.user.businessId, req.user.warehouseId || req.user.activeWarehouseId);

    if (!batch) {
      return res.status(404).json({
        success: false,
        message: "Batch not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: batch,
    });
  } catch (error) {
    return next(error);
  }
}

export { getAll, getOne };
