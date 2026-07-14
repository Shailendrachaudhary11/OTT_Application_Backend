const express = require("express");
const router = express.Router();
const adminController = require("../controllers/adminController");
const upload = require("../middleware/upload");
const authMiddleware = require("../middleware/authMiddleware");
const verifyOtpToken = require("../middleware/verifyOtpToken");
const verifyResetToken = require("../middleware/verifyResetToken")
const { registerValidation } = require("../validators/userValidator");
const { updateProfileValidation } = require("../validators/updateProfileValidation ")
const validate = require("../middleware/validate");
const multerErrorHandler = require("../middleware/multerErrorHandler");

// User Auth

router.post("/register", upload.single("profileImage"), multerErrorHandler, registerValidation, validate, adminController.register);
router.post("/login", adminController.login);
router.post("/getProfile", authMiddleware("Admin"), adminController.getProfile);
router.post("/updateProfile", authMiddleware("Admin"), upload.single("profileImage"), multerErrorHandler, updateProfileValidation, validate, adminController.updateProfile);
router.post("/changePassword", authMiddleware("Admin"), adminController.changePassword);
router.post("/forgotPassword", adminController.sendOtp);
router.post("/verifyOtp", verifyOtpToken, adminController.verifyOtp);
router.post("/resetPassword", verifyResetToken, adminController.resetPassword);

router.post("/users", authMiddleware("Admin"), adminController.getAllUsers);
router.post("/users/status", authMiddleware("Admin"), adminController.statusUser);
router.post("/users/profiles", authMiddleware("Admin"), adminController.getAllProfileUser);
// router.post("/users/detail", authMiddleware("Admin"), adminController.getUserById);
// router.post("/users/plan", authMiddleware("Admin"), adminController.viewUserPlanByUserId);

router.post("/category/create", authMiddleware("Admin"), adminController.createCategory);
router.post("/category/main", authMiddleware("Admin"), adminController.getAllCategory);
router.post("/category/main/sub", authMiddleware("Admin"), adminController.getAllSubCategory);

router.post("/category/main/active", authMiddleware("Admin"), adminController.getAllCategoryMain);
router.post("/category/main/sub/active", authMiddleware("Admin"), adminController.getAllSubCategoryMain);

router.post("/category/update", authMiddleware("Admin"), adminController.updateCategory);
router.post("/category/delete", authMiddleware("Admin"), adminController.deleteCategory);

router.post("/language/add", authMiddleware("Admin"), adminController.createLanguage);
router.post("/language", authMiddleware("Admin"), adminController.getAllLanguages);
router.post("/language/update", authMiddleware("Admin"), adminController.updateLanguage);
router.post("/language/status", authMiddleware("Admin"), adminController.changeLanguageStatus);
router.post("/language/delete", authMiddleware("Admin"), adminController.deleteLanguage);

router.post("/movies/create", authMiddleware("Admin"), upload.single("poster"), multerErrorHandler, adminController.createMovie);
router.post("/movie/update", authMiddleware("Admin"), upload.single("poster"), multerErrorHandler, adminController.updateMovie);
router.post("/movies/addContentVideo", authMiddleware("Admin"), upload.single("video"), multerErrorHandler, adminController.addContentVideo);
router.post("/movies/publishMovie", authMiddleware("Admin"), adminController.publishMovie);
router.delete("/movie/delete", authMiddleware("Admin"), adminController.deleteMovie);

router.post("/movies", authMiddleware("Admin"), adminController.getAllMovies);
router.post("/movies/movie", authMiddleware("Admin"), adminController.getMoviesById);
router.post("/movies/movie/fullVideos", authMiddleware("Admin"), adminController.getMediaSection);
router.post("/movies/movie/trailer", authMiddleware("Admin"), adminController.getTrailer);

