const Category = require("../models/Category");
const Language = require("../models/Language");
const Content = require("../models/Content");
const ContentVideo = require("../models/ContentVideo");
const Season = require("../models/Season");
const Episode = require("../models/Episode");
const ContentType = require("../models/ContentType");
const EpisodeVideo = require("../models/EpisodeVideo");
const mongoose = require("mongoose");
const Plan = require("../models/plan");
const UserApp = require("../models/UserApp");
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { sendOTP } = require("../services/mailService");
const Profile = require("../models/Profile");
const getVideoDuration = require("../services/getVideoDuration");
const Ads = require("../models/Ads");
const Watch = require("../models/Watch");
const Payment = require("../models/Payment");
const fs = require("fs");
const path = require("path");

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

function formatCategoryName(name) {
    return name
        .trim()
        .toLowerCase()
        .split(" ")
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
}

exports.register = async (req, res) => {
    try {
        const { name, email, phone, password, role } = req.body;

        if (!name || !email || !phone || !password) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        const userExists = await User.findOne({ $or: [{ email }, { phone }] });
        if (userExists) {
            return res.status(400).json({
                success: false,
                message: "User with this email or phone already exists"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        let profileImage = null;
        if (req.file) {
            profileImage = `/uploads/profileImage/${req.file.filename}`;
        }

        const user = await User.create({
            name,
            email,
            phone,
            role: role || "Admin",
            password: hashedPassword,
            profileImage
        });

        res.status(201).json({
            success: true,
            message: "User registered successfully",
            userId: user._id
        });

    } catch (err) {
        res.status(500).json({
            success: false,
            message: err.message
        })
    }
};

exports.login = async (req, res) => {
    try {
        const { email, phone, password } = req.body;

        if (!email && !phone) {
            return res.status(400).json({
                success: false,
                message: "Email or Phone is required"
            });
        }

        if (!password) {
            return res.status(400).json({
                success: false,
                message: "Password is required"
            });
        }

        const user = await User.findOne({
            $or: [{ email: email || null }, { phone: phone || null }]
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Invalid email or phone-number"
            });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid password"
            });
        }

        const token = jwt.sign(
            { id: user._id, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        res.json({
            success: true,
            message: "Login successfully",
            userId: user._id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            token: token
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

exports.changePassword = async (req, res) => {
    try {
        const { oldPassword, newPassword, confirmPassword } = req.body

        if (!oldPassword || !newPassword || !confirmPassword) {
            return res.status(400).json({
                success: false,
                message: "Please provide old password, new password, and confirm password",
            });
        }

        const userId = req.user.id;
        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }

        const isMatch = await bcrypt.compare(oldPassword, user.password);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: "old password is incorrect"
            });
        }

        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                success: false,
                message: "New password and confirm password do not match",
            });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);
        user.password = hashedPassword;

        await user.save();

        return res.status(200).json({
            success: true,
            message: "Password updated successfully",
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Error updating password",
            error: error.message
        });
    }
};

exports.getProfile = async (req, res) => {
    try {
        const userId = req.user.id;

        const user = await User.findById(userId).select("_id name email phone profileImage role");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            })
        }

        const formattedUser = {
            _id: user._id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            profileImage: `${process.env.BASE_URL}${user.profileImage}`,
            role: user.role
        };

        return res.status(200).json({
            success: true,
            message: "Profile fetched successfully",
            data: formattedUser
        })

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Error getting profile",
            error: error.message,
        });
    }
};

exports.updateProfile = async (req, res) => {
    try {
        const userId = req.user.id;
        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        const { name, email, phone } = req.body;
        // const profileImage = req.file?.path;

        if (email && email !== user.email) {
            const emailExists = await User.findOne({ email });
            if (emailExists) {
                return res.status(400).json({
                    success: false,
                    message: "Email already in use"
                });
            }
            user.email = email.trim();
        }

        if (phone && phone !== user.phone) {
            const phoneExists = await User.findOne({ phone });
            if (phoneExists) {
                return res.status(400).json({
                    success: false,
                    message: "Phone number already in use"
                });
            }
            user.phone = phone.trim();
        }

        if (name) {
            user.name = name.trim();
        }

        /* ---------- PROFILE IMAGE (AUTO DELETE OLD) ---------- */
        if (req.file) {

            //  OLD IMAGE DELETE
            if (user.profileImage) {
                const oldImagePath = path.join(
                    process.cwd(),          // project root
                    user.profileImage       // /uploads/profileImage/xxx.png
                );

                if (fs.existsSync(oldImagePath)) {
                    fs.unlinkSync(oldImagePath);
                }
            }

            //  SAVE NEW IMAGE
            user.profileImage = `/uploads/profileImage/${req.file.filename}`;
        }
        await user.save();

        return res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            data: {
                _id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone
            }
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Error updating profile",
            error: error.message
        })
    }
};

exports.sendOtp = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({ success: false, message: "Email required" });
        }

        const user = await User.findOne({ email: email });
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            })
        }

        const otp = await sendOTP(email);

        console.log(otp);

        user.otp = otp;
        user.otpExpiry = new Date(Date.now() + 5 * 60 * 1000); // 5 min
        await user.save();

        const token = jwt.sign(
            { userId: user._id, purpose: "otp_verify" },
            process.env.JWT_SECRET,
            { expiresIn: "5m" }
        );

        return res.status(200).json({
            success: true,
            message: "OTP sent successfully",
            token,
        })

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Error sending OTP",
            error: error.message
        });
    }
};

exports.verifyOtp = async (req, res) => {
    try {
        const { otp } = req.body;

        if (!otp) {
            return res.status(400).json({ success: false, message: "OTP required" });
        }

        // console.log(req.userId);

        const user = await User.findById(req.userId).select("+otp +otpExpiry");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }

        // OTP expiry check first (security best practice)
        if (!user.otpExpiry || user.otpExpiry < Date.now()) {
            return res.status(400).json({
                success: false,
                message: "OTP expired",
            });
        }

        // OTP match check
        if (user.otp !== otp) {
            return res.status(400).json({
                success: false,
                message: "Invalid OTP",
            });
        }


        //  RESET TOKEN
        const resetToken = jwt.sign(
            { userId: user._id, purpose: "reset_password" },
            process.env.JWT_SECRET,
            { expiresIn: "5m" }
        );

        user.otp = undefined;
        user.otpExpiry = undefined;
        await user.save();

        return res.status(200).json({
            success: true,
            message: "OTP verified successfull",
            resetToken
        });

    } catch (error) {
        console.error("verifyOtp error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    };

};

exports.resetPassword = async (req, res) => {
    try {
        const { newPassword, confirmPassword } = req.body;

        // 1 Validation
        if (!newPassword || !confirmPassword) {
            return res.status(400).json({
                success: false,
                message: "New password and confirm password are required"
            });
        }

        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                success: false,
                message: "Passwords do not match"
            });
        }

        //  Find user (req.userId from token)
        const user = await User.findById(req.userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        //  Hash password
        const hashedPassword = await bcrypt.hash(newPassword, 10);

        //  Update password
        user.password = hashedPassword;

        // (Optional but recommended) clear otp fields
        user.otp = null;
        user.otpExpiry = null;

        await user.save();

        return res.status(200).json({
            success: true,
            message: "Password reset successfully"
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Error setting new password",
            error: error.message
        });
    }
};

exports.createCategory = async (req, res) => {
    try {
        const { name, parent_id } = req.body;

        if (!name) {
            return res.status(400).json({
                success: false,
                message: "Category name is required"
            });
        }

        const formattedName = formatCategoryName(name);

        let parentCategory = null;

        //  If SUB category
        if (parent_id) {
            parentCategory = await Category.findById(parent_id);

            if (!parentCategory || parentCategory.parent_id !== null) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid parent category"
                });
            }

            if (parentCategory.status !== "ACTIVE") {
                return res.status(400).json({
                    success: false,
                    message: "Parent category is inactive"
                });
            }
        }

        //  Duplicate check (same parent)
        const exists = await Category.findOne({
            name: formattedName,
            parent_id: parent_id || null
        });

        if (exists) {
            return res.status(400).json({
                success: false,
                message: "Category already exists under this parent"
            });
        }

        const newCategory = await Category.create({
            name: formattedName,
            parent_id: parent_id || null
        });

        return res.status(201).json({
            success: true,
            message: parent_id ? "Sub category created" : "Main category created",
            data: newCategory
        });

    } catch (err) {
        res.status(500).json({
            success: false,
            message: err.message
        });
    }
};


exports.getAllCategory = async (req, res) => {
    try {
        const categories = await Category.find({ parent_id: null }).sort({ createdAt: -1 }).select({ name: 1, _id: 1, status: 1 });

        return res.status(200).json({
            success: true,
            count: categories.length,
            message: "Fetching list of main categories",
            data: categories,
        })

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        })
    }
};

