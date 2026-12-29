
document.addEventListener("DOMContentLoaded", function () {

    // GET LOGGED-IN USER
    const storedUser = sessionStorage.getItem("texzard_user");

    if (!storedUser) {
        window.location.href = "login.html";
        return;
    }

    let user;

    try {
        user = JSON.parse(storedUser);
    } catch (error) {
        sessionStorage.removeItem("texzard_user");
        window.location.href = "login.html";
        return;
    }

    // DISPLAY USER PROFILE
    const profileName = document.getElementById("profileName");
    const profileUsername = document.getElementById("profileUsername");
    const profileAvatar = document.getElementById("profileAvatar");

    if (profileName) {
        profileName.textContent = user.fullname || "Texzard User";
    }

    if (profileUsername) {
        profileUsername.textContent = "@" + (user.username || "username");
    }

    if (profileAvatar) {
        profileAvatar.textContent =
            (user.fullname || "T").trim().charAt(0).toUpperCase();
    }

    // GET LOGOUT ELEMENTS
    const logoutButton = document.getElementById("logoutButton");
    const logoutModal = document.getElementById("logoutModal");
    const cancelLogout = document.getElementById("cancelLogout");
    const confirmLogoutButton = document.getElementById("confirmLogout");

    // OPEN CUSTOM LOGOUT POPUP
    if (logoutButton && logoutModal) {
        logoutButton.addEventListener("click", function () {
            logoutModal.classList.add("show");
        });
    }

    // CLOSE POPUP
    if (cancelLogout && logoutModal) {
        cancelLogout.addEventListener("click", function () {
            logoutModal.classList.remove("show");
        });
    }

    // CLOSE WHEN CLICKING OUTSIDE
    if (logoutModal) {
        logoutModal.addEventListener("click", function (event) {
            if (event.target === logoutModal) {
                logoutModal.classList.remove("show");
            }
        });
    }

    // CONFIRM LOGOUT
    if (confirmLogoutButton) {
        confirmLogoutButton.addEventListener("click", function () {

            sessionStorage.removeItem("texzard_user");

            window.location.href = "login.html";

        });
    }

    // CLOSE POPUP WITH ESCAPE KEY
    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && logoutModal) {
            logoutModal.classList.remove("show");
        }
    });

});
