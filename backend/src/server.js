import "dotenv/config";
import app from "./app.js";
import mongodbConnection from "./config/db.js";
import { startInventoryAlertScheduler } from "./services/inventoryAlertScheduler.js";
import { validateServerEnvironment } from "./config/serverConfig.js";

const port = process.env.PORT || 5000;

async function startServer() {
  try {
    validateServerEnvironment();
    await mongodbConnection();
    startInventoryAlertScheduler();

    app.listen(port, () => {
      console.log(`StockWise backend running on ${port}`);
    });
  } catch (error) {
    console.error("StockWise startup failed:", error);
    process.exit(1);
  }
}
export default startServer;
startServer();
