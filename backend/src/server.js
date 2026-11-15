import "dotenv/config";
import app from "./app.js";
import mongodbConnection from "./config/db.js";

const port = process.env.PORT || 5000;

async function startServer() {
  try {
    await mongodbConnection();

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
