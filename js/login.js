
const loginForm = document.getElementById("loginForm");

const toast = document.getElementById("toastNotification");
const toastTitle = document.getElementById("toastTitle");
const toastMessage = document.getElementById("toastMessage");

const loginButton = loginForm.querySelector("button");

let toastTimer;

// Show custom Texzard notification
function showToast(title, message, type = "success") {

    toastTitle.textContent = title;
    toastMessage.textContent = message;

    const icon = toast.querySelector(".toast-icon");

    if (type === "error") {
        icon.textContent = "!";
        icon.style.color = "#ff7777";
        icon.style.borderColor = "#ff7777";
    } else {
        icon.textContent = "✓";
        icon.style.color = "#39FF88";
        icon.style.borderColor = "#39FF88";
    }

    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 4500);
}


// Handle login
loginForm.addEventListener("submit", async function(e) {

    e.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    loginButton.disabled = true;
    loginButton.textContent = "Logging in...";

    try {

        const response = await fetch(
            "http://localhost:5000/api/auth/login",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email,
                    password
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {

            showToast(
                "Login Failed",
                data.message || "Incorrect email or password.",
                "error"
            );

            loginButton.disabled = false;
            loginButton.textContent = "Login";

            return;
        }

        // Save basic user information for the dashboard
        sessionStorage.setItem(
            "texzard_user",
            JSON.stringify(data.user)
        );

        showToast(
            "Welcome to Texzard!",
            "Login successful. Preparing your dashboard..."
        );

        setTimeout(() => {
            window.location.href = "dashboard.html";
        }, 1800);

    } catch (error) {

        console.error("Login error:", error);

        showToast(
            "Connection Error",
            "Unable to connect to Texzard. Please try again.",
            "error"
        );

        loginButton.disabled = false;
        loginButton.textContent = "Login";

    }

});
