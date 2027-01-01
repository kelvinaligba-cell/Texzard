
const { Resend } = require("resend");

const resend = new Resend(process.env.RESEND_API_KEY);

async function sendVerificationEmail(email, code) {
    try {
        const { data, error } = await resend.emails.send({
            from: "Texzard <onboarding@resend.dev>",
            to: email,
            subject: "Texzard Email Verification",

            html: `
                <div style="font-family:Arial;padding:20px">
                    <h1 style="color:#39FF88">⚡ Texzard</h1>

                    <p>Your verification code is:</p>

                    <h2 style="font-size:36px;letter-spacing:5px">
                        ${code}
                    </h2>

                    <p>This code expires in 5 minutes.</p>

                    <p>If you did not request this code, ignore this email.</p>
                </div>
            `
        });

        if (error) {
            throw new Error(error.message);
        }

        console.log("Texzard verification email sent:", data.id);

    } catch (error) {
        console.error("Email delivery failed:", error.message);
        throw error;
    }
}

module.exports = sendVerificationEmail;
