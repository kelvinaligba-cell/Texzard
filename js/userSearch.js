
document.addEventListener("DOMContentLoaded", function () {

    // ======================================
    // GET SEARCH ELEMENTS
    // ======================================

    const searchInput = document.getElementById("userSearch");
    const searchResults = document.getElementById("searchResults");

    if (!searchInput || !searchResults) return;


    // ======================================
    // GET LOGGED-IN USER AND JWT TOKEN
    // ======================================

    const storedUser = sessionStorage.getItem("texzard_user");
    const authToken = sessionStorage.getItem("texzard_token");

    if (!storedUser || !authToken) {
        sessionStorage.removeItem("texzard_user");
        sessionStorage.removeItem("texzard_token");
        window.location.href = "login.html";
        return;
    }

    let currentUser;

    try {
        currentUser = JSON.parse(storedUser);
    } catch (error) {
        console.error("User data error:", error);
        window.location.href = "login.html";
        return;
    }

    if (!currentUser || !currentUser.id) {
        window.location.href = "login.html";
        return;
    }


    // ======================================
    // VARIABLES
    // ======================================

    let searchTimer;

    const API_URL = "https://texzard-server.onrender.com/api/users/search";


    // ======================================
    // SEARCH USERS
    // ======================================

    searchInput.addEventListener("input", function () {

        clearTimeout(searchTimer);

        const username = searchInput.value.trim();

        if (username.length < 2) {
            searchResults.innerHTML = "";
            searchResults.style.display = "none";
            return;
        }

        searchResults.style.display = "block";

        searchResults.innerHTML =
            "<p class='search-status'>Searching Texzard...</p>";

        searchTimer = setTimeout(async function () {

            try {

                const response = await fetch(
                    `${API_URL}?username=${encodeURIComponent(username)}`,
                    {
                        method: "GET",
                        headers: {
                            "Authorization": `Bearer ${authToken}`
                        }
                    }
                );

                const data = await response.json();

                // HANDLE EXPIRED OR INVALID TOKEN
                if (response.status === 401 || response.status === 403) {

                    sessionStorage.removeItem("texzard_user");
                    sessionStorage.removeItem("texzard_token");

                    window.location.href = "login.html";
                    return;
                }

                if (!response.ok || !data.success) {
                    throw new Error(data.message || "Search failed.");
                }

                searchResults.innerHTML = "";


                // ======================================
                // REMOVE CURRENT USER FROM RESULTS
                // ======================================

                const otherUsers = (data.users || []).filter(
                    function (user) {
                        return Number(user.id) !== Number(currentUser.id);
                    }
                );

                if (otherUsers.length === 0) {

                    searchResults.innerHTML =
                        "<p class='search-status'>No other users found.</p>";

                    return;
                }


                // ======================================
                // DISPLAY SEARCH RESULTS
                // ======================================

                otherUsers.forEach(function (user) {

                    const userCard = document.createElement("div");

                    userCard.className = "search-user";
                    userCard.style.cursor = "pointer";

                    const avatar = document.createElement("div");

                    avatar.className = "search-avatar";
                    avatar.textContent =
                        (user.fullname || "T").charAt(0).toUpperCase();

                    const details = document.createElement("div");

                    details.className = "search-user-details";

                    const name = document.createElement("h4");
                    name.textContent = user.fullname || "Texzard User";

                    const handle = document.createElement("p");
                    handle.textContent = "@" + user.username;

                    details.appendChild(name);
                    details.appendChild(handle);

                    userCard.appendChild(avatar);
                    userCard.appendChild(details);


                    // ======================================
                    // OPEN CONVERSATION WHEN CLICKED
                    // ======================================

                    userCard.addEventListener("click", function () {

                        if (
                            typeof window.openTexzardConversation === "function"
                        ) {

                            window.openTexzardConversation(user);

                            searchResults.style.display = "none";
                            searchInput.value = "";

                        } else {

                            alert(
                                "Messaging is not connected yet. Please refresh and try again."
                            );

                        }

                    });

                    searchResults.appendChild(userCard);

                });

            } catch (error) {

                console.error("User search error:", error);

                searchResults.innerHTML =
                    "<p class='search-status'>Unable to search. Please try again.</p>";

            }

        }, 350);

    });


    // ======================================
    // CLOSE SEARCH RESULTS WHEN CLICKING OUTSIDE
    // ======================================

    document.addEventListener("click", function (event) {

        if (
            !searchInput.contains(event.target) &&
            !searchResults.contains(event.target)
        ) {

            searchResults.style.display = "none";

        }

    });

});