exports.getAllSubCategory = async (req, res) => {
    try {
        const { categoryId } = req.body;

        if (!categoryId) {
            return res.status(400).json({
                success: false,
                message: "categoryId is required"
            });
        }

        if (!mongoose.Types.ObjectId.isValid(categoryId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid categoryId"
            });
        }

        const categories = await Category.find({ parent_id: categoryId })
            .sort({ createdAt: -1 })
            .select("_id name status")
            .lean(); // faster & plain JS objects

        return res.status(200).json({
            success: true,
            count: categories.length,
            message: "Fetching list of sub categories",
            data: categories
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.updateCategory = async (req, res) => {
    try {
        const { categoryId, name, status } = req.body;

        if (!categoryId || !name) {
            return res.status(400).json({
                success: false,
                message: "Category ID and name are required",
            });
        }

        const formattedName = formatCategoryName(name);

        const category = await Category.findById(categoryId);
        if (!category) {
            return res.status(404).json({
                success: false,
                message: "Category not found",
            });
        }

        //  CASE-INSENSITIVE duplicate check
        const existingCategory = await Category.findOne({
            name: formattedName,
            parent_id: category.parent_id,
            _id: { $ne: categoryId }
        });

        if (existingCategory) {
            return res.status(400).json({
                success: false,
                message: "Category name already exists",
            });
        }

        category.name = formattedName;
        category.status = status;
        await category.save();

        return res.status(200).json({
            success: true,
            message: "Category updated successfully",
            data: category,
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.deleteCategory = async (req, res) => {
    try {

        const { categoryId } = req.body;
        if (!categoryId) {
            return res.status(400).json({
                success: false,
                message: "Category ID is required",
            });
        }

        const category = await Category.findById(categoryId);
        if (!category) {
            return res.status(404).json({
                success: false,
                message: "Category not found",
            });
        }

        await Category.deleteOne({ _id: categoryId });

        return res.status(200).json({
            success: true,
            message: "Category deleted successfully",
        });

    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.getAllCategoryMain = async (req, res) => {
    try {
        const categories = await Category.find({ parent_id: null, status: "ACTIVE" }).sort({ createdAt: -1 }).select({ name: 1, _id: 1, status: 1 });

        return res.status(200).json({
            success: true,
            count: categories.length,
            message: "Fetching list of main categories",
            data: categories,
        })

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        })
    }
};

exports.getAllSubCategoryMain = async (req, res) => {
    try {
        const { categoryId } = req.body;

        if (!categoryId) {
            return res.status(400).json({
                success: false,
                message: "categoryId is required"
            });
        }

        if (!mongoose.Types.ObjectId.isValid(categoryId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid categoryId"
            });
        }

        const categories = await Category.find({ parent_id: categoryId, status: "ACTIVE" })
            .sort({ createdAt: -1 })
            .select("_id name status")
            .lean(); // faster & plain JS objects

        return res.status(200).json({
            success: true,
            count: categories.length,
            message: "Fetching list of sub categories",
            data: categories
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

//__________________Language_________________

exports.createLanguage = async (req, res) => {
    try {
        const { name, code } = req.body;

        if (!name || !code) {
            return res.status(400).json({
                success: false,
                message: "Language name and code are required",
            });
        }

        // Duplicate check (name or code)
        const existingLanguage = await Language.findOne({
            $or: [{ name }, { code }],
        });

        if (existingLanguage) {
            return res.status(400).json({
                success: false,
                message: "Language already exists",
            });
        }

        const language = await Language.create({
            name,
            code,
        });

        return res.status(201).json({
            success: true,
            message: "Language created successfully",
            data: language,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

exports.getAllLanguages = async (req, res) => {
    try {
        const languages = await Language.find()
            .sort({ createdAt: -1 })
            .select({ name: 1, code: 1, status: 1 });

        return res.status(200).json({
            success: true,
            count: languages.length,
            data: languages,
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

exports.updateLanguage = async (req, res) => {
    try {
        const { languageId, name, code } = req.body;

        if (!languageId) {
            return res.status(400).json({
                success: false,
                message: "Language ID is required",
            });
        }

        const language = await Language.findById(languageId);
        if (!language) {
            return res.status(404).json({
                success: false,
                message: "Language not found",
            });
        }

        // Duplicate check (excluding current language)
        if (name || code) {
            const existingLanguage = await Language.findOne({
                _id: { $ne: languageId },
                $or: [
                    name ? { name } : {},
                    code ? { code } : {},
                ],
            });

            if (existingLanguage) {
                return res.status(400).json({
                    success: false,
                    message: "Language name or code already exists",
                });
            }
        }

        if (name) language.name = name;
        if (code) language.code = code;

        await language.save();

        // final response
        return res.status(200).json({
            success: true,
            message: "Language updated successfully",
            data: language,
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

exports.changeLanguageStatus = async (req, res) => {
    try {
        const { languageId } = req.body;

        if (!languageId) {
            return res.status(400).json({
                success: false,
                message: "Language ID is required",
            });
        }

        const language = await Language.findById(languageId);
        if (!language) {
            return res.status(404).json({
                success: false,
                message: "Language not found",
            });
        }

        language.status = language.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
        await language.save();

        return res.status(200).json({
            success: true,
            message: `Language status updated to ${language.status}`,
            data: language
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

exports.deleteLanguage = async (req, res) => {
    try {
        const { languageId } = req.body;

        if (!languageId) {
            return res.status(400).json({
                success: false,
                message: "Language ID is required",
            });
        }

        const language = await Language.findById(languageId);
        if (!language) {
            return res.status(404).json({
                success: false,
                message: "Language not found",
            });
        }

        await language.deleteOne({ _id: languageId });

        return res.status(200).json({
            success: true,
            message: "Language deleted successfully",
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

//___________________MOVIES__________________

exports.createMovie = async (req, res) => {
    try {
        let {
            title,
            description,
            release_date,
            age_rating,
            is_premium,
            categories,      //  ye SUB categories hain
            main_category    //  ye PARENT category hai
        } = req.body;

        const type = "695f3731ded78361b7a79ea9";

        //  Required
        if (!title || !description || !release_date || !age_rating || !categories || !main_category) {
            return res.status(400).json({
                success: false,
                message: "title, description, release_date, age_rating, categories, main_category required"
            });
        }

        //  Title format
        title = title
            .trim()
            .toLowerCase()
            .split(/\s+/)
            .map(w => w.charAt(0).toUpperCase() + w.slice(1))
            .join(" ");

        //  Duplicate check
        const existingMovie = await Content.findOne({
            title: { $regex: `^${title}$`, $options: "i" },
            is_deleted: false
        });

        if (existingMovie) {
            return res.status(400).json({
                success: false,
                message: "Movie already exists"
            });
        }

        //  Parse categories (subCategories)
        if (typeof categories === "string") {
            categories = JSON.parse(categories);
        }

        if (!Array.isArray(categories) || !categories.length) {
            return res.status(400).json({
                success: false,
                message: "At least one sub-category required"
            });
        }

        //  ObjectId validation
        const allIds = [...categories, main_category];
        const invalid = allIds.find(id => !mongoose.Types.ObjectId.isValid(id));

        if (invalid) {
            return res.status(400).json({
                success: false,
                message: "Invalid id detected"
            });
        }

        //  MAIN CATEGORY (parent)
        const mainCat = await Category.findOne({
            _id: main_category,
            parent_id: null,
            status: "ACTIVE"
        });

        if (!mainCat) {
            return res.status(400).json({
                success: false,
                message: "Invalid main category"
            });
        }

        //  SUB CATEGORIES (child of main_category)
        const validSubs = await Category.find({
            _id: { $in: categories },
            parent_id: main_category,
            status: "ACTIVE"
        });

        if (validSubs.length !== categories.length) {
            return res.status(400).json({
                success: false,
                message: "Invalid sub-categories (must belong to main_category)"
            });
        }

        //  Boolean fix
        is_premium = is_premium === true || is_premium === "true";

        //  Poster
        const poster_url = req.file
            ? `/uploads/posters/movies/${req.file.filename}`
            : null;

        //  Create
        const movie = await Content.create({
            title,
            description,
            type,
            release_date,
            age_rating,
            is_premium,
            poster_url,
            categories,        //  subCategories
            main_category,     //  parent
            created_by: req.user.id,
            status: "DRAFT"
        });

        return res.status(201).json({
            success: true,
            message: "Movie created successfully",
            data: movie
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

// exports.createMovie = async (req, res) => {
//     try {
//         let {
//             title,
//             description,
//             type,
//             release_date,
//             age_rating,
//             is_premium,
//             categories
//         } = req.body;

//         if (!title || !description || !type || !age_rating) {
//             return res.status(400).json({
//                 success: false,
//                 message: "Required fields missing"
//             });
//         }

//         title = title
//             .toLowerCase()
//             .trim()
//             .split(/\s+/)
//             .map(w => w.charAt(0).toUpperCase() + w.slice(1))
//             .join(" ");

//         const existingMovie = await Content.findOne({
//             title: { $regex: `^${title}$`, $options: "i" }
//         });

//         if (existingMovie) {
//             return res.status(400).json({
//                 success: false,
//                 message: "This movie title already exists"
//             });
//         }

//         // categories string → array
//         if (categories && typeof categories === "string") {
//             categories = JSON.parse(categories);
//         }

//         if (!Array.isArray(categories) || categories.length === 0) {
//             return res.status(400).json({
//                 success: false,
//                 message: "At least one sub-category is required"
//             });
//         }

//         // ObjectId validation
//         for (const id of categories) {
//             if (!mongoose.Types.ObjectId.isValid(id)) {
//                 return res.status(400).json({
//                     success: false,
//                     message: "Invalid category id"
//                 });
//             }
//         }

//         // Only ACTIVE sub-categories allowed
//         const validCategories = await Category.find({
//             _id: { $in: categories },
//             status: "ACTIVE",
//             parent_id: { $ne: null }
//         });

//         if (validCategories.length !== categories.length) {
//             return res.status(400).json({
//                 success: false,
//                 message: "Only ACTIVE sub-categories allowed"
//             });
//         }

//         const validtype = await ContentType.findById(type)
//         if (!validtype) {
//             return res.status(400).json({
//                 success: false,
//                 message: "This type not allowed"
//             })
//         }

//         is_premium = is_premium === true || is_premium === "true";

//         const poster_url = req.file
//             ? `/uploads/posters/movies/${req.file.filename}`
//             : null;

//         const movie = await Content.create({
//             title,
//             description,
//             type,
//             release_date,
//             age_rating,
//             is_premium,
//             poster_url,
//             categories,
//             created_by: req.user.id,
//             status: "DRAFT"
//         });

//         return res.status(201).json({
//             success: true,
//             message: "Movie created (DRAFT)",
//             data: movie
//         });

//     } catch (err) {
//         return res.status(500).json({ success: false, message: err.message });
//     }
// };

exports.updateMovie = async (req, res) => {
    try {
        const { contentId } = req.body;

        let {
            title,
            description,
            release_date,
            age_rating,
            is_premium,
            categories,      //  subCategories
            main_category    //  parent
        } = req.body;

        const movie = await Content.findById(contentId);
        if (!movie || movie.is_deleted) {
            return res.status(404).json({
                success: false,
                message: "Movie not found"
            });
        }

        /* ---------- TITLE ---------- */
        if (title) {
            title = title
                .trim()
                .toLowerCase()
                .split(/\s+/)
                .map(w => w.charAt(0).toUpperCase() + w.slice(1))
                .join(" ");

            const existingMovie = await Content.findOne({
                _id: { $ne: contentId },
                title: { $regex: `^${title}$`, $options: "i" },
                is_deleted: false
            });

            if (existingMovie) {
                return res.status(400).json({
                    success: false,
                    message: "Movie title already exists"
                });
            }

            movie.title = title;
        }

        /* ---------- BASIC FIELDS ---------- */
        if (description) movie.description = description;
        if (release_date) movie.release_date = release_date;
        if (age_rating) movie.age_rating = age_rating;

        /* ---------- PREMIUM ---------- */
        if (is_premium !== undefined) {
            movie.is_premium = is_premium === true || is_premium === "true";
        }

        /* ---------- CATEGORY LOGIC ---------- */
        if (categories || main_category) {

            // parse
            if (typeof categories === "string") {
                categories = JSON.parse(categories);
            }

            // fallback (agar ek hi update ho)
            categories = categories || movie.categories;
            main_category = main_category || movie.main_category;

            // validate arrays
            if (!Array.isArray(categories) || !categories.length) {
                return res.status(400).json({
                    success: false,
                    message: "At least one sub-category required"
                });
            }

            // ObjectId check
            const allIds = [...categories, main_category];
            const invalid = allIds.find(id => !mongoose.Types.ObjectId.isValid(id));

            if (invalid) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid id detected"
                });
            }

            //  MAIN CATEGORY (parent)
            const mainCat = await Category.findOne({
                _id: main_category,
                parent_id: null,
                status: "ACTIVE"
            });

            if (!mainCat) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid main category"
                });
            }

            //  SUB CATEGORIES (child of main_category)
            const validSubs = await Category.find({
                _id: { $in: categories },
                parent_id: main_category,
                status: "ACTIVE"
            });

            if (validSubs.length !== categories.length) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid sub-categories (must belong to main_category)"
                });
            }

            movie.categories = categories;
            movie.main_category = main_category;
        }

        /* ---------- POSTER ---------- */
        if (req.file) {
            movie.poster_url = `/uploads/posters/movies/${req.file.filename}`;
        }

        await movie.save();

        return res.status(200).json({
            success: true,
            message: "Movie updated successfully",
            data: movie
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

exports.addContentVideo = async (req, res) => {
    try {
        const { content_id, language_id, video_type } = req.body;

        if (!content_id || !language_id || !video_type || !req.file) {
            return res.status(400).json({
                success: false,
                message: "Required fields missing"
            });
        }

        if (!["TRAILER", "FULL"].includes(video_type)) {
            return res.status(400).json({
                success: false,
                message: "Invalid video_type"
            });
        }

        const content = await Content.findById(content_id).populate("type");
        if (!content) {
            return res.status(404).json({
                success: false,
                message: "Content not found"
            });
        }

        //  Series can never have FULL movie
        if (content.type.has_season && video_type === "FULL") {
            return res.status(400).json({
                success: false,
                message: "FULL video not allowed for series"
            });
        }

        const oldVideo = await ContentVideo.findOne({
            content_id,
            language_id,
            video_type
        });

        if (oldVideo) {
            // file delete
            if (oldVideo.video_url) {
                const oldPath = `.${oldVideo.video_url}`;
                if (fs.existsSync(oldPath)) {
                    fs.unlinkSync(oldPath);
                }
            }

            // DB delete
            await ContentVideo.deleteOne({ _id: oldVideo._id });
        }

        // Movie path
        const video_url = `/uploads/videos/movies/${req.file.filename}`;

        const videoPath = req.file.path;
        const videoDuration = await getVideoDuration(videoPath);

        await ContentVideo.create({
            content_id,
            language_id,
            duration: videoDuration,
            video_type,
            video_url
        });
        /* ---------- STATUS UPDATE (MOVIE) ---------- */
        if (!content.type.has_season) {
            const hasTrailer = await ContentVideo.exists({
                content_id,
                video_type: "TRAILER"
            });

            const hasFull = await ContentVideo.exists({
                content_id,
                video_type: "FULL"
            });

            if (hasTrailer && !hasFull) {
                content.status = "TRAILER_ONLY";
            }

            if (hasTrailer && hasFull) {
                content.status = "READY";
            }

            await content.save();
        }

        return res.status(201).json({
            success: true,
            message: oldVideo
                ? "Video replaced successfully"
                : "Video uploaded successfully"
        });

    } catch (err) {
        return res.status(500).json({ success: false, message: err.message });
    }
};

exports.publishMovie = async (req, res) => {
    try {
        const { content_id } = req.body;

        const content = await Content.findById(content_id);
        if (!content) {
            return res.status(404).json({
                success: false,
                message: "Movie not found"
            });
        }

        if (content.status === "TRAILER_ONLY") {
            content.status = "UPCOMING";
        }
        else if (content.status === "READY") {
            content.status = "PUBLISHED";
        }
        else {
            return res.status(400).json({
                success: false,
                message: "Movie is not ready to publish or trailer has not been uploaded yet."
            });
        }

        await content.save();

        return res.status(200).json({
            success: true,
            message: `Movie published as ${content.status}`
        });

    } catch (err) {
        return res.status(500).json({ success: false, message: err.message });
    }
};

exports.deleteMovie = async (req, res) => {
    try {
        const { movieId } = req.body;

        const content = await Content.findById(movieId);
        if (!content) {
            return res.status(404).json({
                success: false,
                message: "Movie not found"
            });
        }

        // soft delete
        content.is_deleted = true;
        content.deletedAt = new Date()
        await content.save();

        return res.status(200).json({
            success: true,
            message: "Movie moved to trash"
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

// web -series

exports.createSeries = async (req, res) => {
    try {
        let {
            title,
            description,
            release_date,
            age_rating,
            is_premium,
            categories,      //  SUB categories
            main_category    //  PARENT category
        } = req.body;

        // 👇 FIXED TYPE (Web Series ID)
        const type = "695f3716ded78361b7a79ea6";

        //  Required validation
        if (!title || !description || !release_date || !age_rating || !categories || !main_category || !is_premium) {
            return res.status(400).json({
                success: false,
                message: "title, description, release_date, is_premium, age_rating, categories, main_category required"
            });
        }

        //  Title format
        title = title
            .trim()
            .toLowerCase()
            .split(/\s+/)
            .map(w => w.charAt(0).toUpperCase() + w.slice(1))
            .join(" ");

        //  Duplicate check
        const existingSeries = await Content.findOne({
            title: { $regex: `^${title}$`, $options: "i" },
            is_deleted: { $ne: true },
            type
        });

        if (existingSeries) {
            return res.status(400).json({
                success: false,
                message: "Series already exists"
            });
        }

        //  Parse categories
        if (typeof categories === "string") {
            categories = JSON.parse(categories);
        }

        if (!Array.isArray(categories) || !categories.length) {
            return res.status(400).json({
                success: false,
                message: "At least one sub-category required"
            });
        }

        //  ObjectId validation
        const allIds = [...categories, main_category];
        const invalid = allIds.find(id => !mongoose.Types.ObjectId.isValid(id));

        if (invalid) {
            return res.status(400).json({
                success: false,
                message: "Invalid id detected"
            });
        }

        //  MAIN CATEGORY (parent)
        const mainCat = await Category.findOne({
            _id: main_category,
            parent_id: null,
            status: "ACTIVE"
        });

        if (!mainCat) {
            return res.status(400).json({
                success: false,
                message: "Invalid main category"
            });
        }

        //  SUB CATEGORIES (child of main_category)
        const validSubs = await Category.find({
            _id: { $in: categories },
            parent_id: main_category,
            status: "ACTIVE"
        });

        if (validSubs.length !== categories.length) {
            return res.status(400).json({
                success: false,
                message: "Invalid sub-categories (must belong to main_category)"
            });
        }

        //  Boolean fix
        is_premium = is_premium === true || is_premium === "true";

        //  Poster upload
        const poster_url = req.file
            ? `/uploads/posters/series/${req.file.filename}`
            : null;

        //  Create Series
        const series = await Content.create({
            title,
            description,
            type,              //  FIXED
            release_date,
            age_rating,
            is_premium,
            poster_url,
            categories,        //  sub
            main_category,     //  parent
            created_by: req.user.id,
            status: "DRAFT"
        });

        return res.status(201).json({
            success: true,
            message: "Series created successfully",
            data: series
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

exports.updateSeries = async (req, res) => {
    try {
        let {
            contentId,
            title,
            description,
            release_date,
            age_rating,
            is_premium,
            categories,
            main_category
        } = req.body;

        const type = "695f3716ded78361b7a79ea6";

        const series = await Content.findById(contentId);
        if (!series) {
            return res.status(404).json({ success: false, message: "Series not found" });
        }

        //  Title update + duplicate check
        if (title) {
            title = title.trim().toLowerCase().split(/\s+/)
                .map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");

            const exists = await Content.findOne({
                _id: { $ne: contentId },
                title: { $regex: `^${title}$`, $options: "i" },
                is_deleted: { $ne: true },
                type
            });

            if (exists) {
                return res.status(400).json({
                    success: false,
                    message: "Series with this title already exists"
                });
            }

            series.title = title;
        }

        if (description) series.description = description;
        if (release_date) series.release_date = release_date;
        if (age_rating) series.age_rating = age_rating;

        if (is_premium !== undefined) {
            series.is_premium = is_premium === true || is_premium === "true";
        }

        //  Categories update
        if (categories) {

            if (typeof categories === "string") {
                categories = JSON.parse(categories);
            }

            if (!Array.isArray(categories) || !categories.length) {
                return res.status(400).json({
                    success: false,
                    message: "At least one sub-category required"
                });
            }

            const allIds = [...categories, main_category];
            const invalid = allIds.find(id => !mongoose.Types.ObjectId.isValid(id));

            if (invalid) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid id detected"
                });
            }

            const validSubs = await Category.find({
                _id: { $in: categories },
                parent_id: main_category,
                status: "ACTIVE"
            });

            if (validSubs.length !== categories.length) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid sub-categories"
                });
            }

            series.categories = categories;
        }

        if (main_category) {
            const mainCat = await Category.findOne({
                _id: main_category,
                parent_id: null,
                status: "ACTIVE"
            });

            if (!mainCat) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid main category"
                });
            }

            series.main_category = main_category;
        }

        //  Poster update
        if (req.file) {
            series.poster_url = `/uploads/posters/series/${req.file.filename}`;
        }

        await series.save();

        res.json({
            success: true,
            message: "Series updated successfully",
            data: series
        });

    } catch (err) {
        if (err.code === 11000) {
            return res.status(400).json({
                success: false,
                message: "Duplicate title error"
            });
        }

        res.status(500).json({ success: false, message: err.message });
    }
};

exports.uploadSeriesTrailer = async (req, res) => {
    try {
        const { content_id, language_id, duration } = req.body;

        // if (req.file)
        //     console.log(req.body)
        // else
        //     console.log("false")

        if (!content_id || !language_id || !duration || !req.file) {
            return res.status(400).json({
                success: false,
                message: "Required fields missing"
            });
        }

        const series = await Content.findById(content_id);
        if (!series) {
            return res.status(404).json({ success: false, message: "Series not found" });
        }

        await ContentVideo.create({
            content_id,
            language_id,
            duration,
            video_type: "TRAILER",
            video_url: `/uploads/videos/series/trailers/${req.file.filename}`
        });

        if (series.status === "DRAFT") {
            series.status = "UPCOMING";
            await series.save();
        }

        res.status(201).json({
            success: true,
            message: "Trailer uploaded, series marked UPCOMING"
        });

    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

exports.createSeason = async (req, res) => {
    try {
        const { content_id, season_number, title } = req.body;

        if (!content_id || !season_number) {
            return res.status(400).json({
                success: false,
                message: "content_id and season_number required"
            });
        }

        const series = await Content.findById(content_id).populate("type");

        if (!series || !series.type.has_season) {
            return res.status(400).json({
                success: false,
                message: "Content is not a series"
            });
        }

        const exists = await Season.findOne({ content_id, season_number, is_deleted: { $ne: true } });
        if (exists) {
            return res.status(400).json({
                success: false,
                message: "Season already exists"
            });
        }

        const season = await Season.create({
            content_id,
            season_number,
            title,
            status: "DRAFT"
        });

        res.status(201).json({
            success: true,
            message: "Season created",
            data: season
        });

    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
};

exports.updateSeason = async (req, res) => {
    try {
        const { season_id, season_number, title } = req.body;

        const season = await Season.findById(season_id);
        if (!season) {
            return res.status(404).json({ message: "Season not found" });
        }

        // duplicate season number check
        if (season_number) {
            const exists = await Season.findOne({
                _id: { $ne: season_id },
                content_id: season.content_id,
                is_deleted: { $ne: true },
                season_number
            });

            if (exists) {
                return res.status(400).json({
                    message: "Season number already exists"
                });
            }

            season.season_number = season_number;
        }

        if (title) season.title = title;

        await season.save();

        res.json({
            success: true,
            message: "Season updated successfully",
            data: season
        });

    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.createEpisode = async (req, res) => {
    try {
        const {
            content_id,
            season_id,
            episode_number,
            title,
            description
        } = req.body;

        if (!content_id || !season_id || !episode_number || !title) {
            return res.status(400).json({ message: "Required fields missing" });
        }

        const exists = await Episode.findOne({ season_id, episode_number });
        if (exists) {
            return res.status(400).json({
                message: "Episode number already exists"
            });
        }

        const episode = await Episode.create({
            content_id,
            season_id,
            episode_number,
            title: title.trim(),
            description,
            status: "DRAFT"
        });

        return res.status(201).json({
            success: true,
            message: "Episode created (no video yet)",
            data: episode
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.updateEpisode = async (req, res) => {
    try {
        const {
            episode_id,
            episode_number,
            title,
            description
        } = req.body;

        const episode = await Episode.findById(episode_id);
        if (!episode) {
            return res.status(404).json({ message: "Episode not found" });
        }

        // duplicate episode number
        if (episode_number) {
            const exists = await Episode.findOne({
                _id: { $ne: episode_id },
                season_id: episode.season_id,
                episode_number
            });

            if (exists) {
                return res.status(400).json({
                    message: "Episode number already exists"
                });
            }

            episode.episode_number = episode_number;
        }

        if (title) episode.title = title.trim();
        if (description) episode.description = description;

        await episode.save();

        console.log(episode);

        res.json({
            success: true,
            message: "Episode updated successfully",
            data: episode
        });

    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.uploadEpisodeVideo = async (req, res) => {
    try {
        const { episode_id, language_id } = req.body;

        if (!episode_id || !language_id || !req.file) {
            return res.status(400).json({ message: "Required fields missing" });
        }

        const episode = await Episode.findById(episode_id);
        if (!episode) {
            return res.status(404).json({ message: "Episode not found" });
        }

        //  duplicate language block
        const exists = await EpisodeVideo.findOne({
            episode_id,
            language_id
        });

        if (exists) {
            return res.status(400).json({
                message: "Video already uploaded for this language"
            });
        }

        const videoPath = req.file.path;
        const videoDuration = await getVideoDuration(videoPath);

        await EpisodeVideo.create({
            episode_id,
            language_id,
            duration: videoDuration,
            video_url: `/uploads/videos/series/episodes/${req.file.filename}`
        });

        // episode ready after at least 1 video
        if (episode.status === "DRAFT") {
            episode.status = "READY";
            await episode.save();
        }

        return res.status(201).json({
            success: true,
            message: "Episode video uploaded successfully"
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.publishEpisode = async (req, res) => {
    try {
        const { episode_id } = req.body;

        const episode = await Episode.findById(episode_id);
        if (!episode) {
            return res.status(404).json({ message: "Episode not found" });
        }

        const videoCount = await EpisodeVideo.countDocuments({
            episode_id
        });

        if (videoCount === 0) {
            return res.status(400).json({
                message: "Upload at least one video first"
            });
        }

        episode.status = "PUBLISHED";
        await episode.save();

        // Auto season publish
        await Season.findByIdAndUpdate(episode.season_id, {
            status: "PUBLISHED"
        });

        // Auto series publish
        await Content.findByIdAndUpdate(episode.content_id, {
            status: "PUBLISHED"
        });

        return res.status(200).json({
            success: true,
            message: "Episode published successfully"
        });

    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.deleteSeries = async (req, res) => {
    try {
        const { content_id } = req.body;

        if (!content_id) {
            return res.status(400).json({
                success: false,
                message: "content_id required"
            });
        }

        const series = await Content.findById(content_id);
        if (!series || series.is_deleted) {
            return res.status(404).json({
                success: false,
                message: "Series not found"
            });
        }

        // soft delete series
        await Content.findByIdAndUpdate(content_id, {
            is_deleted: true,
            deletedAt: new Date()
        });

        // // soft delete seasons
        // await Season.updateMany(
        //     { content_id },
        //     { is_deleted: true, deletedAt: new Date() }
        // );

        // // soft delete episodes
        // await Episode.updateMany(
        //     { content_id },
        //     { is_deleted: true, deletedAt: new Date() }
        // );

        // // soft delete videos
        // await EpisodeVideo.updateMany(
        //     { content_id },
        //     { is_deleted: true, deletedAt: new Date() }
        // );

        // await ContentVideo.updateMany(
        //     { content_id },
        //     { is_deleted: true, deletedAt: new Date() }
        // );

        return res.status(200).json({
            success: true,
            message: "Series has been deleted"
        });

    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};

exports.deleteSeason = async (req, res) => {
    try {
        const { season_id } = req.body;

        if (!season_id) {
            return res.status(400).json({ message: "season_id required" });
        }

        const season = await Season.findById(season_id);
        if (!season || season.is_deleted) {
            return res.status(404).json({ message: "Season not found" });
        }

        await Season.findByIdAndUpdate(season_id, {
            is_deleted: true,
            deletedAt: new Date()
        });

        await Episode.updateMany(
            { season_id },
            { is_deleted: true, deletedAt: new Date() }
        );

        await EpisodeVideo.updateMany(
            { season_id },
            { is_deleted: true, deletedAt: new Date() }
        );

        return res.status(200).json({
            success: true,
            message: "Season has been deleted"
        });

    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};

exports.deleteEpisode = async (req, res) => {
    try {
        const { episode_id } = req.body;

        if (!episode_id) {
            return res.status(400).json({ message: "episode_id required" });
        }

        const episode = await Episode.findById(episode_id);
        if (!episode || episode.is_deleted) {
            return res.status(404).json({ message: "Episode not found" });
        }

        await Episode.findByIdAndUpdate(episode_id, {
            is_deleted: true,
            deletedAt: new Date()
        });

        await EpisodeVideo.updateMany(
            { episode_id },
            { is_deleted: true, deletedAt: new Date() }
        );

        return res.status(200).json({
            success: true,
            message: "Episode has been deleted"
        });

    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};

//________________Get Web series Content________________________

exports.updateContentStatus = async (req, res) => {
    try {

        const { content_id, status } = req.body;

        const allowedStatus = ["DRAFT", "TRAILER_ONLY", "UPCOMING", "READY", "PUBLISHED"];

        //  Validate status
        if (!status || !allowedStatus.includes(status)) {
            return res.status(400).json({
                success: false,
                message: `Invalid status: only allowed ${allowedStatus}`
            });
        }

        const content = await Content.findById(content_id);


        if (!content) {
            return res.status(404).json({
                success: false,
                message: "Content not found"
            });
        }

        //  Update status
        content.status = status;

        await content.save();

        res.json({
            success: true,
            message: "Status updated successfully",
            data: content
        });

    } catch (err) {
        res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

exports.allWebSeries = async (req, res) => {
    try {
        const seriesType = await ContentType.find({
            has_season: true
        }).select("_id");

        const seriesTypeIds = seriesType.map(t => t._id);

        const series = await Content.find({
            type: { $in: seriesTypeIds },
            is_deleted: { $ne: true }
        })
            .select("_id title type status is_premium release_date created_by poster_url")
            .populate("categories", "name")
            .populate("main_category", "name")
            .sort({ createdAt: -1 })
            .lean();

        const formattedSeries = series.map(s => ({
            _id: s._id,
            title: s.title,
            status: s.status,
            categories: s.categories?.length
                ? s.categories.map(cat => cat.name)
                : [],

            //  MAIN CATEGORY (single name)
            main_category: s.main_category?.length
                ? s.main_category.map(cat => cat.name)
                : [],

            is_premium: s.is_premium,
            release_date: s.release_date
                ? s.release_date.toISOString().split("T")[0]
                : null,
            poster_url: s.poster_url
                ? `${process.env.BASE_URL}${s.poster_url}`
                : null
        }));

        // final response
        return res.status(200).json({
            success: true,
            count: formattedSeries.length,
            data: formattedSeries
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.webSeriesDetails = async (req, res) => {
    try {
        const { webSeriesId } = req.body;
        if (!webSeriesId) {
            return res.status(400).json({
                success: false,
                message: "webSeriesId is required"
            });
        }

        const webSeries = await Content.findById(webSeriesId).select(
            "_id title description poster_url categories status release_date created_by is_premium"
        ).populate("categories", "_id name")

        if (!webSeries) {
            return res.status(404).json({
                success: false,
                message: "Web series not found"
            });
        }

        const series = {
            id: webSeries._id,
            title: webSeries.title,
            description: webSeries.description,
            release_date: webSeries.release_date,
            age_rating: webSeries.age_rating,
            status: webSeries.status,
            created_by: webSeries.created_by,
            categories: webSeries.categories.map(cat => cat.name),
            is_premium: webSeries.is_premium,
            poster: webSeries.poster_url
                ? `${process.env.BASE_URL}${webSeries.poster_url}`
                : null,
        }

        const trailers = await ContentVideo.find({
            content_id: webSeriesId,
            video_type: "TRAILER"
        })
            .select("_id video_url duration language_id")
            .populate("language_id", "name code");

        const Trailers = trailers.map(trailer => ({
            id: trailer._id,
            language: trailer.language_id.name,
            languageCode: trailer.language_id.code,
            video: trailer.video_url
                ? `${process.env.BASE_URL}${trailer.video_url}`
                : null,
            duration: trailer.duration

        }));

        return res.status(200).json({
            success: true,
            message: "Successfully fetch web-Series",
            series,
            Trailers
        })

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        })
    }
};

exports.getSeasonsBySeries = async (req, res) => {
    try {
        const { content_id } = req.body;

        if (!content_id) {
            return res.status(400).json({
                success: false,
                message: "content_id (web series id) is required"
            });
        }

        // Check web series exists
        const webSeries = await Content.findById(content_id).select(
            "_id title status"
        );


        if (!webSeries) {
            return res.status(404).json({
                success: false,
                message: "Web series not found"
            });
        }

        //  Fetch seasons
        const seasons = await Season.find({ content_id, is_deleted: { $ne: true } })
            .sort({ season_number: 1 })
            .select("_id season_number title status createdAt");

        //  Format seasons (DTO)
        const formattedSeasons = await Promise.all(
            seasons.map(async (season) => ({
                id: season._id,
                seasonNumber: season.season_number,
                title: season.title,
                status: season.status,
                episodeCount: await Episode.countDocuments({
                    season_id: season._id
                }),
                createdAt: season.createdAt
            }))
        );


        return res.status(200).json({
            success: true,
            message: "Seasons fetched successfully",
            count: seasons.length,
            seasons: formattedSeasons

        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.getEpisodesBySeason = async (req, res) => {
    try {
        const { season_id } = req.body;

        if (!season_id) {
            return res.status(400).json({
                success: false,
                message: "season_id is required"
            });
        }

        if (!mongoose.Types.ObjectId.isValid(season_id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid season_id"
            });
        }

        const season = await Season.findById(season_id)
            .select("_id");

        if (!season) {
            return res.status(404).json({
                success: false,
                message: "Season not found"
            });
        }

        const episodes = await Episode.find({ season_id, is_deleted: { $ne: true } })
            .sort({ episode_number: 1 })
            .select(
                "_id episode_number title description duration video_url status createdAt"
            );

        const formattedEpisodes = episodes.map(ep => ({
            id: ep._id,
            episodeNumber: ep.episode_number,
            title: ep.title,
            description: ep.description,
            duration: ep.duration,
            createdAt: ep.createdAt
        }));

        return res.status(200).json({
            success: true,
            message: "Episodes fetched successfully",
            episodesCount: formattedEpisodes.length,
            episodes: formattedEpisodes
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.getVideoEpisode = async (req, res) => {
    try {
        const { episodeId } = req.body;

        const videos = await EpisodeVideo.find({ episode_id: episodeId })
            .populate("language_id", "name");

        const formattedVideos = videos.map(video => ({
            _id: video._id,
            duration: video.duration,
            language: video.language_id,
            video_url: video.video_url
                ? `${process.env.BASE_URL}${video.video_url}`
                : null
        }));

        return res.status(200).json({
            success: true,
            message: "Fetching media player",
            count: formattedVideos.length,
            data: formattedVideos
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        })
    }
};

//________________Get Movie Content________________________

exports.getAllMovies = async (req, res) => {
    try {
        const movieType = await ContentType.find({
            has_season: false
        }).select("_id");

        const movieTypeIds = movieType.map(t => t._id);

        const movies = await Content.find({
            type: { $in: movieTypeIds },
            is_deleted: { $ne: true }
        })
            .select("_id title type status is_premium release_date created_by poster_url description")
            .populate("categories", "name")
            .populate("main_category", "name")
            .sort({ createdAt: -1 })
            .lean();

        const formattedMovies = movies.map(movie => ({
            _id: movie._id,
            title: movie.title,
            status: movie.status,
            is_premium: movie.is_premium,
            description: movie.description,

            categories: movie.categories?.map(cat => cat.name) || [],
            main_category: movie.main_category?.map(cat => cat.name) || [],

            release_date: movie.release_date
                ? movie.release_date.toISOString().split("T")[0]
                : null,
            poster_url: movie.poster_url
                ? `${process.env.BASE_URL}${movie.poster_url}`
                : null
        }));

        return res.status(200).json({
            success: true,
            message: "Successfully fetched all movies",
            count: formattedMovies.length,
            data: formattedMovies
        })

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        })
    }
};

exports.getMoviesById = async (req, res) => {
    try {
        const { movieId } = req.body;

        // movieId
        if (!movieId) {
            return res.status(400).json({
                success: false,
                message: "Movie ID is required"
            });
        }

        // fetch movie by movieId
        const movie = await Content.findById(movieId)
            .select("title description type release_date age_rating is_premium poster_url categories status")
            .populate("type", "name")
            .populate("categories", "name")
            .lean()

        if (!movie) {
            return res.status(404).json({
                success: false,
                message: "Movie not found"
            });
        }

        // final response 
        res.status(200).json({
            success: true,
            data: {
                ...movie,
                type: movie.type.name || null,
                release_date: movie.release_date
                    ? movie.release_date.toISOString().split("T")[0]
                    : null,
                categories: movie.categories.map(cat => cat.name),
                poster_url: movie.poster_url
                    ? `${process.env.BASE_URL}${movie.poster_url}`
                    : null
            }
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        })
    }
};

exports.getMediaSection = async (req, res) => {
    try {
        const { movieId } = req.body;

        const videos = await ContentVideo.find({
            content_id: movieId,
            video_type: "FULL"
        })
            .populate("language_id", "name code")
            .lean();

        const formattedVideos = videos.map(video => ({
            _id: video._id,
            video_type: video.video_type,
            duration: video.duration,
            language: video.language_id?.name || null,
            languageCode: video.language_id?.code || null,
            video_url: video.video_url
                ? `${process.env.BASE_URL}${video.video_url}`
                : null
        }));

        return res.status(200).json({
            success: true,
            message: "Fetching media player",
            count: formattedVideos.length,
            data: formattedVideos
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        })
    }
};

exports.getTrailer = async (req, res) => {
    try {
        const { movieId } = req.body;

        const videos = await ContentVideo.find({
            content_id: movieId,
            video_type: "TRAILER"
        })
            .populate("language_id", "name code")
            .lean();

        const formattedVideos = videos.map(video => ({
            _id: video._id,
            video_type: video.video_type,
            duration: video.duration,
            language: video.language_id?.name || null,
            languageCode: video.language_id?.code || null,
            video_url: video.video_url
                ? `${process.env.BASE_URL}${video.video_url}`
                : null
        }));

        return res.status(200).json({
            success: true,
            message: "Fetching all trailers",
            count: formattedVideos.length,
            data: formattedVideos
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        })
    }
};

//__________________________________________________________ 08-01-2025

exports.createContentType = async (req, res) => {
    try {
        const { name, code, has_season, has_episode } = req.body;

        if (!name || !code) {
            return res.status(400).json({
                success: false,
                message: "Name and code are required"
            });
        }

        const exists = await ContentType.findOne({
            $or: [
                { name: name.trim() },
                { code: code.toUpperCase() }
            ]
        });

        if (exists) {
            return res.status(400).json({
                success: false,
                message: "Content type already exists"
            });
        }

        const contentType = await ContentType.create({
            name: name.trim(),
            code: code.toUpperCase(),
            has_season: !!has_season,
            has_episode: !!has_episode
        });

        return res.status(201).json({
            success: true,
            message: "Content type created successfully",
            data: contentType
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.getAllContentTypes = async (req, res) => {
    try {
        const types = await ContentType.find()
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: types.length,
            data: types
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.updateContentType = async (req, res) => {
    try {
        const { contentTypeId, name, has_season, has_episode, status } = req.body;

        if (!contentTypeId) {
            return res.status(400).json({
                success: false,
                message: "ContentType ID is required"
            });
        }

        const contentType = await ContentType.findById(contentTypeId);
        if (!contentType) {
            return res.status(404).json({
                success: false,
                message: "ContentType not found"
            });
        }

        if (name) contentType.name = name.trim();
        if (typeof has_season === "boolean") contentType.has_season = has_season;
        if (typeof has_episode === "boolean") contentType.has_episode = has_episode;
        if (status) contentType.status = status;

        await contentType.save();

        return res.status(200).json({
            success: true,
            message: "Content type updated successfully",
            data: contentType
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.deleteContentType = async (req, res) => {
    try {
        const { contentTypeId } = req.body;

        if (!contentTypeId) {
            return res.status(400).json({
                success: false,
                message: "ContentType ID is required"
            });
        }

        const contentType = await ContentType.findById(contentTypeId);
        if (!contentType) {
            return res.status(404).json({
                success: false,
                message: "ContentType not found"
            });
        }

        contentType.status = "INACTIVE";
        await contentType.save();

        return res.status(200).json({
            success: true,
            message: "Content type disabled successfully"
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

//____________________________________________________Plans


exports.createPlan = async (req, res) => {
    try {
        const {
            code,
            price,
            duration_days,
            ads = true, // true or false
            ads_frequency = 0,
            max_profiles = 1,
            video_quality = "SD", // ["SD", "HD", "FHD", "4K"],
            downloads_allowed = false,
            is_active = true
        } = req.body;

        /* ================= CODE ================= */
        if (!code || typeof code !== "string" || !code.trim()) {
            return res.status(400).json({
                success: false,
                message: "Valid plan code is required"
            });
        }

        /* ================= PRICE ================= */
        if (typeof price !== "number" || price < 0) {
            return res.status(400).json({
                success: false,
                message: "Price must be a number >= 0"
            });
        }

        /* ================= DURATION ================= */
        if (typeof duration_days !== "number" || duration_days < 0) {
            return res.status(400).json({
                success: false,
                message: "duration_days must be a number >= 0"
            });
        }

        /* ================= ADS ================= */
        if (typeof ads !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "ads must be boolean"
            });
        }

        /* ================= ADS FREQUENCY ================= */
        if (
            typeof ads_frequency !== "number" ||
            ads_frequency < 0 ||
            ads_frequency > 6
        ) {
            return res.status(400).json({
                success: false,
                message: "ads_frequency must be between 0 and 6"
            });
        }

        if (ads === false && ads_frequency !== 0) {
            return res.status(400).json({
                success: false,
                message: "ads_frequency must be 0 when ads are disabled"
            });
        }

        if (duration_days === 0) {
            return res.status(400).json({
                success: false,
                message: "duration_days must be greater than 0"
            })
        }

        /* ================= MAX PROFILES ================= */
        if (
            typeof max_profiles !== "number" ||
            max_profiles < 1 ||
            max_profiles > 6
        ) {
            return res.status(400).json({
                success: false,
                message: "max_profiles must be between 1 and 6"
            });
        }

        /* ================= VIDEO QUALITY ================= */
        const allowedQualities = ["SD", "HD", "FHD", "4K"];
        if (!allowedQualities.includes(video_quality)) {
            return res.status(400).json({
                success: false,
                message: "video_quality must be SD, HD, FHD or 4K"
            });
        }

        /* ================= DOWNLOADS ================= */
        if (typeof downloads_allowed !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "downloads_allowed must be boolean"
            });
        }

        /* ================= ACTIVE ================= */
        if (typeof is_active !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "is_active must be boolean"
            });
        }

        /* ================= DUPLICATE CODE ================= */
        const existingPlan = await Plan.findOne({
            code: code.toUpperCase().trim()
        });

        if (existingPlan) {
            return res.status(409).json({
                success: false,
                message: "Plan code already exists"
            });
        }

        /* ================= CREATE ================= */
        const plan = await Plan.create({
            code: code.toUpperCase().trim(),
            price,
            duration_days,
            ads,
            ads_frequency,
            max_profiles,
            video_quality,
            downloads_allowed,
            is_active
        });

        // final response 
        return res.status(201).json({
            success: true,
            message: "Plan created successfully",
            data: plan
        });

    } catch (error) {
        console.error("Create Plan Error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

exports.getPlans = async (req, res) => {
    try {
        const plans = await Plan.find().select("code price duration_days is_active").sort({ price: 1 });

        return res.json({
            success: true,
            count: plans.length,
            data: plans
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.updatePlan = async (req, res) => {
    try {
        const { planId } = req.body;

        if (!planId) {
            return res.status(400).json({
                success: false,
                message: "Plan code is required"
            });
        }

        const plan = await Plan.findOne({ _id: planId });

        if (!plan) {
            return res.status(404).json({
                success: false,
                message: "Plan not found"
            });
        }

        // // 🔒 FREE plan protection
        // if (plan.code === "FREE") {
        //     if (req.body.price !== undefined || req.body.duration_days !== undefined) {
        //         return res.status(403).json({
        //             success: false,
        //             message: "FREE plan price or duration cannot be changed"
        //         });
        //     }
        // }

        const {
            code,
            price,
            duration_days,
            ads,
            ads_frequency,
            max_profiles,
            video_quality,
            downloads_allowed,
            is_active
        } = req.body;

        /* 🔒 FREE plan protection */
        if (plan.code === "FREE" && (price !== undefined || duration_days !== undefined)) {
            return res.status(403).json({
                success: false,
                message: "FREE plan price or duration cannot be changed"
            });
        }


        if (price) {
            if (typeof price !== "number" || price < 0) {
                return res.status(400).json({ success: false, message: "Invalid price" });
            }
            plan.price = price;
        }

        if (duration_days) {
            if (typeof duration_days !== "number" || duration_days < 0) {
                return res.status(400).json({ success: false, message: "Invalid duration_days" });
            }
            plan.duration_days = duration_days;
        }

        if (ads) {
            if (typeof ads !== "boolean") {
                return res.status(400).json({ success: false, message: "ads must be boolean" });
            }
            plan.ads = ads;
        }

        if (ads_frequency) {
            if (typeof ads_frequency !== "number" || ads_frequency < 0 || ads_frequency > 6) {
                return res.status(400).json({ success: false, message: "Invalid ads_frequency" });
            }
            plan.ads_frequency = ads_frequency;
        }

        if (plan.ads === false && plan.ads_frequency !== 0) {
            return res.status(400).json({
                success: false,
                message: "ads_frequency must be 0 when ads are disabled"
            });
        }

        if (max_profiles) {
            if (typeof max_profiles !== "number" || max_profiles < 1 || max_profiles > 6) {
                return res.status(400).json({ success: false, message: "Invalid max_profiles" });
            }
            plan.max_profiles = max_profiles;
        }

        if (video_quality) {
            const allowed = ["SD", "HD", "FHD", "4K"];
            if (!allowed.includes(video_quality)) {
                return res.status(400).json({ success: false, message: "Invalid video_quality" });
            }
            plan.video_quality = video_quality;
        }

        if (downloads_allowed) {
            if (typeof downloads_allowed !== "boolean") {
                return res.status(400).json({ success: false, message: "downloads_allowed must be boolean" });
            }
            plan.downloads_allowed = downloads_allowed;
        }

        if (is_active) {
            if (typeof is_active !== "boolean") {
                return res.status(400).json({ success: false, message: "is_active must be boolean" });
            }
            plan.is_active = is_active;
        }

        await plan.save();

        return res.status(200).json({
            success: true,
            message: "Plan updated successfully",
            data: plan
        });

    } catch (error) {
        console.error("Update Plan Error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
};

exports.getPlanById = async (req, res) => {
    try {
        const { code } = req.body;

        const plan = await Plan.findOne({ code });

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

exports.togglePlanStatus = async (req, res) => {
    try {
        const { code } = req.body;

        const plan = await Plan.findOne({ code });

        if (!plan) {
            return res.status(404).json({
                success: false,
                message: "Plan not found"
            });
        }

        plan.is_active = !plan.is_active;
        await plan.save();

        return res.json({
            success: true,
            is_active: plan.is_active
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.deletePlan = async (req, res) => {
    try {
        const { code } = req.body;

        const plan = await Plan.findOne({ code });

        if (!plan) {
            return res.status(404).json({
                success: false,
                message: "Plan not found"
            });
        }

        if (plan.code === "FREE") {
            return res.status(400).json({
                success: false,
                message: "FREE plan cannot be deleted"
            });
        }

        await plan.deleteOne();

        return res.json({
            success: true,
            message: "Plan deleted successfully"
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.getAllUsers = async (req, res) => {
    try {
        const users = await UserApp
            .find()
            .select("phone status plan plan_start_date plan_end_date createdAt")
            .populate("plan", "code")
            .sort({ createdAt: -1 })

        const userIds = users.map(u => u._id);

        const profiles = await Profile.find({
            user_id: { $in: userIds },
            is_primary: true
        })
            .select("user_id name avatar")
            .lean();

        const profileMap = {};
        profiles.forEach(p => {
            profileMap[p.user_id.toString()] = p;
        });

        const formattedUser = users.map(user => {
            const profile = profileMap[user._id.toString()];

            return {
                _id: user._id,
                phone: user.phone,
                status: user.status,

                //  PROFILE DATA
                name: profile?.name || "N/A",
                avatar: `${process.env.BASE_URL}${profile?.avatar}`,

                //  PLAN
                planCode: user.plan?.code || null,

                //  DATES
                startDate: user.plan_start_date
                    ? user.plan_start_date.toISOString().split("T")[0]
                    : "NULL",

                endDate: user.plan_end_date
                    ? user.plan_end_date.toISOString().split("T")[0]
                    : "NULL",

                createdAt: user?.createdAt
                    ? user.createdAt.toISOString().split("T")[0]
                    : null
            };
        });

        return res.status(200).json({
            success: true,
            message: "Successfully fetch all users",
            count: formattedUser.length,
            data: formattedUser
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.statusUser = async (req, res) => {
    try {
        const { userId } = req.body;

        //  Validation
        if (!userId) {
            return res.status(400).json({
                success: false,
                message: "userId is required"
            });
        }

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid userId"
            });
        }

        //  Find user
        const user = await UserApp.findById(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        //  Toggle status
        user.status = user.status === "Active" ? "InActive" : "Active";

        await user.save();

        //  Response
        return res.status(200).json({
            success: true,
            message: `User status changed to ${user.status}`,
            data: {
                userId: user._id,
                status: user.status
            }
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.getAllProfileUser = async (req, res) => {
    try {
        const { userId } = req.body;

        const user = await UserApp.findById(userId).select("_id");

        if (!user) {
            return res.status(400).json({
                success: false,
                message: "User not found"
            })
        }

        const profiles = await Profile.find({ user_id: userId })
            .select("_id name profile_type age is_visible is_primary is_selected avatar createdAt")
            .lean();

        const formattedProfiles = profiles.map((p) => ({
            ...p,
            avatar: p.avatar
                ? `${process.env.BASE_URL}${p.avatar}`
                : null,
            createdAt: p.createdAt
                ? p.createdAt.toISOString().split("T")[0]
                : null
        }));

        // final response 
        return res.status(200).json({
            success: true,
            count: formattedProfiles.length,
            data: formattedProfiles
        })

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        })
    }
}

exports.getUserById = async (req, res) => {
    try {
        const { userId } = req.body;

        const user = await UserApp
            .findById(userId)
            .select("phone status plan plan_start_date plan_end_date createdAt")
            .populate("plan", "code price duration_days")
            .lean();

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        const formattedUser = {
            _id: user._id,
            phone: user.phone,
            status: user.status,
            planCode: user.plan?.code || "FREE",
            planPrice: user.plan?.price || 0,
            planDurationDays: user.plan?.duration_days || 0,
            startDate: user.plan_start_date
                ? user.plan_start_date.toISOString().split("T")[0]
                : null,
            endDate: user.plan_end_date
                ? user.plan_end_date.toISOString().split("T")[0]
                : null,
            createdAt: user.createdAt.toISOString().split("T")[0]
        };

        return res.status(200).json({
            success: true,
            message: "User fetched successfully",
            data: formattedUser
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.viewUserPlanByUserId = async (req, res) => {
    try {
        const { userId } = req.body;

        const user = await UserApp
            .findById(userId)
            .select("phone status plan plan_start_date plan_end_date")
            .populate("plan")
            .lean();

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        // If user has no paid plan
        if (!user.plan) {
            return res.status(200).json({
                success: true,
                message: "User is on FREE plan",
                data: {
                    userId: user._id,
                    phone: user.phone,
                    planCode: "FREE",
                    price: 0,
                    duration_days: 0,
                    ads: true,
                    video_quality: "SD",
                    max_profiles: 1,
                    startDate: null,
                    endDate: null
                }
            });
        }

        // Paid plan
        const planData = {
            userId: user._id,
            phone: user.phone,
            planCode: user.plan.code,
            price: user.plan.price,
            duration_days: user.plan.duration_days,
            ads: user.plan.ads,
            ads_frequency: user.plan.ads_frequency,
            max_profiles: user.plan.max_profiles,
            video_quality: user.plan.video_quality,
            downloads_allowed: user.plan.downloads_allowed,
            startDate: user.plan_start_date
                ? user.plan_start_date.toISOString().split("T")[0]
                : null,
            endDate: user.plan_end_date
                ? user.plan_end_date.toISOString().split("T")[0]
                : null
        };

        return res.status(200).json({
            success: true,
            message: "User plan fetched successfully",
            data: planData
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

//______________________Ads

exports.createAd = async (req, res) => {
    try {
        const {
            code,
            title,
            is_skippable = false,
            skip_after_seconds = 0
        } = req.body;

        /* ---------- BASIC VALIDATION ---------- */

        if (!code || !code.trim()) {
            return res.status(400).json({
                success: false,
                message: "Ad code is required"
            });
        }

        if (!title || !title.trim()) {
            return res.status(400).json({
                success: false,
                message: "Title is required"
            });
        }

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Ad video file is required"
            });
        }

        /* ---------- FILE & DURATION ---------- */

        const videoPath = req.file.path;
        const duration = await getVideoDuration(videoPath);

        if (!duration || duration <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid video duration"
            });
        }

        /* ---------- SKIP LOGIC ---------- */

        if (is_skippable && skip_after_seconds <= 0) {
            return res.status(400).json({
                success: false,
                message: "skip_after_seconds must be greater than 0 for skippable ads"
            });
        }

        if (!is_skippable && skip_after_seconds > 0) {
            return res.status(400).json({
                success: false,
                message: "Non-skippable ads cannot have skip time"
            });
        }

        /* ---------- SAVE AD ---------- */

        const ad_url = `/uploads/videos/ads/${req.file.filename}`;

        const ad = await Ads.create({
            code: code.trim(),
            title: title.trim(),
            ad_url,
            duration_seconds: Math.floor(duration),
            is_skippable,
            skip_after_seconds: is_skippable ? skip_after_seconds : 0
        });

        // final response
        return res.status(201).json({
            success: true,
            message: "Ad created successfully",
            data: ad
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.getAllAds = async (req, res) => {
    try {
        const ads = await Ads.find()
            .select("code title ad_url is_skippable createdAt is_active")
            .sort({ code: 1 });

        const formattedAds = ads.map((ad) => ({
            id: ad._id,
            code: ad.code,
            title: ad.title,
            ad_url: `${process.env.BASE_URL}${ad.ad_url}`,
            is_skippable: ad.is_skippable,
            is_active: ad.is_active,
            createdAt: ad.createdAt.toISOString().split("T")[0]
        }));

        return res.json({
            success: true,
            count: formattedAds.length,
            message: "Ads fetching successfully",
            data: formattedAds
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
        });
    }
};

exports.getAdsById = async (req, res) => {
    try {
        const { adId } = req.body;

        const ad = await Ads.findById(adId);

        if (!ad) {
            return res.status(404).json({
                success: false,
                message: "Ad not found"
            });
        }

        const formattedAd = {
            ...ad._doc,
            ad_url: ad.ad_url
                ? `${process.env.BASE_URL}${ad.ad_url}`
                : null
        };

        return res.json({
            success: true,
            message: "Ad fetch successfully",
            data: formattedAd
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.updateAdById = async (req, res) => {
    try {

        const {
            adId,
            title,
            code,
            is_skippable,
            skip_after_seconds,
            is_active
        } = req.body;

        /* ---------- VALIDATION ---------- */

        if (!adId) {
            return res.status(400).json({
                success: false,
                message: "adId is required"
            });
        }

        /* ---------- FIND AD ---------- */

        const ad = await Ads.findById(adId);

        if (!ad) {
            return res.status(404).json({
                success: false,
                message: "Ad not found"
            });
        }

        /* ---------- UPDATE FIELDS ---------- */

        if (title?.trim()) {
            ad.title = title.trim();
        }

        if (code?.trim()) {

            const formattedCode = code.trim().toUpperCase();

            //  Duplicate check
            const existing = await Ads.findOne({
                code: formattedCode,
                _id: { $ne: adId }
            });

            if (existing) {
                return res.status(400).json({
                    success: false,
                    message: "Code already exists"
                });
            }

            ad.code = formattedCode;
        }



        if (typeof is_active === "boolean") {
            ad.is_active = is_active;
        }

        if (typeof is_skippable === "boolean") {
            ad.is_skippable = is_skippable;
        }

        /* ---------- SKIP LOGIC ---------- */

        console.log("hyy")
        if (is_skippable) {

            const skipSeconds = Number(skip_after_seconds);

            if (!skipSeconds || skipSeconds <= 0) {
                return res.status(400).json({
                    success: false,
                    message: "skip_after_seconds must be greater than 0"
                });
            }

            ad.skip_after_seconds = skipSeconds;

        } else {
            ad.skip_after_seconds = 0;
        }

        /* ---------- VIDEO UPDATE ---------- */

        if (req.file) {

            const videoPath = req.file.path;

            const duration = await getVideoDuration(videoPath);

            if (!duration || duration <= 0) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid video duration"
                });
            }

            ad.ad_url = `/uploads/videos/ads/${req.file.filename}`;
            ad.duration_seconds = Math.floor(duration);
        }

        /* ---------- SAVE ---------- */

        await ad.save();

        return res.status(200).json({
            success: true,
            message: "Ad updated successfully",
            data: ad
        });

    } catch (error) {

        console.error(error);

        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.deleteAdById = async (req, res) => {
    try {
        const { adId } = req.body;

        if (!adId) {
            return res.status(400).json({
                success: false,
                message: "adId is required"
            });
        }

        const ad = await Ads.findById(adId);
        if (!ad) {
            return res.status(404).json({
                success: false,
                message: "Ad not found"
            });
        }

        // Permanent delete
        await Ads.deleteOne({ _id: adId });

        return res.status(200).json({
            success: true,
            message: "Ad deleted successfully"
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
            error: error.message
        });
    }
};

exports.toggleAdStatus = async (req, res) => {
    try {
        const { adId } = req.body; // sirf adId chahiye

        if (!adId) {
            return res.status(400).json({
                success: false,
                message: "adId is required"
            });
        }

        const ad = await Ads.findById(adId);
        if (!ad) {
            return res.status(404).json({
                success: false,
                message: "Ad not found"
            });
        }

        // Auto toggle
        ad.is_active = !ad.is_active;
        await ad.save();

        return res.status(200).json({
            success: true,
            message: `Ad is now ${ad.status ? "Active" : "Inactive"}`,
            data: {
                id: ad._id,
                is_active: ad.is_active
            }
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
            error: error.message
        });
    }
};

//_________________________Analytics & Reports

exports.getUserGrowth = async (req, res) => {
    try {
        const growth = await UserApp.aggregate([
            {
                $group: {
                    _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
                    totalUsers: { $sum: 1 }
                }
            },
            { $sort: { _id: 1 } }
        ]);

        return res.status(200).json({
            success: true,
            data: growth
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

exports.getTopWatchedContent = async (req, res) => {
    try {
        const data = await Watch.aggregate([
            {
                $group: {
                    _id: "$content_id",
                    totalWatchTime: { $sum: "$watched_duration" }
                }
            },
            { $sort: { totalWatchTime: -1 } },
            { $limit: 10 }
        ]);

        const formatted = data.map(item => ({
            content_id: item._id,
            // total_watch_seconds: item.totalWatchTime,
            total_watch_time: formatDuration(item.totalWatchTime)
        }));

        return res.status(200).json({
            success: true,
            data: formatted
        })

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        })
    }
};

// exports.getRevenueReport = async (req, res) => {
//     try {
//         const revenue = await Payment.aggregate([
//             { $match: { status: "SUCCESS" } },
//             {
//                 $group: {
//                     _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
//                     totalRevenue: { $sum: "$amount" },
//                     totalTransactions: { $sum: 1 }
//                 }
//             },
//             { $sort: { _id: 1 } }
//         ]);

//         return res.status(200).json({
//             success: true,
//             message: "Total revenue monthly base",
//             data: revenue
//         });

//     } catch (err) {
//         return res.status(500).json({ success: false, message: err.message });
//     }
// };

exports.dashBoardData = async (req, res) => {
    try {
        //  Total Users
        const totalUsers = await UserApp.countDocuments();

        //  Total Watch Time
        const watchResult = await Watch.aggregate([
            {
                $group: {
                    _id: null,
                    totalSeconds: { $sum: "$watched_duration" }
                }
            }
        ]);

        const totalWatchSeconds = watchResult[0]?.totalSeconds || 0;

        //  Total Revenue
        const revenueResult = await Payment.aggregate([
            { $match: { status: "SUCCESS" } },
            {
                $group: {
                    _id: null,
                    totalRevenue: { $sum: "$amount" }
                }
            }
        ]);

        const totalRevenue = revenueResult[0]?.totalRevenue || 0;

        // Dashboard Response
        return res.status(200).json({
            success: true,
            data: {
                totalUsers,
                totalWatchTimeFormatted: formatDuration(totalWatchSeconds),
                totalRevenue: totalRevenue
            }
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};


// Trashing system

exports.getTrashMovies = async (req, res) => {
    try {
        const movies = await Content.find({ is_deleted: true })
            .select("_id title poster_url deletedAt")
            .sort({ deletedAt: -1 });

        const formattedMovies = movies.map((m) => ({
            id: m._id,
            title: m.title,
            poster: `${process.env.BASE_URL}${m.poster_url}`,
            deletedAt: m.deletedAt
                ? m.deletedAt.toISOString().split("T")[0]
                : null,
        }));

        return res.status(200).json({
            success: true,
            count: formattedMovies.length,
            data: formattedMovies
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

exports.restoreMovie = async (req, res) => {
    try {
        const { movieId } = req.body;

        if (!movieId) {
            return res.status(400).json({
                success: false,
                message: "movieId required"
            });
        }

        const movie = await Content.findOne({
            _id: movieId,
            is_deleted: true
        });

        if (!movie) {
            return res.status(404).json({
                success: false,
                message: "Movie not found in trash"
            });
        }

        movie.is_deleted = false;
        movie.deletedAt = null;
        await movie.save();

        return res.status(200).json({
            success: true,
            message: "Movie restored successfully"
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
};

exports.permanentDeleteMovie = async (req, res) => {
    try {
        const { movieId } = req.body;

        if (!movieId) {
            return res.status(400).json({
                success: false,
                message: "movieId required"
            });
        }

        const movie = await Content.findOne({
            _id: movieId,
            is_deleted: true
        });

        if (!movie) {
            return res.status(404).json({
                success: false,
                message: "Movie not found in trash"
            });
        }

        await Content.findByIdAndDelete(movieId);

        return res.status(200).json({
            success: true,
            message: "Movie permanently deleted"
        });

    } catch (err) {
        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
};
