const multerErrorHandler = (err, req, res, next) => {

    // Multer specific errors
    if (err instanceof Error) {
        return res.status(400).json({
            success: false,
            message: err.message || "File upload error"
        });
    }

    next();
};

module.exports = multerErrorHandler;
