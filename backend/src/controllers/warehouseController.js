import Warehouse from "../models/Warehouse.js";
import User from "../models/User.js";

export async function listWarehouses(req, res, next) {
  try {
    const filter = { businessId: req.user.businessId };
    if (req.user.warehouseId && ["staff", "manager"].includes(req.user.role)) { filter._id = req.user.warehouseId; filter.isActive = true; }
    else if (req.query.includeInactive !== "true") filter.isActive = true;
    const rows = await Warehouse.find(filter).sort({ name: 1 }).lean();
    res.json({ success: true, count: rows.length, data: rows });
  } catch (error) { next(error); }
}

export async function createWarehouse(req, res, next) {
  try {
    const { code, name, address = "" } = req.body || {};
    if (typeof code !== "string" || !code.trim() || typeof name !== "string" || !name.trim()) {
      return res.status(400).json({ success: false, message: "Warehouse code and name are required" });
    }
    const warehouse = await Warehouse.create({ businessId: req.user.businessId, code: code.trim(), name: name.trim(), address });
    res.status(201).json({ success: true, data: warehouse });
  } catch (error) { next(error); }
}

export async function updateWarehouse(req, res, next) {
  try {
    const update = {};
    for (const key of ["name", "address", "isActive"]) if (Object.hasOwn(req.body || {}, key)) update[key] = req.body[key];
    if (typeof update.name === "string") update.name = update.name.trim();
    if (update.name === "") return res.status(400).json({ success: false, message: "Warehouse name is required" });
    if (update.isActive === false) {
      const assignedUser = await User.exists({ businessId: req.user.businessId, warehouseId: req.params.id, role: { $in: ["staff", "manager"] }, isActive: true });
      if (assignedUser) return res.status(409).json({ success: false, message: "Reassign or deactivate active staff and managers before deactivating this warehouse" });
    }
    const warehouse = await Warehouse.findOneAndUpdate({ _id: req.params.id, businessId: req.user.businessId }, { $set: update }, { new: true, runValidators: true });
    if (!warehouse) return res.status(404).json({ success: false, message: "Warehouse not found" });
    res.json({ success: true, data: warehouse });
  } catch (error) { next(error); }
}
