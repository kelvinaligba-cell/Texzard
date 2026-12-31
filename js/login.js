
document.addEventListener("DOMContentLoaded", function () {

    // ======================================
    // TEXZARD LOGIN ELEMENTS
    // ======================================

    const loginForm = document.getElementById("loginForm");

    const toast = document.getElementById("toastNotification");
    const toastTitle = document.getElementById("toastTitle");
    const toastMessage = document.getElementById("toastMessage");

    if (!loginForm) {
        console.error("Texzard login form was not found.");
        return;
    }

    const loginButton = loginForm.querySelector('button[type="submit"]')
        || loginForm.querySelector("button");

    const emailInput = document.getElementById("email");
    const passwordInput = document.getElementById("password");

    let toastTimer = null;
    let isLoggingIn = false;

    const API_URL = "https://texzard-server.onrender.com/api/auth/login";

    // ======================================
    // TOAST NOTIFICATION
    // ======================================

    function showToast(title, message, type = "success") {

        if (!toast || !toastTitle || !toastMessage) {
            console.log(title + ": " + message);
            return;
        }

        toastTitle.textContent = title;
        toastMessage.textContent = message;

        const icon = toast.querySelector(".toast-icon");

        if (icon) {

            if (type === "error") {
                icon.textContent = "!";
                icon.style.color = "#ff7777";
                icon.style.borderColor = "#ff7777";
            } else {
                icon.textContent = "✓";
                icon.style.color = "#39FF88";
                icon.style.borderColor = "#39FF88";
            }

        }

        toast.classList.add("show");

        clearTimeout(toastTimer);

        toastTimer = setTimeout(() => {
            toast.classList.remove("show");
        }, 4500);

    }

    // ======================================
    // BUTTON LOADING STATE
    // ======================================

    function setLoading(loading) {

        if (!loginButton) return;

        loginButton.disabled = loading;

        loginButton.textContent = loading
            ? "Logging in..."
            : "Login";

    }

    // ======================================
    // LOGIN VALIDATION
    // ======================================

    loginForm.addEventListener("submit", async function (e) {

        e.preventDefault();

        if (isLoggingIn) return;

        const email = emailInput.value.trim();
        const password = passwordInput.value;

        if (!email || !password) {

            showToast(
                "Missing Information",
                "Please enter your email and password.",
                "error"
            );

            return;
        }

        if (!emailInput.checkValidity()) {

            showToast(
                "Invalid Email",
                "Please enter a valid email address.",
                "error"
            );

            emailInput.focus();
            return;
        }

        // ==================================
        // START LOGIN
        // ==================================

        isLoggingIn = true;
        setLoading(true);

        try {

            const response = await fetch(API_URL, {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    email,
                    password
                })

            });

            // Safely process server response
            const data = await response.json();

            if (!response.ok || !data.success) {

                showToast(
                    "Login Failed",
                    data.message || "Incorrect email or password.",
                    "error"
                );

                isLoggingIn = false;
                setLoading(false);

                return;
            }

            // ==================================
            // VERIFY LOGIN RESPONSE
            // ==================================

            if (!data.user || !data.token) {

                throw new Error(
                    "The server returned incomplete login information."
                );

            }

            // ==================================
            // SAVE USER SESSION
            // ==================================

            sessionStorage.setItem(
                "texzard_user",
                JSON.stringify(data.user)
            );

            sessionStorage.setItem(
                "texzard_token",
                data.token
            );

            // ==================================
            // SUCCESS NOTIFICATION
            // ==================================

            showToast(
                "Welcome to Texzard!",
                "Login successful. Preparing your dashboard..."
            );

            // ==================================
            // OPEN DASHBOARD
            // ==================================

            setTimeout(() => {

                window.location.href = "dashboard.html";

            }, 1500);

        } catch (error) {

            console.error("Texzard login error:", error);

            // Remove incomplete session information
            sessionStorage.removeItem("texzard_user");
            sessionStorage.removeItem("texzard_token");

            showToast(
                "Connection Error",
                "Unable to complete login. Please try again.",
                "error"
            );

            isLoggingIn = false;
            setLoading(false);

        }

    });

});
