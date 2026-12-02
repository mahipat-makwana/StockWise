import express from "express";
import cors from "cors";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import notFound from "./middleware/notFound.js";
import errorHandler from "./middleware/errorHandler.js";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import batchRoutes from "./routes/batchRoutes.js";
import stockRoutes from "./routes/stockRoutes.js";
import alertRoutes from "./routes/alertRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";
import warehouseRoutes from "./routes/warehouseRoutes.js";
import procurementRoutes from "./routes/procurementRoutes.js";
import { getClientOrigins } from "./config/serverConfig.js";

const app = express();
const frontendBuildPath = resolve(dirname(fileURLToPath(import.meta.url)), "../../frontend/dist");
app.disable("x-powered-by");
app.use(express.json());
const allowedClientOrigins = getClientOrigins();
app.use(
  cors({
    origin(origin, callback) {
      callback(null, !origin || allowedClientOrigins.includes(origin));
    },
    credentials: true,
  }),
);
app.use(cookieParser());

app.get("/api/v1/health", (req, res) => {
  const data = {
    success: true,
    message: "StockWise server is running...",
  };
  res.json(data);
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/categories", categoryRoutes);
app.use("/api/v1/products", productRoutes);
app.use("/api/v1/batches", batchRoutes);
app.use("/api/v1/stock", stockRoutes);
app.use("/api/v1/alerts", alertRoutes);
app.use("/api/v1/dashboard", dashboardRoutes);
app.use("/api/v1/reports", reportRoutes);
app.use("/api/v1/warehouses", warehouseRoutes);
app.use("/api/v1", procurementRoutes);

// In the single-service production deployment, Express serves the built Vite
// frontend. API requests still reach the JSON 404 handler below.
if (process.env.NODE_ENV === "production") {
  app.use(express.static(frontendBuildPath));
  app.use((req, res, next) => {
    if (req.method === "GET" && !/^\/api(?:\/|$)/.test(req.path) && req.accepts("html")) {
      return res.sendFile(resolve(frontendBuildPath, "index.html"));
    }
    return next();
  });
}

app.use(notFound);
app.use(errorHandler);

export default app;
