const express = require("express");
const router = express.Router();
const userController = require("../controllers/userController");
const authMiddlewareApp = require("../middleware/authMiddlewareApp");
const upload = require("../middleware/upload");
const multerErrorHandler = require("../middleware/multerErrorHandler");
const authorizeRoles = require("../middleware/authorizeRoles");
const rateLimitLogin = require("../middleware/rateLimitLogin");
const rateLimitGuestLogin = require("../middleware/rateLimitGuestLogin");


/* ================= PUBLIC ================= */

router.post("/guestLogin", rateLimitGuestLogin, userController.guestLogin);
router.post("/login", rateLimitLogin, userController.login);
router.get("/payment-success", userController.paymentSuccess);
router.get("/payment-cancel", userController.paymentFailed);

/* ================= GUEST + USER ================= */

router.post("/autoRenewal", authMiddlewareApp(), authorizeRoles("user"), userController.autoRenewal); // BOTH

router.post("/home", authMiddlewareApp(), authorizeRoles("guest", "user"), userController.getTrending); // BOTH
router.post("/content/detail", authMiddlewareApp(), authorizeRoles("guest", "user"), userController.getContentById); // BOTH

/* ================= USER ONLY ================= */

router.post("/deleteAccount", authMiddlewareApp(), authorizeRoles("user"), userController.deleteAccount);
router.post("/plan", authMiddlewareApp(), authorizeRoles("user"), userController.getActivePlans);
router.post("/plan/detail", authMiddlewareApp(), authorizeRoles("user"), userController.getPlanById);
router.post("/plan/select", authMiddlewareApp(), authorizeRoles("user"), userController.selectPlan);

router.post("/profile/select", authMiddlewareApp(), authorizeRoles("user"), userController.selectProfile);
router.post("/home/continue-watching", authMiddlewareApp(), authorizeRoles("user"), userController.getContinueWatching);

router.post("/content/play", authMiddlewareApp(), authorizeRoles("user"), userController.playContent);
router.post("/content/continue-watching/remove", authMiddlewareApp(), authorizeRoles("user"), userController.removeContinueWatching);
router.post("/content/season/episode", authMiddlewareApp(), authorizeRoles("guest", "user"), userController.getEpisodesBySeasonId); // BOTH
router.post("/content/season/episode/play", authMiddlewareApp(), authorizeRoles("user"), userController.playEpisode);

router.post("/category/list", authMiddlewareApp(), authorizeRoles("guest", "user"), userController.getAllCategories); // BOTH
router.post("/category/sub/list", authMiddlewareApp(), authorizeRoles("guest", "user"), userController.getSubCategoriesByCategory); // BOTH
router.post("/category/sub/list/content", authMiddlewareApp(), authorizeRoles("guest", "user"), userController.getAllContentByCatId); // BOTH
router.post("/languages", authMiddlewareApp(), authorizeRoles("guest", "user"), userController.getAllLanguages); // BOTH

router.post("/update", authMiddlewareApp(), authorizeRoles("user"), upload.single("avatar"), multerErrorHandler, userController.editUser);
router.post("/profile/create", authMiddlewareApp(), authorizeRoles("user"), upload.single("avatar"), multerErrorHandler, userController.addNewProfileUser);
router.post("/profile/list", authMiddlewareApp(), authorizeRoles("user"), userController.getMyProfile);
router.post("/profile/update", authMiddlewareApp(), authorizeRoles("user"), upload.single("avatar"), multerErrorHandler, userController.editProfiles);
router.post("/profile/detail", authMiddlewareApp(), authorizeRoles("user"), userController.getProfile);
router.post("/profile/delete", authMiddlewareApp(), authorizeRoles("user"), userController.deleteProfile);

router.post("/watchlist/add", authMiddlewareApp(), authorizeRoles("user"), userController.addToWatchlist);
router.post("/watchlist/list", authMiddlewareApp(), authorizeRoles("user"), userController.getWatchList);

router.post("/review/add", authMiddlewareApp(), authorizeRoles("user"), userController.review);
router.post("/review", authMiddlewareApp(), authorizeRoles("user"), userController.getUserContentReviws);

router.post("/content/reviews", authMiddlewareApp(), authorizeRoles("user"), userController.getReviewsByContent);
router.post("/content/react", authMiddlewareApp(), authorizeRoles("user"), userController.reactContent);
router.post("/like/content", authMiddlewareApp(), authorizeRoles("user"), userController.getLikeContent);

router.post("/search/title", authMiddlewareApp(), authorizeRoles("user"), userController.searchByTitle);
router.post("/search/language", authMiddlewareApp(), authorizeRoles("user"), userController.searchByLanguage);

router.post("/payment/stripe/create", authMiddlewareApp(), authorizeRoles("user"), userController.createStripePaymentIntent);
router.post("/payment/history", authMiddlewareApp(), authorizeRoles("user"), userController.getPaymentHistory);

router.post("/watch/progress", authMiddlewareApp(), authorizeRoles("user"), userController.updateWatchProgres);

router.post("/search", authMiddlewareApp(), authorizeRoles("user"), userController.searchContent);

// notifcations

router.post("/getNotification", authMiddlewareApp(), authorizeRoles("user"), userController.getNotifications);
router.post("/deleteAllNotification", authMiddlewareApp(), authorizeRoles("user"), userController.deleteAllNotification);
router.post("/deleteNotificationById", authMiddlewareApp(), authorizeRoles("user"), userController.deleteNotificationById);

// download
router.post("/downloadMovie", authMiddlewareApp(), authorizeRoles("user"), userController.downloadMovie);
router.post("/downloadEpisode", authMiddlewareApp(), authorizeRoles("user"), userController.downloadEpisode);
router.get("/downloadSeason", authMiddlewareApp(), authorizeRoles("user"), userController.downloadSeason);

router.post("/getAllDownload", authMiddlewareApp(), authorizeRoles("user"), userController.getAllDownload);
router.post("/deleteDownload", authMiddlewareApp(), authorizeRoles("user"), userController.deleteDownload);

module.exports = router;