router.post("/web-series/create", authMiddleware("Admin"), upload.single("posterSeries"), multerErrorHandler, adminController.createSeries);
router.post("/web-series/trailer/upload", authMiddleware("Admin"), upload.single("videoTrailer"), multerErrorHandler, adminController.uploadSeriesTrailer);
router.post("/web-series/seasons/create", authMiddleware("Admin"), adminController.createSeason);
router.post("/web-series/seasons/episode/create", authMiddleware("Admin"), adminController.createEpisode);
router.post("/web-series/seasons/episode/video/upload", authMiddleware("Admin"), upload.single("videoEpisode"), multerErrorHandler, adminController.uploadEpisodeVideo);
router.post("/web-series/seasons/episode/publish", authMiddleware("Admin"), adminController.publishEpisode);

router.post("/web-series/update", authMiddleware("Admin"), upload.single("posterSeries"), multerErrorHandler, adminController.updateSeries);
router.post("/web-series/seasons/update", authMiddleware("Admin"), adminController.updateSeason);
router.post("/web-series/seasons/episode/update", authMiddleware("Admin"), adminController.updateEpisode);

router.post("/web-series/list", authMiddleware("Admin"), adminController.allWebSeries);
router.post("/web-series/details", authMiddleware("Admin"), adminController.webSeriesDetails);
router.post("/web-series/seasons/list", authMiddleware("Admin"), adminController.getSeasonsBySeries);
router.post("/web-series/seasons/episodes/list", authMiddleware("Admin"), adminController.getEpisodesBySeason);
router.post("/web-series/seasons/episodes/videos/list", authMiddleware("Admin"), adminController.getVideoEpisode);

router.post("/updateContentStatus", authMiddleware("Admin"), adminController.updateContentStatus);

router.post("/web-series/delete", authMiddleware("Admin"), adminController.deleteSeries);
router.post("/web-series/seasons/delete", authMiddleware("Admin"), adminController.deleteSeason);
router.post("/web-series/seasons/episodes/delete", authMiddleware("Admin"), adminController.deleteEpisode);

router.post("/plan/create", authMiddleware("Admin"), adminController.createPlan);
router.post("/plan", authMiddleware("Admin"), adminController.getPlans);
router.post("/plan/update", authMiddleware("Admin"), adminController.updatePlan);
router.post("/plan/detail", authMiddleware("Admin"), adminController.getPlanById);
router.post("/plan/status", authMiddleware("Admin"), adminController.togglePlanStatus);
router.post("/plan/delete", authMiddleware("Admin"), adminController.deletePlan);

router.post("/ads/add", authMiddleware("Admin"), upload.single("videoAds"), multerErrorHandler, adminController.createAd);
router.post("/ads", authMiddleware("Admin"), adminController.getAllAds);
router.post("/ads/details", authMiddleware("Admin"), adminController.getAdsById);
router.post("/ads/edit", authMiddleware("Admin"), upload.single("videoAds"), multerErrorHandler, adminController.updateAdById);
router.post("/ads/delete", authMiddleware("Admin"), adminController.deleteAdById);
router.post("/ads/status", authMiddleware("Admin"), adminController.toggleAdStatus);

router.post("/analytics/users/growth", authMiddleware("Admin"), adminController.getUserGrowth);
router.post("/analytics/watch-time/content", authMiddleware("Admin"), adminController.getTopWatchedContent);
// router.post("/analytics/watch-time/total", authMiddleware("Admin"), adminController.getTotalWatchTime);
// router.post("/analytics/revenue/total", authMiddleware("Admin"), adminController.getRevenueReport);
router.post("/dashboard", authMiddleware("Admin"), adminController.dashBoardData);

// trasing system
router.post("/getTrashMovies", authMiddleware("Admin"), adminController.getTrashMovies);
router.post("/restoreMovie", authMiddleware("Admin"), adminController.restoreMovie);
router.post("/permanentDeleteMovie", authMiddleware("Admin"), adminController.permanentDeleteMovie);

module.exports = router;