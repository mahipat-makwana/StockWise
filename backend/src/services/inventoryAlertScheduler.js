import Business from "../models/Business.js";
import generateInventoryAlerts from "./alertService.js";

const REFRESH_INTERVAL_MS = 24 * 60 * 60 * 1000;
let refreshInProgress = false;

async function refreshBusinessInventoryAlerts(businessId) {
  try {
    return await generateInventoryAlerts(businessId);
  } catch (error) {
    // Alert refresh is a secondary effect; it must not turn a successful stock
    // operation into a failed API response.
    console.error(`Failed to refresh inventory alerts for business ${businessId}:`, error);
    return null;
  }
}

async function refreshAllInventoryAlerts() {
  if (refreshInProgress) return;
  refreshInProgress = true;

  try {
    const businesses = await Business.find({}, { _id: 1 }).lean();
    for (const business of businesses) {
      try {
        await refreshBusinessInventoryAlerts(business._id);
      } catch (error) {
        console.error(`Failed to refresh inventory alerts for business ${business._id}:`, error);
      }
    }
  } finally {
    refreshInProgress = false;
  }
}

function startInventoryAlertScheduler() {
  // Refresh once on startup, then daily so expiry-date transitions are picked up.
  void refreshAllInventoryAlerts().catch((error) => {
    console.error("Initial inventory alert refresh failed:", error);
  });

  const timer = setInterval(() => {
    void refreshAllInventoryAlerts().catch((error) => {
      console.error("Scheduled inventory alert refresh failed:", error);
    });
  }, REFRESH_INTERVAL_MS);
  timer.unref?.();
  return timer;
}

export {
  refreshBusinessInventoryAlerts,
  refreshAllInventoryAlerts,
  startInventoryAlertScheduler,
};
