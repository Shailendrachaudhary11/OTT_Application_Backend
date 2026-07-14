const jwt = require("jsonwebtoken");
const UserApp = require("../models/UserApp");
const Plan = require("../models/plan");


const authMiddlewareApp = () => {
    return async (req, res, next) => {
        try {
            const authHeader = req.headers.authorization;
            const token = authHeader && authHeader.split(" ")[1];

            if (!token) {
                return res.status(401).json({
                    success: false,
                    message: "No token provided",
                });
            }

            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            // ✅ If Guest
            if (decoded.role === "guest") {
                req.role = "guest";
                return next();
            }

            const user = await UserApp.findById(decoded.userId)
                .populate("plan");


            if (!user) {
                return res.status(401).json({
                    success: false,
                    message: "User not found",
                });
            }


            /*  PLAN EXPIRY CHECK */
            if (
                user.plan &&
                user.plan_end_date &&
                user.plan_end_date < new Date()
            ) {
                const freePlan = await Plan.findOne({ price: 0, is_active: true });

                if (freePlan) {
                    user.plan = freePlan._id;
                    user.plan_start_date = null;
                    user.plan_end_date = null;
                    await user.save();

                    // re-populate updated plan
                    await user.populate("plan");
                }
            }

            req.user = user;
            req.role = "user";
            req.profile_id = decoded.profile_id || null;
            req.profile_type = decoded.profile_type || null
            next();

        } catch (err) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired token",
            });
        }
    };
};

module.exports = authMiddlewareApp;


// const jwt = require("jsonwebtoken");
// const UserApp = require("../models/UserApp");
// const Plan = require("../models/plan");
// const Profile = require("../models/Profile");

// const authMiddlewareApp = () => {
//     return async (req, res, next) => {
//         try {
//             /* ================= TOKEN CHECK ================= */
//             const authHeader = req.headers.authorization;
//             const token = authHeader && authHeader.split(" ")[1];

//             if (!token) {
//                 return res.status(401).json({
//                     success: false,
//                     message: "No token provided",
//                 });
//             }

//             const decoded = jwt.verify(token, process.env.JWT_SECRET);

//             /* ================= USER CHECK ================= */
//             const user = await UserApp.findById(decoded.userId)
//                 .populate("plan");

//             if (!user) {
//                 return res.status(401).json({
//                     success: false,
//                     message: "User not found",
//                 });
//             }

//             /* ================= PLAN EXPIRY CHECK ================= */
//             if (
//                 user.plan &&
//                 user.plan_end_date &&
//                 user.plan_end_date < new Date()
//             ) {
//                 const freePlan = await Plan.findOne({
//                     price: 0,
//                     is_active: true
//                 });

//                 if (freePlan) {
//                     user.plan = freePlan._id;
//                     user.plan_start_date = null;
//                     user.plan_end_date = null;
//                     await user.save();
//                     await user.populate("plan");
//                 }
//             }

//             /* ================= ATTACH USER ================= */
//             req.user = user;
//             req.profile_id = decoded.profile_id || null;
//             req.profile_type = decoded.profile_type || null;

//             /* ================= PROFILE CHECK (IMPORTANT) ================= */
//             if (req.profile_id) {
//                 const profile = await Profile.findOne({
//                     _id: req.profile_id,
//                     user_id: user._id,
//                     is_visible: true
//                 });

//                 if (!profile) {
//                     return res.status(401).json({
//                         success: false,
//                         message: "Selected profile deleted or inactive. Please select another profile."
//                     });
//                 }

//                 // attach profile to request
//                 req.profile = profile;
//             }

//             next();

//         } catch (err) {
//             return res.status(401).json({
//                 success: false,
//                 message: "Invalid or expired token",
//             });
//         }
//     };
// };

// module.exports = authMiddlewareApp;
