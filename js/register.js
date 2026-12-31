
const registerForm = document.getElementById("registerForm");

const toast = document.getElementById("toastNotification");
const toastTitle = document.getElementById("toastTitle");
const toastMessage = document.getElementById("toastMessage");

const registerButton = registerForm.querySelector("button");

let toastTimer;

function showToast(title, message) {
    toastTitle.textContent = title;
    toastMessage.textContent = message;

    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 4500);
}

registerForm.addEventListener("submit", async function(e) {

    e.preventDefault();

    const fullname = document.getElementById("fullname").value.trim();

    const username = document.getElementById("username").value
        .trim()
        .toLowerCase();

    const email = document.getElementById("email").value.trim();

    const password = document.getElementById("password").value;

    const confirmPassword = document.getElementById("confirmPassword").value;

    if (password !== confirmPassword) {
        showToast("Password Error", "Your passwords do not match.");
        return;
    }

    registerButton.disabled = true;
    registerButton.textContent = "Creating Account...";

    try {

        const response = await fetch(
            "https://texzard-server.onrender.com/api/auth/register",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    fullname,
                    username,
                    email,
                    password
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {

            showToast(
                "Registration Failed",
                data.message || "Something went wrong."
            );

            registerButton.disabled = false;
            registerButton.textContent = "Create Account";

            return;
        }

        sessionStorage.setItem("texzard_verify_email", email);

        showToast(
            "Verification Code Sent!",
            "We've sent a 6-digit verification code to your email. Please check your inbox."
        );

        setTimeout(() => {
            window.location.href = "verify.html";
        }, 2200);

    } catch (error) {

        console.error("Registration error:", error);

        showToast(
            "Connection Error",
            "Could not connect to Texzard server. Please try again."
        );

        registerButton.disabled = false;
        registerButton.textContent = "Create Account";
    }

});
