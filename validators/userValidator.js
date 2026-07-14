const { body } = require("express-validator");

exports.registerValidation = [
    body("name")
        .trim()
        .notEmpty().withMessage("Name is required")
        .isString().withMessage("Name must be a string")
        .isLength({ min: 3 }).withMessage("Name must have 3 characters")
        .matches(/^[A-Za-z\s]+$/).withMessage("Name must contain only letters and spaces"),

    body("email")
        .trim()
        .notEmpty().withMessage("Email is required")
        .isEmail().withMessage("Valid email"),

    body("phone")
        .trim()
        .notEmpty().withMessage("Phone is required")
        .isNumeric("en-IN").withMessage("Valid phone number")
        .isLength({ min: 10, max: 10 }).withMessage("Phone must be 10 digits"),

    body("password")
        .notEmpty().withMessage("Password is required")
        .isLength({ min: 6 }).withMessage("Password min 6 characters")
];
