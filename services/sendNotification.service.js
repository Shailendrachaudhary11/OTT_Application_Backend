const Notification = require("../models/Notification");

/**
 * Send single notification
 * @param {Object} payload
 */
const sendNotification = async (payload) => {
    const {
        userId,
        profileId = null,
        title,
        message,
        type,
        referenceId = null,
        referenceType = null
    } = payload;

    if (!userId || !title || !message || !type) {
        throw new Error("Required fields missing for notification");
    }

    const notification = await Notification.create({
        userId,
        profileId, // null allowed (ACCOUNT / SYSTEM)
        title,
        message,
        type,
        reference: {
            referenceId,
            referenceType
        }
    });

    return notification;
};

module.exports = {
    sendNotification
};