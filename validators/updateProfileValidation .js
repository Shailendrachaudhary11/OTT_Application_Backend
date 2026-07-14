const { body } = require("express-validator");

exports.updateProfileValidation = [
    body("name")
        .optional()
        .trim()
        .isString().withMessage("Name must be a string")
        .isLength({ min: 3 }).withMessage("Name must have at least 3 characters")
        .matches(/^[A-Za-z\s]+$/).withMessage("Name must contain only letters and spaces"),

    body("email")
        .optional()
        .trim()
        .isEmail().withMessage("Provide a valid email"),

    body("phone")
        .optional()
        .trim()
        .isNumeric().withMessage("Provide a valid phone number")
        .isLength({ min: 10, max: 10 }).withMessage("Phone must be 10 digits")
];
