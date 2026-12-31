
const verifyForm = document.getElementById("verifyForm");
const email = sessionStorage.getItem("texzard_verify_email");
const userEmail = document.getElementById("userEmail");
const message = document.getElementById("message");
const verifyButton = document.getElementById("verifyButton");
const codeInput = document.getElementById("verificationCode");

// Check whether an email was saved during registration
if (!email) {
    userEmail.textContent = "No registration email found.";
    verifyButton.disabled = true;
    message.textContent = "Please register first.";
} else {
    userEmail.textContent = email;
}

// Verify the email address
verifyForm.addEventListener("submit", async function(e) {
    e.preventDefault();

    const code = codeInput.value.trim();

    if (!/^\d{6}$/.test(code)) {
        message.textContent = "Please enter a valid 6-digit code.";
        return;
    }

    verifyButton.disabled = true;
    verifyButton.textContent = "Verifying...";
    message.textContent = "";

    try {
        const response = await fetch(
            "https://texzard-server.onrender.com/api/auth/verify",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email: email,
                    code: code
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            message.textContent = data.message || "Verification failed.";
            verifyButton.disabled = false;
            verifyButton.textContent = "Verify Email";
            return;
        }

        message.textContent = data.message;

        sessionStorage.removeItem("texzard_verify_email");

        setTimeout(() => {
            window.location.href = "login.html";
        }, 1500);

    } catch (error) {
        console.error("Verification error:", error);
        message.textContent = "Could not connect to Texzard server.";
        verifyButton.disabled = false;
        verifyButton.textContent = "Verify Email";
    }
});
