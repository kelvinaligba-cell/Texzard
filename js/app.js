const loginButton = document.querySelector(".primary");

loginButton.addEventListener("click", function () {

    loginButton.innerHTML = "⏳ Logging in...";

    loginButton.disabled = true;

    loginButton.style.opacity = "0.8";

    setTimeout(function () {

        window.location.href = "dashboard.html";

    }, 1500);

});const loginButton = document.querySelector(".primary");

loginButton.addEventListener("click", function () {

    loginButton.innerHTML = "⏳ Logging in...";

    loginButton.disabled = true;

    loginButton.style.opacity = "0.8";

    setTimeout(function () {

        window.location.href = "dashboard.html";

    }, 1500);

});