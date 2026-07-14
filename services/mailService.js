const nodemailer = require("nodemailer");

// Create transporter once
const transporter = nodemailer.createTransport({
    service: "gmail", // or any service
    auth: {
        user: process.env.EMAIL_USER, // store email in .env
        pass: process.env.EMAIL_PASS, // store app password in .env
    },
    tls: {
        rejectUnauthorized: false
    }
});

// Function to generate 6-digit OTP
const generateOTP = () => Math.floor(100000 + Math.random() * 900000);

// Function to send OTP email
const sendOTP = async (toEmail) => {
    const otp = generateOTP();

    const mailOptions = {
        from: `"OTT Application" <${process.env.EMAIL_USER}>`,
        to: toEmail,
        subject: "Your OTP Code",
        text: `Your OTP is: ${otp}. It will expire in 5 minutes.`,
    };

    await transporter.sendMail(mailOptions);

    return otp; // return OTP so controller can store/verify it
};

module.exports = {
    sendOTP,
};
