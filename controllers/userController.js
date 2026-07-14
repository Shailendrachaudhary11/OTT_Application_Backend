const Content = require("../models/Content")
const UserApp = require("../models/UserApp");
const jwt = require("jsonwebtoken");
const Profile = require("../models/Profile");
const Season = require("../models/Season");
const Episode = require("../models/Episode");
const Category = require("../models/Category");
const mongoose = require("mongoose");
const contentType = require("../models/ContentType");
const ContentVideo = require("../models/ContentVideo");
const EpisodeVideo = require("../models/EpisodeVideo");
const Review = require("../models/Reviews");
const ContentReaction = require("../models/ContentReaction");
const Plan = require("../models/plan");
const stripe = require("../config/stripe");
const Payment = require("../models/Payment");
const Watch = require("../models/Watch"); // Unified Watch model
const Watchlist = require("../models/Watchlist");
const Language = require("../models/Language");
const ContentType = require("../models/ContentType");
const { sendNotification } = require("../services/sendNotification.service");
const Notification = require("../models/Notification");
const Download = require("../models/Download");
const Ads = require("../models/Ads");
const { client } = require("../config/redisClient")

const formatDuration = (seconds) => {
    if (!seconds || seconds <= 0) return null;

    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);

    if (hrs > 0) {
        return `${hrs}h ${mins}m`;
    }

    if (mins > 0) {
        return `${mins}m`;
    }

    return `${secs}s`;
};

const timeAgo = (date) => {
    const seconds = Math.floor((Date.now() - new Date(date)) / 1000);

    if (seconds < 60) return "Just now";

    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes} minute${minutes > 1 ? "s" : ""} ago`;

    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} hour${hours > 1 ? "s" : ""} ago`;

    const days = Math.floor(hours / 24);
    if (days < 7) return `${days} day${days > 1 ? "s" : ""} ago`;

    const weeks = Math.floor(days / 7);
    if (weeks < 4) return `${weeks} week${weeks > 1 ? "s" : ""} ago`;

    const months = Math.floor(days / 30);
    if (months < 12) return `${months} month${months > 1 ? "s" : ""} ago`;

    const years = Math.floor(days / 365);
    return `${years} year${years > 1 ? "s" : ""} ago`;
};



const AGE_RATING_BY_PROFILE = {
    KIDS: ["0", "1", "2", "3", '4', '5', "6", "7", "8", "9", "10", "11", '12', "13", "14", "15", "16", "17"],
    MAIN: [
        "0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12", "13", "14", "15", "16", "17",
        "18", "19", "20", "21", "22", "23", "24", "25", "26", "27", "28", "29", "30",
        "31", "32", "33", "34", "35", "36", "37", "38", "39", "40",
        "41", "42", "43", "44", "45", "46", "47", "48", "49", "50",
        "51", "52", "53", "54", "55", "56", "57", "58", "59", "60",
        "61", "62", "63", "64", "65", "66", "67", "68", "69", "70",
        "71", "72", "73", "74", "75", "76", "77", "78", "79", "80",
        "81", "82", "83", "84", "85", "86", "87", "88", "89", "90",
        "91", "92", "93", "94", "95", "96", "97", "98", "99", "100"
    ]
};

// const AGE_RATING_BY_PROFILE = {
//     KIDS: { min: 0, max: 17 },
//     MAIN: { min: 18, max: 100 }
// };

