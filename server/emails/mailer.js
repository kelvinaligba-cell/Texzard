require("dotenv").config();

const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({

    service: "gmail",

    auth: {

        user: process.env.EMAIL_USER,

        pass: process.env.EMAIL_PASS

    },

    tls: {
        rejectUnauthorized: false
    }

});

async function sendVerificationEmail(email, code) {

    const mailOptions = {
        from: `"Texzard" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: 'Texzard Email Verification',
        html: `
            <div style="font-family:Arial;padding:20px">
                <h1 style="color:#39FF88">⚡ Texzard</h1>

                <p>Your verification code is:</p>

                <h2 style="font-size:36px;letter-spacing:5px">
                    ${code}
                </h2>

                <p>
                    This code expires in 5 minutes.
                </p>

                <p>
                    If you did not request this code, ignore this email.
                </p>
            </div>
        `
    };

try {
    const info = await transporter.sendMail(mailOptions);
    console.log("Email sent successfully:", info.response);
} catch (error) {
    console.error("Email error:", error);
    throw error;
}

}

module.exports = sendVerificationEmail;

console.log("Email:", process.env.EMAIL_USER);

console.log("Password loaded:", !!process.env.EMAIL_PASS);