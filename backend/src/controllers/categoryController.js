import {
  createCategory as createCategoryService,
  getAllCategories,
  getCategoryById,
  updateCategory as updateCategoryService,
  deleteCategory as deleteCategoryService,
} from "../services/categoryService.js";

async function createCategory(req, res, next) {
  try {
    const category = await createCategoryService(req.user.businessId, req.body);

    return res.status(201).json({
      success: true,
      message: "Category created successfully",
      data: category,
    });
  } catch (error) {
    return next(error);
  }
}

async function getCategories(req, res, next) {
  try {
    const categories = await getAllCategories(req.user.businessId);

    return res.status(200).json({
      success: true,
      count: categories.length,
      data: categories,
    });
  } catch (error) {
    return next(error);
  }
}

async function getCategory(req, res, next) {
  try {
    const category = await getCategoryById(
      req.params.categoryId,
      req.user.businessId,
    );

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: category,
    });
  } catch (error) {
    return next(error);
  }
}

async function updateCategory(req, res, next) {
  try {
    const category = await updateCategoryService(
      req.params.categoryId,
      req.user.businessId,
      req.body,
    );

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Category updated successfully",
      data: category,
    });
  } catch (error) {
    return next(error);
  }
}

async function deleteCategory(req, res, next) {
  try {
    const category = await deleteCategoryService(
      req.params.categoryId,
      req.user.businessId,
    );

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Category deleted successfully",
    });
  } catch (error) {
    return next(error);
  }
}

export {
  createCategory,
  getCategories,
  getCategory,
  updateCategory,
  deleteCategory,
};