exports.guestLogin = async (req, res) => {
    try {
        const token = jwt.sign(
            { role: "guest" },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        return res.status(200).json({
            success: true,
            message: "Guest login successful",
            token
        });
    }
    catch (error) {
        console.log("Error login as guest")
        return res.status(500).json({
            success: false,
            message: error.message
        })
    }
}

exports.login = async (req, res) => {
    try {
        const { phone } = req.body;

        if (!phone) {
            return res.status(400).json({
                success: false,
                message: "Phone number is required"
            });
        }

        if (!/^[0-9]{10}$/.test(phone)) {
            return res.status(400).json({
                success: false,
                message: "Number must be 10 digits"
            });
        }

        let user = await UserApp.findOne({ phone });
        let isNewUser = false;

        /* -------- NEW USER REGISTRATION -------- */
        if (!user) {
            //  Find FREE plan
            const freePlan = await Plan.findOne({
                price: 0,
                is_active: true
            });

            if (!freePlan) {
                return res.status(500).json({
                    success: false,
                    message: "Free plan not configured"
                });
            }

            user = await UserApp.create({
                phone,
                plan: freePlan._id,
                plan_start_date: new Date(),
                plan_end_date: null // free forever
            });

            isNewUser = true;
        }   
        
        if (user.status === "InActive") {
            return res.status(403).json({
                success: false,
                message: "Your account is inactive. Please contact support."
            });
        }

        /* -------- MAIN PROFILE -------- */
        let profile = await Profile.findOne({
            user_id: user._id,
            profile_type: "MAIN",
            is_visible: true
        });

        if (!profile) {
            profile = await Profile.create({
                user_id: user._id,
                name: "Main Profile",
                profile_type: "MAIN",
                age: null,
                is_primary: true
            });
        }

        /* -------- TOKEN -------- */
        const token = jwt.sign(
            {
                userId: user._id,
                profile_id: profile._id,
                role: "user"
            },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        return res.json({
            success: true,
            message: isNewUser
                ? "Registration successful"
                : "Login successful",
            is_new_user: isNewUser,
            auto_renewal: user.auto_renewal ? user.auto_renewal : false,
            token
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.deleteAccount = async (req, res) => {
    try {
        const user = req.user;
        const userId = user._id;

        if (!userId) {
            return res.status(400).json({
                success: false,
                message: "Invalid user"
            })
        }

        //  Delete CONTINUE WATCHING
        await Watch.deleteMany({ user_id: userId });

        // Delete WATCHLIST
        await Watchlist.deleteMany({ user_id: userId });

        //  Delete PROFILES
        await Profile.deleteMany({ user_id: userId });

        //  Delete USER SESSIONS / DEVICES
        await UserApp.findOneAndDelete({ _id: userId });

        return res.status(200).json({
            success: true,
            message: "Account permanently deleted"
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            error: error.message
        })
    }
};

exports.autoRenewal = async (req, res) => {
    try {
        const user = req.user;

        const User = await UserApp.findById(user._id);
        if (!user) {
            return res.status(400).json({
                success: false,
                message: "User not found"
            })
        }

        User.auto_renewal = !User.auto_renewal;
        await User.save();

        return res.status(200).json({
            success: true,
            message: `Auto-Renewal ${User.auto_renewal}`
        })

    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        })
    }
}

exports.selectProfile = async (req, res) => {
    try {
        const user = req.user;
        const { profileId } = req.body;

        if (!profileId) {
            return res.status(400).json({
                success: false,
                message: "Profile ID is required"
            });
        }

        const profile = await Profile.findOne({
            _id: profileId,
            user_id: req.user._id,
            is_visible: true
        });

        if (!profile) {
            return res.status(404).json({
                success: false,
                message: "Profile not found"
            });
        }

        const token = jwt.sign(
            {
                userId: req.user._id,
                userType: user.plan_type,
                profile_id: profileId,
                profile_type: profile.profile_type
            },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        // await Profile.updateMany(
        //     { user_id: req.user._id },
        //     { $set: { is_selected: false } }
        // );

        // // STEP 2: Selected profile = true
        // profile.is_selected = true;
        // await profile.save();

        return res.status(200).json({
            success: true,
            message: "Profile selected successfully",
            token
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

exports.selectPlan = async (req, res) => {
    try {
        const user = req.user; // authMiddleware se
        const { planId } = req.body;

        if (user.plan_end_date && user.plan_end_date > new Date()) {
            return res.status(409).json({
                success: false,
                message: "An active plan already exists"
            });
        }

        if (!planId) {
            return res.status(400).json({
                success: false,
                message: "Plan ID is required"
            });
        }

        //  Plan validate
        const plan = await Plan.findOne({
            _id: planId,
            is_active: true
        });

        if (!plan) {
            return res.status(404).json({
                success: false,
                message: "Plan not found or inactive"
            });
        }

        //  Dates calculate
        const startDate = new Date();
        let endDate = null;

        if (plan.duration_days > 0) {
            endDate = new Date();
            endDate.setDate(startDate.getDate() + plan.duration_days);
        }

        //  User update
        await UserApp.findByIdAndUpdate(user._id, {
            plan: plan._id,
            plan_start_date: startDate,
            plan_end_date: endDate
        });

        return res.status(200).json({
            success: true,
            message: "Plan selected successfully",
            data: {
                plan_code: plan.code,
                price: plan.price,
                ads: plan.ads,
                video_quality: plan.video_quality,
                valid_till: endDate
            }
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.getActivePlans = async (req, res) => {
    try {
        const user = req.user;

        const plans = await Plan.find({ is_active: true }).select("code price duration_days").sort({ price: 1 });

        const formatted = plans.map((plan) => ({
            _id: plan._id,
            code: plan.code,
            price: plan.price,
            duration_days: plan.duration_days,
            selected: user.plan
                ? plan._id.toString() === user.plan._id.toString()
                : false
        }));

        return res.json({
            success: true,
            count: plans.length,
            data: formatted
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.getPlanById = async (req, res) => {
    try {
        const { planId } = req.body;

        const plan = await Plan.findOne({ _id: planId });

        if (!plan) {
            return res.status(404).json({
                success: false,
                message: "Plan not found"
            });
        }

        return res.json({
            success: true,
            data: plan
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.getAllCategories = async (req, res) => {
    try {
        /* ---------- 5. FETCH MAIN CATEGORIES ---------- */
        const mainCategories = await Category.find(
            {
                // _id: { $in: mainCategoryIds },
                parent_id: null,
                status: "ACTIVE"
            },
            { name: 1 }
        ).sort({ name: 1 });


        return res.status(200).json({
            success: true,
            count: mainCategories.length,
            data: mainCategories
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.getSubCategoriesByCategory = async (req, res) => {
    try {
        const { categoryId } = req.body;

        if (!categoryId || !mongoose.Types.ObjectId.isValid(categoryId)) {
            return res.status(400).json({
                success: false,
                message: "Valid category ID is required"
            });
        }

        const cacheKey = `subCategories:${categoryId}`

        const cachedData = await client.get(cacheKey);
        if (cachedData) {
            return res.status(200).json({
                success: true,
                count: JSON.parse(cachedData).length,
                source: "cache",
                data: JSON.parse(cachedData)
            });
        }

        const subCategories = await Category.find({
            parent_id: categoryId,
            status: "ACTIVE"
        })
            .select("name _id")
            .sort({ name: 1 });

        await client.setEx(cacheKey, 3600, JSON.stringify(subCategories));

        return res.status(200).json({
            success: true,
            count: subCategories.length,
            source: "db",
            data: subCategories
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.getTrending = async (req, res) => {
    try {

        const requestStart = Date.now();

        const user = req.user;
        const profileType = req.profile_type || "MAIN";
        console.log(profileType)
        const profileId = req.profile_id;
        const isGuest = req.role === "guest";

        /* ---------- CACHE CHECK ---------- */

        const cacheKey = `home:${profileType}:${profileId}:${isGuest}`;

        const cachedData = await client.get(cacheKey);

        if (cachedData) {
            // console.log("Data from Cache");

            const requestEnd = Date.now();
            // console.log("Total API time:", requestEnd - requestStart, "ms");

            return res.status(200).json(JSON.parse(cachedData));
        }

        const baseMatch = {
            status: { $in: ["PUBLISHED", "UPCOMING"] },
            is_deleted: { $ne: true },
            age_rating: { $in: AGE_RATING_BY_PROFILE[profileType] }
        };

        const today = new Date();
        const lastMonthDate = new Date();
        lastMonthDate.setTime(today.getTime() - 30 * 24 * 60 * 60 * 1000);

        // console.log(lastMonthDate)

        let data = [];

        if (!isGuest) {

            const user = req.user;
            const profileId = req.profile_id;

            const list = await Watch.find({
                user_id: user._id,
                profile_id: profileId,
                is_completed: false,
                show_in_continue: true
            })
                .populate("content_id", "title poster_url")
                .populate("season_id", "season_number")
                .populate("episode_id", "episode_number title")
                .populate("language_id", "name code")
                .sort({ updatedAt: -1 })
                .limit(10);

            data = list.map(item => ({
                _id: item._id,
                content_id: item.content_id._id,
                title: item.content_id.title,
                poster: item.content_id.poster_url
                    ? `${process.env.BASE_URL}${item.content_id.poster_url}`
                    : null,
                progress_percent: item.total_duration
                    ? Math.floor((item.watched_duration / item.total_duration) * 100)
                    : 0,
                remainig_time_minute: formatDuration(item.total_duration - item.last_position),
                season_number: item.season_id?.season_number || null,
                episode_number: item.episode_id?.episode_number || null,
                resume: {
                    season_id: item.season_id?._id || null,
                    episode_id: item.episode_id?._id || null,
                    language: item.language_id,
                    watched_duration: item.watched_duration
                }
            }));

        }


        /* ---------- TRENDING (RANDOM) ---------- */

        const trending = await Content.aggregate([
            {
                $match: {
                    ...baseMatch,
                    status: "PUBLISHED",
                    release_date: {
                        $gte: lastMonthDate,
                        $lte: today
                    }
                }
            },
            { $sample: { size: 5 } },
            {
                $project: {
                    _id: 1,
                    title: 1,
                    poster_url: 1,
                    release_date: 1,
                    is_premium: 1
                }
            }
        ]);


        /* ---------- NEW RELEASES (RANDOM but released) ---------- */
        const newReleases = await Content.aggregate([
            {
                $match: {
                    ...baseMatch,
                    status: "PUBLISHED",
                    release_date: { $lte: today }
                },
            },
            { $sort: { release_date: -1 } },
            { $limit: 5 },
            {
                $project: {
                    _id: 1,
                    title: 1,
                    poster_url: 1,
                    release_date: 1,
                    is_premium: 1
                }
            }
        ]);

        const movieType = await contentType.findOne({ code: "MOVIE" });
        if (!movieType) {
            return res.status(500).json({
                success: false,
                message: "Movie content type not found"
            });
        }

        /* ---------- MOVIES (RANDOM) ---------- */
        const movies = await Content.aggregate([
            {
                $match: {
                    ...baseMatch,
                    type: movieType._id,
                    release_date: {
                        $lte: today
                    }
                }
            },
            { $sample: { size: 5 } },
            {
                $project: {
                    _id: 1,
                    title: 1,
                    poster_url: 1,
                    release_date: 1,
                    is_premium: 1
                }
            }
        ]);

        const seriesTypes = await contentType.find({ has_season: true }).select("_id");
        const seriesTypeIds = seriesTypes.map(t => t._id);

        /* ---------- WEB SERIES (RANDOM) ---------- */
        const webSeries = await Content.aggregate([
            {
                $match: {
                    ...baseMatch,
                    type: { $in: seriesTypeIds }
                    // release_date: {
                    //     $lte: today
                    // }
                }
            },
            { $sample: { size: 10 } },
            {
                $project: {
                    _id: 1,
                    title: 1,
                    poster_url: 1,
                    release_date: 1,
                    is_premium: 1
                }
            }
        ]);

        /*------------  UPCOMING  -----------*/
        const upcomings = await Content.aggregate([
            {
                $match: {
                    ...baseMatch,
                    release_date: {
                        $gt: today
                    }
                }
            },
            { $sample: { size: 10 } },
            {
                $project: {
                    _id: 1,
                    title: 1,
                    poster_url: 1,
                    release_date: 1,
                    is_premium: 1
                }
            }
        ]);

        /* ---------- FORMAT ---------- */
        const formatList = (list) =>
            list.map(item => ({
                id: item._id,
                title: item.title || null,
                release_date: item.release_date
                    ? item.release_date.toISOString().split("T")[0]
                    : null,
                poster: item.poster_url
                    ? `${process.env.BASE_URL}${item.poster_url}`
                    : null,
                is_premium: item.is_premium || false
            }));

        const section = [
            {
                name: "Trending",
                item: formatList(trending)
            },
            {
                name: "Coming Soon",
                item: formatList(upcomings)
            },
            //  Yaha condition lagao
            ...(!isGuest ? [{
                name: "Continue Watching",
                item: data
            }] : []),
            {
                name: "New Releases",
                item: formatList(newReleases)
            },
            {
                name: "Movies",
                item: formatList(movies)
            },
            {
                name: "WebSeries",
                item: formatList(webSeries)
            }
        ]

        const filteredSections = section.filter(
            sec => Array.isArray(sec.item) && sec.item.length > 0
        );

        const response = {
            success: true,
            message: "Home data fetched successfully",
            data: filteredSections
        };

        await client.set(cacheKey, JSON.stringify(response), {
            EX: 2
        });

        const requestEnd = Date.now();
        // console.log("Total API time:", requestEnd - requestStart, "ms");
        // console.log("Data from DB");

        return res.status(200).json(response);

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.addNewProfileUser = async (req, res) => {
    try {
        const user = req.user;

        if (!user.plan || user.plan.price === 0) {
            return res.status(403).json({
                success: false,
                message: "Free plan users cannot add profiles"
            });
        }

        const { name, profile_type, age } = req.body;

        let avatar = req.file
            ? `/uploads/avatar/${req.file.filename}`
            : null;

        const maxProfiles = user.plan.max_profiles || 1;

        const profileCount = await Profile.countDocuments({
            user_id: user._id,
            is_visible: true
        });

        if (profileCount >= maxProfiles) {
            return res.status(403).json({
                success: false,
                message: `Profile limit reached. Your plan allows only ${maxProfiles} profiles.`
            });
        }

        if (user.plan.price === 0 && profile_type === "KIDS") {
            return res.status(403).json({
                success: false,
                message: "Kids profile is not allowed in the free plan"
            });
        }

        // KIDS PROFILE VALIDATION
        if (profile_type === "KIDS") {
            if (!age || age < 1) {
                return res.status(400).json({
                    success: false,
                    message: "Valid age is required for kids profile"
                });
            }
        }

        const profile = await Profile.create({
            user_id: user._id,
            name,
            avatar,
            profile_type: profile_type || "MAIN",
            age: profile_type === "KIDS" ? age : null,
            is_selected: false
        });

        await sendNotification({
            userId: user._id,
            profileId: req.profile_id,
            title: "New Profile Added",
            message: `${name} profile has been created successfully.`,
            type: "SYSTEM"
        });

        return res.status(201).json({
            success: true,
            message: "Profile created successfully",
            profile
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.getMyProfile = async (req, res) => {
    try {
        const user = req.user;
        const userId = user._id;

        const selectedProfileId = req.profile_id?.toString();

        //  FETCH PROFILES
        const profiles = await Profile.find({
            user_id: userId,
            is_visible: true
        }).select("_id name avatar profile_type age is_visible is_selected is_primary");


        const planInfo = {
            planId: user.plan._id,
            plan_name: user.plan.code,
            is_active: user.plan.is_active,
            max_profiles: user.plan.max_profiles
        };

        //  FORMAT PROFILES
        const formattedProfiles = profiles.map(p => ({
            profile_id: p._id,
            name: p.name,
            avatar: p.avatar
                ? `${process.env.BASE_URL}${p.avatar}`
                : null,
            profile_type: p.profile_type,
            age_limit: p.age || null,
            is_visible: p.is_visible,
            is_selected: selectedProfileId
                ? p._id.toString() === selectedProfileId
                : false,
            is_primary: p.is_primary
        }));

        return res.status(200).json({
            success: true,
            user: {
                user_id: user._id,
                phone: user.phone,
                plan: planInfo
            },
            profiles: formattedProfiles
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.editUser = async (req, res) => {
    try {
        const user = req.user;
        const userId = user._id;

        const { name, number } = req.body;

        let profile = await Profile.findOne({
            user_id: userId,
            profile_type: "MAIN"
        });

        if (name) profile.name = name;
        if (number) user.phone = number;
        if (req.file) profile.avatar = `/uploads/avatar/${req.file.filename}`;

        await user.save();
        await profile.save();

        return res.status(200).json({
            success: true,
            message: "User details updated successfully"
        })

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        })
    }
};

exports.editProfiles = async (req, res) => {
    try {
        const user = req.user;
        const userId = user._id;

        const { profileId, name, profile_type, age } = req.body;

        if (!profileId) {
            return res.status(400).json({
                success: false,
                message: "Profile ID is required"
            });
        }

        const profile = await Profile.findOne({
            _id: profileId,
            user_id: userId,
            is_visible: true
        });

        if (!profile) {
            return res.status(404).json({
                success: false,
                message: "Profile not found"
            });
        }

        if (profile_type === "KIDS" && !age) {
            return res.status(400).json({
                success: false,
                message: "Age is required for kids profile"
            });
        }

        if (name) profile.name = name;

        if (profile_type) {
            profile.profile_type = profile_type;
            profile.age = profile_type === "KIDS" ? age : null;
        }

        if (req.file) profile.avatar = `/uploads/avatar/${req.file.filename}`;

        await profile.save();

        await sendNotification({
            userId: user._id,
            profileId: req.profile_id,
            title: "Profile Updated",
            message: `${name} profile has been updated successfully.`,
            type: "SYSTEM"
        });


        return res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            profile
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        })
    }
};

exports.getProfile = async (req, res) => {
    try {
        const { profileId } = req.body;

        if (!profileId) {
            return res.status(400).json({
                success: false,
                message: "Profile ID is required"
            });
        }
        const user = req.user;
        const userId = user._id;

        const profile = await Profile.findOne({
            _id: profileId,
            user_id: userId,
            is_visible: true
        })

        if (!profile) {
            return res.status(404).json({
                success: false,
                message: "Profile not found"
            })
        }

        const formatProfile = (profile) => ({
            name: profile.name,
            profile_type: profile.profile_type,
            avatar: profile.avatar
                ? `${process.env.BASE_URL}${profile.avatar}`
                : null,
            age: profile.age,
            createdAt: profile.createdAt.toISOString().split('T')[0]
        })

        return res.status(200).json({
            success: true,
            message: "Profile fetched successfully",
            data: formatProfile(profile)
        })

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        })
    }
};

exports.deleteProfile = async (req, res) => {
    try {
        const user = req.user;

        const { profileId } = req.body;

        if (!profileId) {
            return res.status(400).json({
                success: false,
                message: "Profile ID is required"
            });
        }

        const userId = req.user._id;

        const profile = await Profile.findOneAndDelete({
            _id: profileId,
            user_id: userId,
            is_visible: true
        });

        if (!profile) {
            return res.status(404).json({
                success: false,
                message: "Profile not found"
            });
        }

        await sendNotification({
            userId: user._id,
            profileId: req.profile_id,
            title: "Profile Deleted",
            message: `${profile.name} profile has been deleted successfully.`,
            type: "SYSTEM"
        });


        return res.status(200).json({
            success: true,
            message: "Profile deleted successfully"
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        })
    }
};

exports.addToWatchlist = async (req, res) => {
    try {
        const { profileId, contentId } = req.body;
        const userId = req.user._id;

        if (!contentId || !profileId) {
            return res.status(400).json({
                success: false,
                message: "Content ID and Profile ID are required"
            });
        }

        const profile = await Profile.findOne({
            _id: profileId,
            user_id: userId,
            is_visible: true
        });

        if (!profile) {
            return res.status(403).json({
                success: false,
                message: "Invalid profile"
            });
        }

        const content = await Content.findById(contentId);

        if (!content) {
            return res.status(404).json({
                success: false,
                message: "Content not found"
            })
        }

        //  Check already exists
        const alreadyExists = await Watchlist.findOne({
            user_id: userId,
            profile_id: profileId,
            content_id: contentId
        });

        //  REMOVE
        if (alreadyExists) {
            await Watchlist.deleteOne({ _id: alreadyExists._id });

            return res.status(200).json({
                success: true,
                message: "Removed from watchlist"
            });
        }

        //  Insert
        await Watchlist.create({
            user_id: userId,
            profile_id: profileId,
            content_id: contentId
        });

        return res.status(200).json({
            success: true,
            message: "Added to watchlist"
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.getWatchList = async (req, res) => {
    try {
        const { profileId } = req.body;
        const userId = req.user._id;

        if (!profileId) {
            return res.status(400).json({
                success: false,
                message: "Profile ID is required"
            });
        }

        const profile = await Profile.findOne({
            _id: profileId,
            user_id: userId,
            is_visible: true
        });

        if (!profile) {
            return res.status(403).json({
                success: false,
                message: "Profile not found or invalid"
            });
        }

        const watchlist = await Watchlist.find({
            user_id: userId,
            profile_id: profileId
        })
            .populate({
                path: "content_id",
                select: "title poster_url type"
            })
            .sort({ createdAt: -1 });

        const data = watchlist
            .filter(item => item.content_id) // 🔒 safety
            .map(item => ({
                watchlistId: item._id,
                contentId: item.content_id._id,
                title: item.content_id.title,
                poster: item.content_id.poster_url
                    ? `${process.env.BASE_URL.replace(/\/$/, "")}${item.content_id.poster_url}`
                    : null,
                type: item.content_id.type,
                addedAt: item.createdAt.toISOString().split("T")[0]
            }));

        return res.status(200).json({
            success: true,
            count: data.length,
            message: data.length ? "Watchlist fetched" : "Watchlist is empty",
            data
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.getContentById = async (req, res) => {
    try {
        const requestStart = Date.now();

        const { contentId } = req.body;

        if (!contentId) {
            return res.status(400).json({
                success: false,
                message: "Content ID is required"
            });
        }

        const user = req.user;
        const isGuest = !user || user.role === "guest";

        const userId = user?._id || "guest";
        const profileId = req.profile_id || "guestProfile";


        const cacheKey = `home:${userId}:${profileId}:${isGuest}`;
        const cachedData = await client.get(cacheKey);

        if (cachedData) {
            // console.log("Data from Cache");

            const requestEnd = Date.now();
            // console.log("Total API time:", requestEnd - requestStart, "ms");

            return res.status(200).json(JSON.parse(cachedData));
        }

        if (!contentId) {
            return res.status(400).json({
                success: false,
                message: "Content ID is required"
            });
        }

        const content = await Content.findOne({
            _id: contentId,
            status: { $in: ["PUBLISHED", "TRAILER_ONLY", "UPCOMING"] }
        })
            .populate("categories", "name")
            .populate("type", "code name has_season")
            .select("title description type release_date poster_url categories age_rating is_premium");

        if (!content) {
            return res.status(404).json({
                success: false,
                message: "Content not found"
            });
        }

        let isAddedToWatch = null;
        let isLiked = null;
        let isDownload = false;
        let alreadyDownloaded = null;
        let alreadyRating = null;


        if (!isGuest) {

            isAddedToWatch = await Watchlist.findOne({
                user_id: user._id,
                profile_id: profileId,
                content_id: content._id
            });

            isLiked = await ContentReaction.findOne({
                user_id: user._id,
                profile_id: profileId,
                content_id: content._id,
                reaction: "LIKE"
            });

            alreadyDownloaded = await Download.findOne({
                userId: user._id,
                profileId,
                contentId: contentId,
                seasonId: null,
                episode: null
            })

            alreadyRating = await Review.findOne({
                user_id: user._id,
                profile_id: profileId,
                content_id: contentId
            });

            const userPlan = await UserApp.findById(user._id);

            const activePlan = await Plan.findOne({
                _id: userPlan.plan,
                is_active: true
            })

            if (activePlan && activePlan.downloads_allowed && (!content.is_premium || user.plan)) {
                isDownload = true;
            }
        }

        const reviews = await Review.find({ content_id: contentId });

        let avgRating = 0;

        if (reviews.length > 0) {
            const total = reviews.reduce((sum, r) => sum + r.rating, 0);
            avgRating = total / reviews.length;
        }

        avgRating = Number(avgRating.toFixed(1)); // 4.3 format

        const today = new Date();
        const isUpcoming =
            content.release_date && new Date(content.release_date) > today;

        /* ---- TRAILERS ---- */
        const trailers = await ContentVideo.find({
            content_id: contentId,
            video_type: "TRAILER"
        }).populate("language_id", "name code");


        const limit = Number(user?.plan?.ads_frequency || 0);

        let ads = [];

        if (limit > 0) {
            ads = await Ads.find({ is_active: true })
                .select("_id code title ad_url duration_seconds is_skippable skip_after_seconds")
                .limit(limit);
        }


        const formattedAds = ads.map((a) => {
            return {
                _id: a._id,
                code: a.code,
                title: a.title,
                ad_url: `${process.env.BASE_URL}${a.ad_url}`,
                duration_seconds: a.duration_seconds,
                is_skippable: a.is_skippable,
                skip_after_seconds: a.skip_after_seconds
            };
        });
        // console.log(user._id)
        // const alreadyDownloaded = await Download.findOne({
        //     userId: user._id,
        //     profileId,
        //     contentId: contentId,
        //     seasonId: null,
        //     episode: null
        // })

        // console.log(user._id)

        /* ---- BASE RESPONSE ---- */
        const responseData = {
            id: content._id,
            title: content.title,
            description: content.description,
            avgRating,
            isAddedToWatch: !isGuest && isAddedToWatch ? true : false,
            isLiked: !isGuest && isLiked ? true : false,
            alreadyDownloaded: alreadyDownloaded ? true : false,
            alreadyRating: alreadyRating ? true : false,
            isDownload,
            poster: content.poster_url
                ? `${process.env.BASE_URL}${content.poster_url}`
                : null,
            age_rating: content.age_rating,
            is_premium: content.is_premium,
            release_date: content.release_date.toISOString().split("T")[0],
            is_upcoming: isUpcoming,
            categories: content.categories,
            trailerDuration: trailers.length
                ? formatDuration(trailers[0].duration)
                : null,
            trailers: trailers.map(t => ({
                language: {
                    name: t.language_id.name,
                    code: t.language_id.code
                },
                video_url: `${process.env.BASE_URL}${t.video_url}`
            })),
            formattedAds
        };

        /* ---- IF SERIES → ADD SEASONS ---- */
        if (content.type.has_season && !isUpcoming) {
            const seasons = await Season.find({
                content_id: contentId,
                status: "PUBLISHED"
            })
                .sort({ season_number: 1 })
                .select("_id season_number title");

            responseData.seasons = seasons.map(s => ({
                id: s._id,
                season_number: s.season_number,
                title: s.title
            }));
        }

        const response = {
            success: true,
            type: content.type.code, // MOVIE / SERIES
            data: responseData
        };

        await client.set(cacheKey, JSON.stringify(response), {
            EX: 2
        });

        const requestEnd = Date.now();
        // console.log("Total API time:", requestEnd - requestStart, "ms");
        // console.log("Data from DB");

        return res.status(200).json(response);


    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// exports.getContentById = async (req, res) => {
//     try {
//         const requestStart = Date.now();

//         const { contentId } = req.body;

//         if (!contentId) {
//             return res.status(400).json({
//                 success: false,
//                 message: "Content ID is required"
//             });
//         }

//         const user = req.user;
//         const isGuest = !user || user.role === "guest";

//         const userId = user?._id || "guest";
//         const profileId = req.profile_id || "guestProfile";

//         // ✅ Better cache key (content specific)
//         const cacheKey = isGuest
//             ? `content:${contentId}:guest`
//             : `content:${contentId}:${userId}:${profileId}`;

//         const cachedData = await client.get(cacheKey);

//         if (cachedData) {
//             return res.status(200).json(JSON.parse(cachedData));
//         }

//         // ✅ Fetch content
//         const content = await Content.findOne({
//             _id: contentId,
//             status: { $in: ["PUBLISHED", "TRAILER_ONLY", "UPCOMING"] }
//         })
//             .populate("categories", "name")
//             .populate("type", "code name has_season")
//             .select("title description type release_date poster_url categories age_rating is_premium");

//         if (!content) {
//             return res.status(404).json({
//                 success: false,
//                 message: "Content not found"
//             });
//         }

//         let isAddedToWatch = false;
//         let isLiked = false;
//         let alreadyDownloaded = false;
//         let alreadyRating = false;
//         let isDownload = false;

//         let userPlan = null;
//         let activePlan = null;

//         // ✅ Parallel DB calls (only if logged in)
//         if (!isGuest) {
//             [
//                 isAddedToWatch,
//                 isLiked,
//                 alreadyDownloaded,
//                 alreadyRating,
//                 userPlan
//             ] = await Promise.all([
//                 Watchlist.findOne({
//                     user_id: user._id,
//                     profile_id: profileId,
//                     content_id: content._id
//                 }),
//                 ContentReaction.findOne({
//                     user_id: user._id,
//                     profile_id: profileId,
//                     content_id: content._id,
//                     reaction: "LIKE"
//                 }),
//                 Download.findOne({
//                     userId: user._id,
//                     profileId,
//                     contentId,
//                     seasonId: null,
//                     episode: null
//                 }),
//                 Review.findOne({
//                     user_id: user._id,
//                     profile_id: profileId,
//                     content_id: contentId
//                 }),
//                 UserApp.findById(user._id)
//             ]);

//             if (userPlan) {
//                 activePlan = await Plan.findOne({
//                     _id: userPlan.plan,
//                     is_active: true
//                 });
//             }

//             if (activePlan && activePlan.downloads_allowed && (!content.is_premium || userPlan?.plan)) {
//                 isDownload = true;
//             }
//         }

//         // ✅ Reviews & rating
//         const reviews = await Review.find({ content_id: contentId });

//         let avgRating = 0;
//         if (reviews.length > 0) {
//             const total = reviews.reduce((sum, r) => sum + r.rating, 0);
//             avgRating = total / reviews.length;
//         }

//         avgRating = Number(avgRating.toFixed(1));

//         const today = new Date();
//         const isUpcoming =
//             content.release_date && new Date(content.release_date) > today;

//         // ✅ Trailers
//         const trailers = await ContentVideo.find({
//             content_id: contentId,
//             video_type: "TRAILER"
//         }).populate("language_id", "name code");

//         // ✅ Ads
//         const limit = Number(userPlan?.ads_frequency || 0);

//         let ads = [];
//         if (limit > 0) {
//             ads = await Ads.find({ is_active: true })
//                 .select("_id code title ad_url duration_seconds is_skippable skip_after_seconds")
//                 .limit(limit);
//         }

//         const formattedAds = ads.map((a) => ({
//             _id: a._id,
//             code: a.code,
//             title: a.title,
//             ad_url: `${process.env.BASE_URL}${a.ad_url}`,
//             duration_seconds: a.duration_seconds,
//             is_skippable: a.is_skippable,
//             skip_after_seconds: a.skip_after_seconds
//         }));

//         // ✅ Response
//         const responseData = {
//             id: content._id,
//             title: content.title,
//             description: content.description,
//             avgRating,
//             isAddedToWatch: !!isAddedToWatch,
//             isLiked: !!isLiked,
//             alreadyDownloaded: !!alreadyDownloaded,
//             alreadyRating: !!alreadyRating,
//             isDownload,
//             poster: content.poster_url
//                 ? `${process.env.BASE_URL}${content.poster_url}`
//                 : null,
//             age_rating: content.age_rating,
//             is_premium: content.is_premium,
//             release_date: content.release_date?.toISOString().split("T")[0],
//             is_upcoming: isUpcoming,
//             categories: content.categories,
//             trailerDuration: trailers.length
//                 ? formatDuration(trailers[0].duration)
//                 : null,
//             trailers: trailers.map(t => ({
//                 language: {
//                     name: t.language_id.name,
//                     code: t.language_id.code
//                 },
//                 video_url: `${process.env.BASE_URL}${t.video_url}`
//             })),
//             ads: formattedAds
//         };

//         // ✅ Seasons (if series)
//         if (content.type.has_season && !isUpcoming) {
//             const seasons = await Season.find({
//                 content_id: contentId,
//                 status: "PUBLISHED"
//             })
//                 .sort({ season_number: 1 })
//                 .select("_id season_number title");

//             responseData.seasons = seasons.map(s => ({
//                 id: s._id,
//                 season_number: s.season_number,
//                 title: s.title
//             }));
//         }

//         const response = {
//             success: true,
//             type: content.type.code,
//             data: responseData
//         };

//         // ✅ Cache (60 sec)
//         await client.set(cacheKey, JSON.stringify(response), {
//             EX: 60
//         });

//         const requestEnd = Date.now();
//         // console.log("API Time:", requestEnd - requestStart, "ms");

//         return res.status(200).json(response);

//     } catch (error) {
//         console.error(error);
//         return res.status(500).json({
//             success: false,
//             message: error.message
//         });
//     }
// };

exports.getAllContentByCatId = async (req, res) => {
    try {
        const user = req.user || { role: "guest" };
        const isGuest = user.role === "guest";

        const { subCategoryId, languageId } = req.body;

        const profileType = req.profile_type || "MAIN";

        const allowedRatings =
            AGE_RATING_BY_PROFILE[profileType] ||
            AGE_RATING_BY_PROFILE.MAIN;

        const baseMatch = {
            status: { $in: ["PUBLISHED", "UPCOMING"] },
            is_deleted: { $ne: true },
            age_rating: { $in: allowedRatings }
        };

        if (subCategoryId) {
            baseMatch.categories = {
                $in: [new mongoose.Types.ObjectId(subCategoryId)]
            };
        }

        if (isGuest || !user.plan || user.plan.price === 0) {
            baseMatch.is_premium = false;
        }

        const pipeline = [
            { $match: baseMatch }
        ];

        //  LANGUAGE FILTER
        if (languageId) {
            const langObj = new mongoose.Types.ObjectId(languageId);

            pipeline.push(
                // movie videos
                {
                    $lookup: {
                        from: "contentvideos",
                        localField: "_id",
                        foreignField: "content_id",
                        as: "movieVideos"
                    }
                },

                // episodes
                {
                    $lookup: {
                        from: "episodes",
                        localField: "_id",
                        foreignField: "content_id",
                        as: "episodes"
                    }
                },

                // episode videos
                {
                    $lookup: {
                        from: "episodevideos",
                        localField: "episodes._id",
                        foreignField: "episode_id",
                        as: "episodeVideos"
                    }
                },

                {
                    $addFields: {
                        hasLanguage: {
                            $or: [
                                {
                                    $gt: [
                                        {
                                            $size: {
                                                $filter: {
                                                    input: "$movieVideos",
                                                    as: "mv",
                                                    cond: {
                                                        $eq: ["$$mv.language_id", langObj]
                                                    }
                                                }
                                            }
                                        },
                                        0
                                    ]
                                },
                                {
                                    $gt: [
                                        {
                                            $size: {
                                                $filter: {
                                                    input: "$episodeVideos",
                                                    as: "ev",
                                                    cond: {
                                                        $eq: ["$$ev.language_id", langObj]
                                                    }
                                                }
                                            }
                                        },
                                        0
                                    ]
                                }
                            ]
                        }
                    }
                },

                {
                    $match: {
                        hasLanguage: true
                    }
                }
            );
        }

        pipeline.push(
            { $sample: { size: 25 } },

            {
                $project: {
                    _id: 1,
                    title: 1,
                    release_date: 1,
                    poster_url: {
                        $cond: {
                            if: { $ifNull: ["$poster_url", false] },
                            then: {
                                $concat: [process.env.BASE_URL, "$poster_url"]
                            },
                            else: null
                        }
                    },
                    is_premium: 1
                }
            }

        );

        const content = await Content.aggregate(pipeline);

        return res.json({
            success: true,
            count: content.length,
            data: content
        });

    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

exports.getAllLanguages = async (req, res) => {
    try {
        const cacheKey = "allLanguages";

        const cachedData = await client.get(cacheKey);
        if (cachedData) {
            // Cache hit
            return res.status(200).json({
                success: true,
                source: "cache",
                data: JSON.parse(cachedData),
            });
        }

        const languages = await Language.find().select("_id name");

        await client.setEx(cacheKey, 3600, JSON.stringify(languages));

        return res.status(200).json({
            success: true,
            source: "db",
            data: languages
        })

    } catch (error) {
        console.log("Error while getting content by category");
        return res.status(500).json({
            success: false,
            message: error.message
        })
    }
}

exports.playContent = async (req, res) => {
    try {
        const { contentId } = req.body;
        const user = req.user;
        const profileId = req.profile_id;

        if (!contentId) {
            return res.status(400).json({
                success: false,
                message: "Content ID is required"
            });
        }

        /* ================= CONTENT ================= */
        const content = await Content.findById(contentId)
            .populate("type", "has_season code")
            .select("status is_premium release_date");

        if (!content || !["PUBLISHED", "TRAILER_ONLY", "UPCOMING"].includes(content.status)) {
            return res.status(404).json({
                success: false,
                message: "Content not available"
            });
        }

        const today = new Date();
        if (content.release_date && content.release_date > today) {
            return res.status(403).json({
                success: false,
                message: "Content not released yet"
            });
        }

        /* ================= USER PLAN ================= */
        let userPlan = null;

        if (user && user.plan) {
            userPlan = await Plan.findById(user.plan);
        }

        if (content.is_premium && !userPlan) {
            return res.status(403).json({
                success: false,
                message: "Subscription required"
            });
        }

        /* ================= ADS DECISION ================= */
        // let adsPayload = {
        //     enabled: false,
        //     pre_roll: [],
        //     mid_roll: []
        // };

        let adsPayload = [];

        let showAds = true;
        let adsFrequency = 1;

        /* ===== PLAN CHECK ===== */
        if (!userPlan) {
            showAds = true; // guest
        } else if (userPlan.ads === false) {
            showAds = false; // premium (no ads)
        } else {
            showAds = true;
            adsFrequency = userPlan.ads_frequency || 1;
        }

        /* ===== BUILD ADS ===== */
        if (showAds) {
            const adsList = await Ads.find({ is_active: true })
                .sort({ createdAt: -1 })
                .limit(adsFrequency); // kitne pre-roll dikhane hain

            adsList.forEach((ad) => {
                adsPayload.push({
                    ad_url: `${process.env.BASE_URL}${ad.ad_url}`,
                    duration: ad.duration_seconds,
                    is_skippable: ad.is_skippable,
                    skip_after: ad.skip_after_seconds
                });
            });
        }
        /* ================= SERIES ================= */
        if (content.type.has_season) {
            const seasons = await Season.find({
                content_id: contentId,
                status: "PUBLISHED"
            }).sort({ season_number: 1 });

            return res.json({
                success: true,
                action: "SHOW_SEASONS",
                ads: adsPayload,
                count: seasons.length,
                seasons: seasons.map(s => ({
                    _id: s._id,
                    season_number: s.season_number,
                    title: s.title
                }))
            });
        }

        /* ================= MOVIE ================= */
        const videos = await ContentVideo.find({
            content_id: contentId,
            video_type: "FULL"
        }).populate("language_id", "name code");

        if (!videos.length) {
            return res.status(404).json({
                success: false,
                message: "Video not found"
            });
        }

        /* ===== Continue Watching ===== */
        let resumeMap = {};
        if (user) {
            const continueList = await Watch.find({
                user_id: user._id,
                profile_id: profileId,
                content_id: contentId,
                is_completed: false
            });

            continueList.forEach(cw => {
                resumeMap[cw.language_id.toString()] = cw.watched_duration;
            });
        }

        const defaultVideo = videos[0];

        /* ================= FINAL RESPONSE ================= */
        return res.json({
            success: true,
            action: "PLAY",
            ads: adsPayload,
            default_language: {
                _id: defaultVideo.language_id._id,
                name: defaultVideo.language_id.name,
                code: defaultVideo.language_id.code,
                url: `${process.env.BASE_URL}${defaultVideo.video_url}`,
                duration: defaultVideo.duration,
                resume_time:
                    resumeMap[defaultVideo.language_id._id.toString()] || 0
            },
            streams: videos.map(v => ({
                language: v.language_id,
                url: `${process.env.BASE_URL}${v.video_url}`,
                duration: v.duration,
                resume_time:
                    resumeMap[v.language_id._id.toString()] || 0
            }))
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.getEpisodesBySeasonId = async (req, res) => {
    try {
        const user = req.user;
        const profileId = req.profile_id;
        const isGuest = req.role === "guest";

        const { seasonId } = req.body;

        //  Validation
        if (!seasonId || !mongoose.Types.ObjectId.isValid(seasonId)) {
            return res.status(400).json({
                success: false,
                message: "Valid season ID is required"
            });
        }

        const season = await Season.findById(seasonId).select("season_number");

        //  Aggregate episodes (language duplicates removed)
        const episodes = await Episode.aggregate([
            {
                $match: {
                    season_id: new mongoose.Types.ObjectId(seasonId),
                    status: "PUBLISHED"
                }
            },
            {
                $sort: { episode_number: 1 }
            },
            {
                $group: {
                    _id: "$episode_number",        //  one episode per number
                    episode: { $first: "$$ROOT" } //  pick first language
                }
            },
            {
                $replaceRoot: { newRoot: "$episode" }
            },
            {
                $sort: { episode_number: 1 }
            }
        ]);

        //  No data check
        if (!episodes.length) {
            return res.status(404).json({
                success: false,
                message: "No episodes found"
            });
        }

        // const downloads = await Download.find({
        //     userId: user._id,
        //     profileId,
        //     seasonId,
        //     episodeId: { $ne: null }
        // }).select("episodeId");

        // //  Set for fast lookup
        // const downloadedEpisodeSet = new Set(
        //     downloads.map(d => d.episodeId.toString())
        // );

        let downloadedEpisodeSet = new Set();

        if (!isGuest && user?._id) {
            const downloads = await Download.find({
                userId: user._id,
                profileId,
                seasonId,
                episodeId: { $ne: null }
            }).select("episodeId");

            downloadedEpisodeSet = new Set(
                downloads.map(d => d.episodeId.toString())
            );
        }

        //  Response formatting (unchanged)
        const formattedEpisodes = episodes.map(ep => ({
            id: ep._id,
            episode_number: ep.episode_number,
            title: ep.title,
            description: ep.description,
            duration: ep.duration,
            alreadyDownloaded: downloadedEpisodeSet.has(ep._id.toString())
        }));

        //  Final response
        return res.status(200).json({
            success: true,
            action: "SHOW_EPISODES",
            seasonId,
            season_number: season.season_number,  //  Top-level add kar diya
            count: formattedEpisodes.length,
            episodes: formattedEpisodes
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.playEpisode = async (req, res) => {
    try {
        const { episodeId } = req.body;
        const user = req.user;
        const profileId = req.profile_id;

        if (!episodeId) {
            return res.status(400).json({
                success: false,
                message: "Episode ID is required"
            });
        }

        //  Episode check
        const episode = await Episode.findOne({
            _id: episodeId,
            status: "PUBLISHED"
        });

        if (!episode) {
            return res.status(404).json({
                success: false,
                message: "Episode not available"
            });
        }

        //  All language videos
        const videos = await EpisodeVideo.find({
            episode_id: episodeId
        }).populate("language_id", "name code");



        if (!videos.length) {
            return res.status(404).json({
                success: false,
                message: "Episode videos are not available"
            });
        }

        //  Continue watching (ALL languages)
        const continueList = await Watch.find({
            user_id: user._id,
            profile_id: profileId,
            episode_id: episodeId,
            is_completed: false
        });

        if (continueList.length) {
            defaultVideo =
                videos.find(v =>
                    v.language_id._id.toString() === continueList[0].language_id.toString()
                ) || videos[0];
        } else {
            defaultVideo = videos[0];
        }

        // Map for fast lookup → language_id : resume_time
        const resumeMap = {};
        continueList.forEach(cw => {
            resumeMap[cw.language_id.toString()] = cw.watched_duration;
        });

        //  Final response
        return res.status(200).json({
            success: true,
            action: "PLAY_EPISODE",
            default_language: {
                id: defaultVideo.language_id._id,
                name: defaultVideo.language_id.name,
                code: defaultVideo.language_id.code,
                url: `${process.env.BASE_URL}${defaultVideo.video_url}`,
                duration: defaultVideo.duration,
                resume_time:
                    resumeMap[defaultVideo.language_id._id.toString()] || 0
            },
            streams: videos.map(v => ({
                language: v.language_id,
                url: `${process.env.BASE_URL}${v.video_url}`,
                duration: v.duration,
                resume_time: resumeMap[v.language_id._id.toString()] || 0
            }))
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

exports.removeContinueWatching = async (req, res) => {
    try {
        const { watch_id } = req.body;

        const deletedWatch = await Watch.findOneAndDelete({
            _id: watch_id,
            user_id: req.user._id,
            profile_id: req.profile_id
        });

        if (!deletedWatch) {
            return res.status(404).json({
                success: false,
                message: "Watch record not found"
            });
        }

        res.json({
            success: true,
            message: "Removed from Continue Watching"
        });


    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.getContinueWatching = async (req, res) => {
    try {
        const user = req.user;
        const profileId = req.profile_id;

        const list = await Watch.find({
            user_id: user._id,
            profile_id: profileId,
            is_completed: false
        })
            .populate({
                path: "content_id",
                select: "title poster_url type",
                // populate: {
                //     path: "type",
                //     select: "name code has_season"
                // }
            })
            .populate("season_id", "season_number")
            .populate("episode_id", "episode_number title")
            .populate("language_id", "name code")
            .sort({ updatedAt: -1 })

        const data = list.map(item => ({
            _id: item._id,
            content_id: item.content_id._id,
            title: item.content_id.title,
            poster: item.content_id.poster_url
                ? `${process.env.BASE_URL}${item.content_id.poster_url}`
                : null,

            // type: item.content_id?.type?.code || null,

            progress_percent: item.total_duration
                ? Math.floor(
                    (item.watched_duration / item.total_duration) * 100
                )
                : 0,

            season_number: item.season_id?.season_number || null,
            episode_number: item.episode_id?.episode_number || null,

            resume: {
                season_id: item.season_id?._id || null,
                episode_id: item.episode_id?._id || null,
                language: item.language_id,
                watched_duration: item.watched_duration
            }
        }));

        return res.status(200).json({
            success: true,
            count: data.length,
            data
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.review = async (req, res) => {
    try {
        const user = req.user;
        const profileId = req.profile_id;

        const { contentId, rating, comment } = req.body;

        if (!contentId || !rating) {
            return res.status(400).json({
                success: false,
                message: "Content ID and rating are required"
            });
        }

        if (rating < 1 || rating > 5) {
            return res.status(400).json({
                success: false,
                message: "Rating must be between 1 and 5"
            });
        }

        const content = await Content.findOne({
            _id: contentId,
            status: "PUBLISHED"
        });

        if (!content) {
            return res.status(404).json({
                success: false,
                message: "Content not available"
            });
        }

        //  Release date check
        if (content.release_date && new Date(content.release_date) > new Date()) {
            return res.status(403).json({
                success: false,
                message: "Content not released yet"
            });
        }

        // Kids profile restriction
        const profile = await Profile.findById(profileId);
        if (profile?.profile_type === "KIDS") {
            return res.status(403).json({
                success: false,
                message: "Kids profiles cannot add reviews"
            });
        }

        //  Check existing review (update case)
        let review = await Review.findOne({
            user_id: user._id,
            profile_id: profileId,
            content_id: contentId
        });

        if (review) {
            // Update review
            // review.rating = rating;
            // review.comment = comment?.trim() || review.comment;
            // await review.save();
            return res.status(400).json({
                success: false,
                message: "You have already rated this content"
            });


        } else {
            // Create new review
            review = await Review.create({
                user_id: user._id,
                profile_id: profileId,
                content_id: contentId,
                rating,
                comment: comment?.trim()
            });
        }

        return res.status(200).json({
            success: true,
            message: "Review saved successfully",
            data: review
        });


    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.getUserContentReviws = async (req, res) => {
    try {
        const user = req.user;
        const profileId = req.profile_id;

        const { contentId } = req.body;

        if (!contentId) {
            return res.status(400).json({
                success: false,
                message: "ContentId is required"
            });
        }

        const review = await Review.findOne({
            user_id: user._id,
            profile_id: profileId,
            content_id: contentId
        })
            .select("content_id rating comment createdAt")
            .populate("content_id", "title");

        let formattedReview = null;

        if (review) {
            formattedReview = {
                _id: review._id,
                title: review?.content_id?.title || null,
                rating: review.rating,
                comment: review.comment,
                createdAt: review.createdAt.toISOString().split("T")[0]
            };
        }

        return res.status(200).json({
            success: true,
            message: "User review fetched successfully",
            data: formattedReview
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        })
    }
}

exports.getReviewsByContent = async (req, res) => {
    try {
        const { contentId } = req.body;

        const reviews = await Review.find({ content_id: contentId })
            .populate("user_id", "name avatar");

        const formattedReviews = reviews.map((r) => ({
            _id: r._id,
            rating: r.rating,
            comment: r.comment ? r.comment : "NULL",
            userName: r.user_id?.name || "Anonymous",
            userAvatar: r.user_id?.avatar
                ? `${process.env.BASE_URL}${r.user_id.avatar}`
                : null
        }));

        return res.status(200).json({
            success: true,
            count: formattedReviews.length,
            data: formattedReviews
        })

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        })
    }
};

exports.reactContent = async (req, res) => {
    try {
        const { contentId } = req.body;
        const user = req.user;
        const profileId = req.profile_id;

        if (!contentId) {
            return res.status(400).json({
                success: false,
                message: "Content-ID is required",
            });
        }

        const existing = await ContentReaction.findOne({
            content_id: contentId,
            profile_id: profileId,
        });

        // No reaction yet → create
        if (!existing) {
            await ContentReaction.create({
                user_id: user._id,
                profile_id: profileId,
                content_id: contentId,
                reaction: "LIKE",
            });

            return res.json({
                success: true,
                message: "Like added"
            });
        }

        await ContentReaction.findOneAndDelete({
            content_id: contentId,
            profile_id: profileId,
        });

        return res.json({
            success: true,
            message: "Like removed"
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err.message,
        });
    }
};

// exports.getLikeContent = async (req, res) => {
//     try {
//         const user = req.user;
//         const profileId = req.profile_id;

//         const likes = await ContentReaction.find({
//             user_id: user._id,
//             profile_id: profileId,
//             reaction: "LIKE"
//         })
//             .populate({
//                 path: "content_id",
//                 select: "title poster_url categories",
//                 populate: {
//                     path: "categories",
//                     select: "name"
//                 }
//             })
//             .sort({ createdAt: 1 }); // SORT


//         // FINAL FORMATTED RESULT 
//         const result = likes.map(item => ({
//             _id: item._id,
//             contentId: item.content_id?._id,
//             title: item.content_id?.title,
//             poster_url: item.content_id?.poster_url
//                 ? `${process.env.BASE_URL}${item.content_id.poster_url}`
//                 : null,
//             categories: item.content_id?.categories?.map(cat => cat.name) || [],
//             liked_at: item.createdAt
//         }));

//         return res.status(200).json({
//             success: true,
//             count: result.length,
//             data: result
//         })

//     } catch (error) {
//         return res.status(500).json({
//             success: false,
//             message: error.message
//         })
//     }
// };

exports.getLikeContent = async (req, res) => {
    try {
        const user = req.user;
        const profileId = req.profile_id;

        const likes = await ContentReaction.find({
            user_id: user._id,
            profile_id: profileId,
            reaction: "LIKE"
        })
            .populate({
                path: "content_id",
                select: "title poster_url categories type",
                populate: [{
                    path: "type",
                    select: "name code has_season"
                },
                {
                    path: "categories",
                    select: "name"
                }]
            })
            .sort({ createdAt: 1 })
            .lean();

        const contentIds = likes
            .map(i => i.content_id?._id)
            .filter(Boolean);

        // AVG RATING
        const ratings = await Review.aggregate([
            { $match: { content_id: { $in: contentIds } } },
            {
                $group: {
                    _id: "$content_id",
                    avg_rating: { $avg: "$rating" }
                }
            }
        ]);

        const ratingMap = {};
        ratings.forEach(r => {
            ratingMap[r._id.toString()] = r.avg_rating;
        });

        // DURATION FROM CONTENT VIDEO
        const videos = await ContentVideo.find({
            content_id: { $in: contentIds },
            video_type: "FULL"
        }).select("content_id duration");

        const durationMap = {};
        videos.forEach(v => {
            durationMap[v.content_id.toString()] = v.duration;
        });

        const result = likes.map(item => ({
            _id: item._id,
            contentId: item.content_id?._id,
            title: item.content_id?.title,

            type: item.content_id?.type?.code || null,

            poster_url: item.content_id?.poster_url
                ? `${process.env.BASE_URL}${item.content_id.poster_url}`
                : null,

            categories: item.content_id?.categories?.map(c => c.name) || [],
            avg_rating: ratingMap[item.content_id?._id] || 0,
            duration: formatDuration(durationMap[item.content_id?._id] || 0),
            liked_at: item.createdAt
        }));

        return res.status(200).json({
            success: true,
            count: result.length,
            data: result
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.searchByTitle = async (req, res) => {
    try {
        let { title } = req.body;

        // if (!title || title.trim() === "") {
        //     return res.status(400).json({
        //         success: false,
        //         message: "Search title is required"
        //     });
        // }

        title = title.trim();

        const result = await Content.find({
            title: { $regex: `^ ${title}`, $options: "i" },
            is_deleted: { $ne: true },
            status: "PUBLISHED"
        })
            .select("_id title release_date poster_url is_premium")

        const formatted = result.map(m => ({
            _id: m._id,
            title: m.title,
            release_date: m.release_date
                ? m.release_date.toISOString().split("T")[0]
                : null,
            poster: `${process.env.BASE_URL}${m.poster_url}`,
            is_premium: m.is_premium
        }));

        return res.status(200).json({
            success: true,
            count: formatted.length,
            data: formatted
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.searchByLanguage = async (req, res) => {
    try {
        const { languageId } = req.body;

        if (!languageId) {
            return res.status(400).json({
                success: false,
                message: "Language ID is required"
            });
        }

        //  Movies
        const movieContentIds = await ContentVideo.distinct("content_id", {
            language_id: languageId,
            video_type: "FULL"
        });

        //  Series
        const episodeIds = await EpisodeVideo.distinct("episode_id", {
            language_id: languageId
        });

        const episodes = await Episode.find(
            { _id: { $in: episodeIds } },
            { content_id: 1 }
        );

        const seriesContentIds = episodes.map(e => e.content_id);

        //  Merge & unique
        const allContentIds = [
            ...new Set(
                [...movieContentIds, ...seriesContentIds].map(id => id.toString())
            )
        ];

        const contents = await Content.find({
            _id: { $in: allContentIds },
            is_deleted: { $ne: true },
            status: "PUBLISHED"
        })
            .select("title release_date poster_url")
            .sort({ release_date: -1 });

        const formattedContent = contents.map(m => ({
            _id: m._id,
            title: m.title,
            release_date: m.release_date
                ? m.release_date.toISOString().split("T")[0]
                : null,
            poster: m.poster_url
                ? `${process.env.BASE_URL}${m.poster_url}`
                : null,
            is_premium
        }));

        return res.status(200).json({
            success: true,
            count: formattedContent.length,
            data: formattedContent
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

//______________________ payment__________________


exports.createStripePaymentIntent = async (req, res) => {
    try {
        const user = req.user;
        const { planId } = req.body;

        const newPlan = await Plan.findById(planId);
        if (!newPlan || !newPlan.is_active) {
            return res.status(404).json({
                success: false,
                message: "Plan not found"
            });
        }

        const User = await UserApp.findById(user._id)

        const userPlanId = User.plan ? User.plan.toString() : null;
        const incomingPlanId = planId.toString();

        if (userPlanId && userPlanId === incomingPlanId) {
            return res.status(400).json({
                success: false,
                message: `You have already purchased this plan ${newPlan.code}`
            });
        }

        const today = new Date();

        //  CHECK IF UPGRADE
        const isUpgrade =
            User.plan &&
            User.plan_end_date &&
            User.plan_end_date > today;

        let creditAmount = 0;
        let remainingDays = 0;
        let oldPlanDetails = null;

        if (isUpgrade) {
            const oldPlan = await Plan.findById(user.plan);

            remainingDays = Math.ceil(
                (new Date(user.plan_end_date) - today) / (1000 * 60 * 60 * 24)
            );

            const perDayPrice =
                oldPlan.duration_days > 0
                    ? oldPlan.price / oldPlan.duration_days
                    : 0;

            creditAmount = remainingDays * perDayPrice;

            oldPlanDetails = {
                code: oldPlan.code,
                price: oldPlan.price,
                remainingDays,
                creditAmount: Number(creditAmount.toFixed(2))
            };
        }

        let payableAmount = newPlan.price - creditAmount;
        if (payableAmount < 0) {
            return res.status(400).json({
                "success": false,
                "message": "Your current plan is still active. You can switch to a lower plan after it expires."
            })
        }

        //  PAYMENT RECORD
        const payment = await Payment.create({
            user_id: user._id,
            plan_id: newPlan._id,
            amount: payableAmount,
            provider: "STRIPE",
            status: "PENDING",
            type: isUpgrade ? "UPGRADE" : "PURCHASE",
            meta: {
                isUpgrade,
                creditAmount,
                remainingDays,
                originalPrice: newPlan.price
            }
        });

        //  NOTIFICATION
        await sendNotification({
            userId: user._id,
            profileId: req.profile_id,
            title: isUpgrade ? "Plan Upgrade" : "Subscription Purchase",
            message: isUpgrade
                ? `Upgrading to ${newPlan.code}.Credit ₹${creditAmount.toFixed(2)} applied`
                : `Purchasing ${newPlan.code} plan`,
            type: "PAYMENT",
            referenceId: payment._id,
            referenceType: "Payment"
        });

        //  STRIPE SESSION
        const session = await stripe.checkout.sessions.create({
            payment_method_types: ["card"],
            mode: "payment",
            line_items: [
                {
                    price_data: {
                        currency: "inr",
                        unit_amount: Math.round(payableAmount * 100),
                        product_data: {
                            name: newPlan.code,
                            description: isUpgrade
                                ? `Upgrade to ${newPlan.code}(Credit ₹${creditAmount.toFixed(2)})`
                                : `Subscription ${newPlan.code}`
                        }
                    },
                    quantity: 1
                }
            ],
            metadata: {
                userId: user._id.toString(),
                planId: newPlan._id.toString(),
                paymentId: payment._id.toString(),
                isUpgrade: String(isUpgrade)
            },
            success_url: `${process.env.BASE_URL}/api/user/payment-success?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${process.env.BASE_URL}/api/user/payment-cancel?session_id={CHECKOUT_SESSION_ID}`,
        });

        payment.transaction_id = session.id;
        await payment.save();

        //  FRONTEND KO CLEAR BREAKUP RETURN
        return res.status(200).json({
            success: true,
            isUpgrade,
            oldPlan: oldPlanDetails,
            newPlan: {
                code: newPlan.code,
                price: newPlan.price
            },
            payableAmount: Number(payableAmount.toFixed(2)),
            paymentUrl: session.url
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.paymentSuccess = async (req, res) => {
    try {
        const { session_id } = req.query;

        if (!session_id) {
            return res.status(400).json({
                success: false,
                message: "Invalid session"
            });
        }

        //  Verify Stripe session
        const session = await stripe.checkout.sessions.retrieve(session_id);

        if (session.payment_status !== "paid") {
            return res.status(400).json({
                success: false,
                message: "Payment not completed"
            });
        }

        const { userId, planId, paymentId, isUpgrade } = session.metadata;

        //  User
        const user = await UserApp.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        //  Payment
        const payment = await Payment.findById(paymentId);
        if (!payment || payment.status === "SUCCESS") {
            return res.status(400).json({
                success: false,
                message: "Payment already processed"
            });
        }

        //  Plan
        const plan = await Plan.findOne({
            _id: planId,
            is_active: true
        });

        if (!plan) {
            return res.status(404).json({
                success: false,
                message: "Plan not found"
            });
        }

        //  Mark payment SUCCESS
        payment.status = "SUCCESS";
        payment.transaction_id = session.id;
        await payment.save();

        //  Plan Dates (REAL OTT LOGIC)
        const startDate = new Date();
        let endDate = null;

        if (plan.duration_days > 0) {
            endDate = new Date();
            endDate.setDate(startDate.getDate() + plan.duration_days);
        }

        //  ACTIVATE / REPLACE PLAN
        user.plan = plan._id;
        user.plan_start_date = startDate;
        user.plan_end_date = endDate;
        await user.save();

        //  Notification
        await sendNotification({
            userId: user._id,
            profileId: req.profile_id,
            title: "Subscription Active",
            message: isUpgrade === "true"
                ? `Your plan has been upgraded to ${plan.code}`
                : `Your ${plan.code} plan is now active`,
            type: "PAYMENT"
        });

        return res.status(200).json({
            success: true,
            message: "Payment successful. Plan activated."
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

exports.paymentFailed = async (req, res) => {
    try {
        const { session_id } = req.query;

        if (!session_id) {
            return res.status(400).json({
                success: false,
                message: "Invalid session"
            });
        }

        const session = await stripe.checkout.sessions.retrieve(session_id);
        const { paymentId, userId } = session.metadata;

        const payment = await Payment.findById(paymentId);
        if (!payment) {
            return res.status(404).json({
                success: false,
                message: "Payment record not found"
            });
        }

        payment.status = "FAILED";
        payment.transaction_id = session.id;
        await payment.save();

        //  Notify user
        await sendNotification({
            userId,
            profileId: req.profile_id,
            title: "Payment Failed",
            message: "Your payment could not be completed. Please try again.",
            type: "PAYMENT"
        });

        return res.status(200).json({
            success: true,
            message: "Payment failed"
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

exports.getPaymentHistory = async (req, res) => {
    try {

        const payments = await Payment.find({
            user_id: req.user._id
        })
            .populate("plan_id", "code price duration_days")
            .sort({ createdAt: -1 });

        const formattedpayment = payments.map((p) => {
            return {
                amount: p.amount,
                paymentMethod: p.provider,
                paymentStatus: p.status,
                plan: p.plan_id?.code || null,
                duration_days: p.plan_id?.duration_days || null,
                createdAt: p.createdAt.toISOString().split("T")[0]
            };
        });


        if (formattedpayment) {
            return res.status(200).json({
                success: true,
                message: "Successfully fetch all payments",
                data: formattedpayment
            })
        }

        res.status(200).json({
            success: true,
            data: formattedpayment
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        })
    }
};

//_________________________Watched history_______________ 

exports.updateWatchProgres = async (req, res) => {
    try {
        const user = req.user;
        if (!user)
            return res.status(401).json({ success: false, message: "Unauthorized" });

        const profile_id = req.profile_id;

        const {
            content_id,
            season_id = null,
            episode_id = null,
            playable_type, // MOVIE | EPISODE
            language_id,
            current_position
        } = req.body;

        // ================= VALIDATION =================
        if (!content_id || !playable_type || !language_id) {
            return res.status(400).json({
                success: false,
                message: "content_id, playable_type, and language_id are required"
            });
        }

        if (!["MOVIE", "EPISODE"].includes(playable_type)) {
            return res.status(400).json({ success: false, message: "Invalid playable_type" });
        }

        if (typeof current_position !== "number" || current_position < 0) {
            return res.status(400).json({ success: false, message: "Invalid current_position" });
        }

        // ================= PROFILE CHECK =================
        const profile = await Profile.findOne({
            _id: profile_id,
            user_id: user._id,
            is_visible: true
        });

        if (!profile) return res.status(404).json({ success: false, message: "Profile not found" });

        // ================= CONTENT CHECK =================
        const content = await Content.findOne({ _id: content_id, status: "PUBLISHED" });
        if (!content) return res.status(404).json({ success: false, message: "Content not available" });

        // ================= GET VIDEO DURATION =================
        let total_duration = 0;

        if (playable_type === "MOVIE") {
            const video = await ContentVideo.findOne({ content_id, language_id, video_type: "FULL" });
            if (!video) return res.status(404).json({ success: false, message: "Movie video not found" });
            total_duration = video.duration;
        }
        else if (playable_type === "EPISODE") {
            if (!season_id || !episode_id)
                return res.status(400).json({ success: false, message: "season_id & episode_id required" });

            const episodeVideo = await EpisodeVideo.findOne({ episode_id, language_id });
            if (!episodeVideo) return res.status(404).json({ success: false, message: "Episode video not found" });
            total_duration = episodeVideo.duration;
        }

        if (current_position > total_duration + 5) {
            return res.status(400).json({ success: false, message: "Position exceeds video duration" });
        }

        // ================= FIND / UPDATE WATCH =================
        let queryWatch = { profile_id, content_id, language_id, playable_type };

        if (playable_type === "EPISODE") queryWatch.episode_id = episode_id;

        let watch = await Watch.findOne(queryWatch);

        if (!watch) {
            watch = await Watch.create({
                user_id: user._id,
                profile_id,
                content_id,
                season_id: playable_type === "EPISODE" ? season_id : null,
                episode_id: playable_type === "EPISODE" ? episode_id : null,
                language_id,
                playable_type,
                total_duration,
                watched_duration: current_position,
                last_position: current_position,
                completion_rate: Math.min((current_position / total_duration) * 100, 100),
                is_completed: current_position >= total_duration * 0.9,
                last_watched_at: new Date()
            });
        }
        else {
            const delta = current_position - watch.last_position;
            // if (delta < -5) return res.status(400).json({ success: false, message: "Invalid seek detected" });

            if (delta > 0) watch.watched_duration += delta;
            watch.last_position = current_position;
            watch.completion_rate = Math.min((current_position / total_duration) * 100, 100);
            watch.is_completed = watch.completion_rate >= 90;
            watch.last_watched_at = new Date();
            await watch.save();
        }

        // ================= CONTINUE WATCHING LOGIC =================
        const progress = (current_position / total_duration) * 100;
        // console.log(current_position);
        // console.log(total_duration);
        // console.log(progress);

        const continueQuery = { user_id: user._id, profile_id, content_id, language_id };
        if (playable_type === "EPISODE") {
            continueQuery.season_id = season_id;
            continueQuery.episode_id = episode_id;
        }

        if (progress >= 90) {
            await Watch.findOneAndUpdate(
                continueQuery,
                {
                    watched_duration: current_position,
                    total_duration,
                    is_completed: true,
                    last_watched_at: new Date()
                },
                { upsert: true, new: true }
            );
        } else {
            await Watch.findOneAndUpdate(
                continueQuery,
                {
                    watched_duration: current_position,
                    total_duration,
                    is_completed: false,
                    last_watched_at: new Date()
                },
                { upsert: true, new: true }
            );
        }

        return res.json({ success: true, message: "Watch progress updated successfully" });

    } catch (err) {
        return res.status(500).json({ success: false, message: err.message });
    }
};

exports.searchContent = async (req, res) => {
    try {
        const { q } = req.body;

        if (!q || q.trim() === "") {
            return res.status(400).json({
                success: false,
                message: "Search query required"
            });
        }

        const search = q.trim();

        const categories = await Category.find({
            name: { $regex: search, $options: "i" }
        }).select("_id");

        const categoryIds = categories.map(c => c._d);

        //  Step 2: Content Type match
        const types = await ContentType.find({
            name: { $regex: search, $options: "i" }
        }).select("_id");

        const typeIds = types.map(t => t._id);

        // Main search

        // main result 
        const results = await Content.find({
            status: "PUBLISHED",
            is_deleted: { $ne: true },
            $or: [
                { title: { $regex: search, $options: "i" } },
                { description: { $regex: search, $options: "i" } },
                { categories: { $in: categoryIds } },
                { type: { $in: typeIds } }
            ]
        }
        )
            .select("title release_date poster_url is_premium")
            .limit(20)

        const formattedResults = results.map(item => ({
            ...item.toObject(),
            poster_url: `${process.env.BASE_URL}${item.poster_url}`
        }));

        res.status(200).json({
            success: true,
            count: formattedResults.length,
            data: formattedResults
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Search failed",
            error: error.message
        });
    }
};

// Notification 

exports.getNotifications = async (req, res) => {
    try {
        const user = req.user;
        const profileId = req.profile_id;

        const notifications = await Notification.find({
            userId: user._id,
            $or: [
                { profileId: profileId },   // profile based
                { profileId: null }         // user based
            ],
        })
            .sort({ createdAt: -1 });

        const formattedNotifications = notifications.map((f) => {

            const createdAt = f.createdAt ? new Date(f.createdAt).getTime() : Date.now();

            return {
                _id: f._id,
                title: f.title,
                message: f.message,
                type: f.type,
                isRead: f.isRead,
                timeAgo: timeAgo(createdAt)
            };
        });

        return res.status(200).json({
            success: true,
            count: formattedNotifications.length,
            message: "Notifications fetching successfully",
            data: formattedNotifications
        })

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        })
    }
}

exports.deleteAllNotification = async (req, res) => {
    try {
        const user = req.user;
        const profileId = req.profile_id;

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }

        const result = await Notification.deleteMany({
            userId: user._id,
            $or: [
                { profileId: profileId },  // profile notifications
                { profileId: null }        // user notifications
            ]
        });

        return res.status(200).json({
            success: true,
            count: result.deletedCount,
            message: "All notifications deleted successfully"
        });

    } catch (error) {
        console.error("deleteAllNotification error:", error);
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.deleteNotificationById = async (req, res) => {
    try {
        const user = req.user;
        const profileId = req.profile_id;
        const { notificationId } = req.body;

        if (!user || !profileId) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }

        if (!notificationId) {
            return res.status(400).json({
                success: false,
                message: "notificationId required"
            });
        }

        const result = await Notification.findOneAndDelete({
            _id: notificationId,
            userId: user._id
            // profileId: profileId
        });

        if (!result) {
            return res.status(404).json({
                success: false,
                message: "Notification not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Notification deleted successfully",
            data: {
                id: result._id
            }
        });

    } catch (error) {
        console.error("deleteNotificationById error:", error);
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Download

exports.downloadMovie = async (req, res) => {
    try {
        const user = req.user;
        const profileId = req.profile_id;
        const { contentId } = req.body;

        // Validate input
        if (!contentId) {
            return res.status(400).json({
                success: false,
                message: "contentId is required"
            });
        }

        //  Validate profile
        const profile = await Profile.findOne({
            _id: profileId,
            user_id: user._id
        });

        if (!profile) {
            return res.status(400).json({
                success: false,
                message: "Invalid profile"
            });
        }

        //  Find content (MOVIE)
        const content = await Content.findOne({
            _id: contentId,
            status: "PUBLISHED"
        });

        if (!content) {
            return res.status(404).json({
                success: false,
                message: "Movie not found"
            });
        }

        //  Find full movie video
        const contentVideo = await ContentVideo.findOne({
            content_id: contentId,
            video_type: "FULL"
        });

        if (!contentVideo) {
            return res.status(404).json({
                success: false,
                message: "Video not found"
            });
        }

        // CHECK PLAN ALLOW DOWNLOAD OR NOT 
        if (!user.plan.downloads_allowed) {
            return res.status(404).json({
                success: true,
                message: "Download not allowed"
            });
        }


        //  Prevent duplicate download entry
        const alreadyDownloaded = await Download.findOne({
            userId: user._id,
            profileId,
            contentId
        });

        if (alreadyDownloaded) {
            return res.status(200).json({
                success: true,
                message: "Movie already downloaded"
            });
        }

        //  Create download record
        await Download.create({
            userId: user._id,
            profileId,
            contentId,
            contentType: "MOVIE",
            downloadedAt: new Date()
        });

        //  OTT-style response (NO direct file path ideally)
        return res.status(200).json({
            success: true,
            message: "Movie download started",
            downloadUrl: `${process.env.BASE_URL}${contentVideo.video_url}`
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.downloadEpisode = async (req, res) => {
    try {
        const user = req.user;
        const profileId = req.profile_id;

        const { contentId, seasonId, episodeId } = req.body;

        if (!contentId || !seasonId || !episodeId) {
            return res.status(400).json({
                success: false,
                message: "contentId, seasonId or episodeId are required"
            });
        }

        const profile = await Profile.findOne({
            _id: profileId,
            user_id: user._id
        });

        if (!profile) {
            return res.status(403).json({
                success: false,
                message: "Invalid profile"
            });
        }


        const episode = await Episode.findOne({
            _id: episodeId,
            season_id: seasonId,
            content_id: contentId,
            status: "PUBLISHED"
        });

        if (!episode) {
            return res.status(404).json({
                success: false,
                message: "Episode not found"
            });
        }

        const episodeVideo = await EpisodeVideo.findOne({
            episode_id: episodeId
        });

        if (!episodeVideo) {
            return res.status(404).json({
                success: false,
                message: "Episode video not available"
            });
        }

        if (!user.plan.downloads_allowed) {
            return res.status(404).json({
                success: true,
                message: "Download not allowed"
            });
        }

        const alreadyDownloaded = await Download.findOne({
            userId: user._id,
            profileId,
            contentId,
            seasonId,
            episodeId
        });

        if (alreadyDownloaded) {
            return res.status(200).json({
                success: true,
                message: "Episode already downloaded",
                videoUrl: episodeVideo.video_url
            });
        }

        await Download.create({
            userId: user._id,
            profileId,
            contentId,
            seasonId,
            episodeId,
            contentType: "EPISODE"
        });

        return res.json({
            success: true,
            message: "Episode download started",
            videoUrl: `${process.env.BASE_URL}${episodeVideo.video_url}`,
            episode: {
                id: episode._id,
                title: episode.title
            }
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.getAllDownload = async (req, res) => {
    try {
        const user = req.user;
        const profileId = req.profile_id;

        const profile = await Profile.findOne({
            _id: profileId,
            user_id: user._id
        });

        if (!profile) {
            return res.status(400).json({
                success: false,
                message: "Invalid profile"
            });
        }

        const downloads = await Download.find({
            userId: user._id,
            profileId
        })
            .select("_id contentId seasonId episodeId title poster_url createdAt")
            .populate({
                path: "contentId",
                select: "title poster_url"
            })
            .sort({ createdAt: -1 });

        const data = downloads.map(d => ({
            _id: d._id,
            contentId: d.contentId?._id,
            seasonId: d.seasonId,
            episodeId: d.episodeId,
            title: d.contentId?.title,
            poster_url: `${process.env.BASE_URL}${d.contentId?.poster_url}`,
            downloadedAt: d.createdAt.toISOString().split("T")[0]
        }));

        return res.status(200).json({
            success: true,
            message: "Downloaded Contents",
            total: data.length,
            data
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        })
    }
}

exports.deleteDownload = async (req, res) => {
    try {
        const user = req.user;
        const profileId = req.profile_id;
        const { downloadContentId } = req.body;

        if (!downloadContentId) {
            return res.status(400).json({
                success: false,
                message: "downloadContentId is required"
            });
        }

        const downloadContent = await Download.findOne({
            userId: user._id,
            profileId: profileId,
            _id: downloadContentId
        });

        if (!downloadContent) {
            return res.status(404).json({
                success: false,
                message: "Downloaded content not found"
            });
        }

        await Download.deleteOne({
            _id: downloadContent._id
        });

        return res.json({
            success: true,
            message: "Downloaded content removed successfully"
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.downloadSeason = async (req, res) => {
    try {
        const user = req.user;
        const profileId = req.profile_id;
        const { contentId, seasonId } = req.body;

        if (!contentId || !seasonId) {
            return res.status(400).json({
                success: false,
                message: "contentId and seasonId are required"
            });
        }

        // CHECK SEASON
        const season = await Season.findOne({
            _id: seasonId,
            content_id: contentId
        });

        if (!season) {
            return res.status(404).json({
                success: false,
                message: "Season not found"
            });
        }

        // GET ALL EPISODES
        const episodes = await Episode.find({
            season_id: seasonId,
            status: "PUBLISHED"
        });

        if (!episodes.length) {
            return res.status(404).json({
                success: false,
                message: "No episodes found"
            });
        }

        let downloadedCount = 0;
        let skippedCount = 0;

        // DOWNLOAD EACH EPISODE kese
        for (const episode of episodes) {

            // check episode video exists (any language / default)
            const episodeVideo = await EpisodeVideo.findOne({
                episode_id: episode._id
            });

            if (!episodeVideo) {
                skippedCount++;
                continue;
            }


            // already downloaded
            const alreadyDownloaded = await Download.findOne({
                userId: user._id,
                profileId,
                contentId,
                episodeId: episode._id
            });

            if (alreadyDownloaded) {
                skippedCount++;
                continue;
            }

            // create download record
            await Download.create({
                userId: user._id,
                profileId,
                contentId,
                seasonId,
                episodeId: episode._id,
                contentType: "EPISODE",
                status: "DOWNLOADED"
            });

            downloadedCount++;
        }

        // final respone dowloadSeasons 
        return res.json({
            success: true,
            message: "Season downloaded",
            seasonId,
            totalEpisodes: episodes.length,
            downloaded: downloadedCount,
            skipped: skippedCount
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
