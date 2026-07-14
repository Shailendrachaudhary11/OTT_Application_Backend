// const cron = require("node-cron");
// const UserApp = require("../models/UserApp");
// const Payment = require("../models/Payment");
// const Plan = require("../models/plan");
// const { sendNotification } = require("../services/sendNotification.service");

// cron.schedule("* * * * *", async () => {
//     try {

//         console.log("🔔 Plan expiry cron running...");

//         const today = new Date();

//         const next7Days = new Date();
//         next7Days.setDate(today.getDate() + 7);

//         // USERS WITH ACTIVE PLAN
//         const users = await UserApp.find({
//             status: "Active",
//             plan_end_date: { $ne: null }
//         }).populate("plan");

//         for (const user of users) {

//             const endDate = new Date(user.plan_end_date);

//             const diffTime = endDate - today;

//             const daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

//             // =========================
//             // 1️⃣ EXPIRY NOTIFICATION
//             // =========================

//             if (endDate >= today && endDate <= next7Days) {

//                 await sendNotification({
//                     userId: user._id,
//                     title: "Plan Expiring Soon",
//                     message: `Your plan will expire in ${daysLeft} day(s). Renew now to continue streaming.`,
//                     type: "SYSTEM"
//                 });

//                 console.log(`📩 Expiry notification sent to user ${user._id}`);
//             }

//             // =========================
//             // 2️⃣ AUTO RENEWAL
//             // =========================
//             // console.log(user.auto_renewal);
//             if (user.auto_renewal && endDate < today) {

//                 const plan = user.plan;

//                 if (!plan) continue;

//                 const startDate = new Date();

//                 const newEndDate = new Date();
//                 newEndDate.setDate(startDate.getDate() + plan.duration_days);

//                 // CREATE PAYMENT RECORD
//                 await Payment.create({

//                     user_id: user._id,
//                     plan_id: plan._id,
//                     amount: plan.price,
//                     provider: "STRIPE",
//                     status: "SUCCESS",
//                     type: "AUTO_RENEWAL",
//                     // transaction_id: "AUTO_RENEW_" + Date.now()

//                 });

//                 // UPDATE USER PLAN
//                 user.plan_start_date = startDate;
//                 user.plan_end_date = newEndDate;
//                 await user.save();

//                 // NOTIFICATION
//                 await sendNotification({
//                     userId: user._id,
//                     title: "Plan Auto Renewed",
//                     message: `Your ${plan.code} plan has been automatically renewed.`,
//                     type: "SYSTEM"
//                 });

//                 console.log(`🔄 Auto renewal done for user ${user._id}`);
//             }

//         }

//     } catch (error) {

//         console.error("❌ Plan expiry cron error:", error.message);

//     }
// });

const cron = require("node-cron");
const UserApp = require("../models/UserApp");
const Payment = require("../models/Payment");
const { sendNotification } = require("../services/sendNotification.service");

// Run once daily at 2 AM
cron.schedule("0 10 * * *", async () => {
    try {

        console.log("Cron running daily at 10 AM");

        const today = new Date();

        const next7Days = new Date();
        next7Days.setDate(today.getDate() + 7);

        // USERS WITH PLAN
        const users = await UserApp.find({
            status: "Active",
            plan_end_date: { $ne: null }
        }).populate("plan");

        for (const user of users) {

            if (!user.plan || !user.plan_end_date) continue;

            const endDate = new Date(user.plan_end_date);

            const diffTime = endDate - today;

            const daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

            // =========================
            //  EXPIRY NOTIFICATION
            // =========================

            if ([7, 5, 3, 1].includes(daysLeft)) {

                await sendNotification({
                    userId: user._id,
                    title: "Plan Expiring Soon",
                    message: `Your plan will expire in ${daysLeft} day(s). Renew now to continue streaming.`,
                    type: "SYSTEM"
                });

                console.log(`📩 Expiry notification sent to ${user._id}`);
            }

            // =========================
            //  AUTO RENEWAL
            // =========================

            if (user.auto_renewal && endDate < today) {

                const plan = user.plan;

                if (!plan || !plan.duration_days) {
                    console.log("⚠️ Invalid plan for user", user._id);
                    continue;
                }

                // Prevent duplicate renewal
                const alreadyRenewed = await Payment.findOne({
                    user_id: user._id,
                    type: "AUTO_RENEWAL",
                    createdAt: {
                        $gte: new Date(today.setHours(0, 0, 0, 0))
                    }
                });

                if (alreadyRenewed) {
                    console.log("⚠️ Renewal already done for", user._id);
                    continue;
                }

                const startDate = new Date();

                const newEndDate = new Date();
                newEndDate.setDate(startDate.getDate() + plan.duration_days);

                // CREATE PAYMENT
                await Payment.create({
                    user_id: user._id,
                    plan_id: plan._id,
                    amount: plan.price,
                    provider: "STRIPE",
                    status: "SUCCESS",
                    type: "AUTO_RENEWAL",
                    transaction_id: `AUTO_${user._id}_${Date.now()}`
                });

                // UPDATE USER PLAN
                user.plan_start_date = startDate;
                user.plan_end_date = newEndDate;

                await user.save();

                // NOTIFICATION
                await sendNotification({
                    userId: user._id,
                    title: "Plan Auto Renewed",
                    message: `Your ${plan.code} plan has been automatically renewed.`,
                    type: "SYSTEM"
                });

                console.log(`🔄 Auto renewal done for ${user._id}`);
            }
        }

    } catch (error) {

        console.error("❌ Plan expiry cron error:", error.message);

    }
});