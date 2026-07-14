// for check roles like User or Guest 

const authorizeRoles = (...roles) => {
    return (req, res, next) => {

        if (!req.role) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }

        if (!roles.includes(req.role)) {
            return res.status(403).json({
                success: false,
                message: "Login First"
            });
        }

        next();
    };
};

module.exports = authorizeRoles;
