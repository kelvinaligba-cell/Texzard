
// =============================================
// TEXZARD DASHBOARD.JS
// JWT Protected Database Messaging + Dynamic Chat List
// =============================================


// ---------- ELEMENTS ----------

const messageInput = document.getElementById("messageInput");
const sendButton = document.getElementById("sendButton");
const messages = document.getElementById("messages");

const replyPreview = document.getElementById("replyPreview");
const replyText = document.getElementById("replyText");
const cancelReply = document.getElementById("cancelReply");

const deleteModal = document.getElementById("deleteModal");
const confirmDelete = document.getElementById("confirmDelete");
const cancelDelete = document.getElementById("cancelDelete");

const emojiButton = document.getElementById("emojiButton");
const emojiPicker = document.getElementById("emojiPicker");
const closeEmojiPicker = document.getElementById("closeEmojiPicker");
const emojiSearch = document.getElementById("emojiSearch");
const emojiGrid = document.getElementById("emojiGrid");

const emojiCategories = document.querySelectorAll(
    ".emoji-categories button"
);

const conversationList = document.getElementById("conversationList");
const chatCount = document.getElementById("chatCount");


// ---------- USER INFORMATION ----------

let currentUser;
const authToken = sessionStorage.getItem("texzard_token");

try {
    currentUser = JSON.parse(
        sessionStorage.getItem("texzard_user")
    );
} catch (error) {
    currentUser = null;
}

if (!currentUser || !currentUser.id || !authToken) {
    sessionStorage.removeItem("texzard_user");
    sessionStorage.removeItem("texzard_token");
    window.location.href = "login.html";
}

// Protected API headers
function getAuthHeaders() {
    return {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${authToken}`
    };
}


// ---------- VARIABLES ----------

let currentConversationId = null;
let activeChatUser = null;

let replyMessage = null;
let messageToDelete = null;

const API_URL = "https://texzard-server.onrender.com/api/messages";



// =============================================
// SOCKET.IO CONNECTION
// JWT AUTHENTICATION
// =============================================

const socket = io("https://texzard-server.onrender.com", {
    auth: {
        token: authToken
    }
});

socket.on("connect", function () {
    console.log("Texzard real-time connection established ⚡");
});

socket.on("connect_error", function (error) {
    console.error("Texzard connection error:", error.message);
});

socket.on("disconnect", function () {
    console.log("Texzard real-time connection lost.");
});

function joinConversationRoom(conversationId) {
    if (!conversationId || !currentUser) return;

    socket.emit("join_conversation", {
        conversationId: Number(conversationId)
    });
}

socket.on("conversation_joined", function (data) {
    console.log(
        "Joined Texzard conversation:",
        data.conversationId
    );
});

socket.on("conversation_error", function (data) {
    console.error("Conversation room error:", data.message);
});



// ======================================
// REAL-TIME TYPING INDICATOR
// ======================================

let typingTimeout;

socket.on("user_typing", function (data) {
    if (
        Number(data.conversationId) !== Number(currentConversationId) ||
        !activeChatUser ||
        Number(data.userId) !== Number(activeChatUser.id)
    ) {
        return;
    }

    if (chatStatus) {
        chatStatus.textContent = "typing...";
        chatStatus.style.color = "#39FF88";
    }
});

socket.on("user_stop_typing", function (data) {
    if (
        Number(data.conversationId) !== Number(currentConversationId) ||
        !activeChatUser ||
        Number(data.userId) !== Number(activeChatUser.id)
    ) {
        return;
    }

    if (chatStatus) {
        chatStatus.textContent = "@" + (activeChatUser.username || "user");
        chatStatus.style.color = "";
    }
});


// =============================================
// RECEIVE NEW MESSAGES IN REAL TIME
// =============================================

socket.on("new_message", async function (data) {
    console.log("NEW MESSAGE RECEIVED:", data);

    const isOpenConversation =
        Number(data.conversation_id) === Number(currentConversationId);

    await loadConversations();

    if (!isOpenConversation) return;

    const existingMessage = messages.querySelector(
        `[data-message-id="${data.id}"]`
    );

    if (existingMessage) return;

    createMessage(data);
    messages.scrollTop = messages.scrollHeight;

    if (Number(data.sender_id) !== Number(currentUser.id)) {
        try {
            const response = await fetch(
                `${API_URL}/conversations/${currentConversationId}/read`,
                {
                    method: "POST",
                    headers: getAuthHeaders()
                }
            );

            if (!response.ok) {
                throw new Error("Could not update read status.");
            }

            await loadConversations();

        } catch (error) {
            console.error("Could not update message read status:", error);
        }
    }
});


// ---------- CHAT HEADER ----------

const chatAvatar = document.querySelector(
    ".chat-header .chat-user .avatar"
);

const chatName = document.querySelector(
    ".chat-header .chat-user h2"
);

const chatStatus = document.querySelector(
    ".chat-header .chat-user p"
);


// ---------- TIME ----------

function formatTime(date) {
    return new Date(date).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit"
    });
}

function formatChatTime(date) {
    if (!date) return "";

    const messageDate = new Date(date);

    if (isNaN(messageDate.getTime())) return "";

    const today = new Date();

    const isToday =
        messageDate.toDateString() === today.toDateString();

    if (isToday) return formatTime(messageDate);

    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    if (messageDate.toDateString() === yesterday.toDateString()) {
        return "Yesterday";
    }

    return messageDate.toLocaleDateString([], {
        day: "numeric",
        month: "short"
    });
}

function getCurrentTime() {
    return formatTime(new Date());
}


// =============================================
// LOAD CONVERSATIONS INTO LEFT SIDEBAR
// =============================================

async function loadConversations() {
    if (!conversationList) return;

    conversationList.innerHTML = `
        <p class="search-status">Loading conversations...</p>
    `;

    try {
        const response = await fetch(
            `${API_URL}/conversations/${encodeURIComponent(currentUser.id)}`,
            {
                headers: getAuthHeaders()
            }
        );

        const data = await response.json();

        if (response.status === 401 || response.status === 403) {
            sessionStorage.removeItem("texzard_user");
            sessionStorage.removeItem("texzard_token");
            window.location.href = "login.html";
            return;
        }

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || "Could not load conversations."
            );
        }

        conversationList.innerHTML = "";

        const conversations = data.conversations || [];

        if (chatCount) {
            chatCount.textContent = conversations.length;
        }

        if (conversations.length === 0) {
            conversationList.innerHTML = `
                <p class="search-status">
                    No conversations yet. Search for someone to start chatting! ⚡
                </p>
            `;
            return;
        }

        conversations.forEach(function (chat) {
            const chatItem = document.createElement("div");

            chatItem.className = "chat";
            chatItem.style.cursor = "pointer";
            chatItem.dataset.conversationId = chat.conversation_id;

            const avatar = document.createElement("div");
            avatar.className = "avatar";

            if (chat.profile_picture) {
                const image = document.createElement("img");

                image.src = chat.profile_picture;
                image.alt = chat.fullname;

                image.onerror = function () {
                    avatar.textContent =
                        (chat.fullname || "T").charAt(0).toUpperCase();
                };

                image.style.width = "100%";
                image.style.height = "100%";
                image.style.objectFit = "cover";
                image.style.borderRadius = "50%";

                avatar.appendChild(image);
            } else {
                avatar.textContent =
                    (chat.fullname || "T").charAt(0).toUpperCase();
            }

            const details = document.createElement("div");
            details.className = "chat-details";

            const name = document.createElement("h3");
            name.textContent = chat.fullname || "Texzard User";

            const preview = document.createElement("p");
            preview.textContent =
                chat.last_message || "Start a conversation";

            details.appendChild(name);
            details.appendChild(preview);

            const rightSide = document.createElement("div");

            rightSide.style.display = "flex";
            rightSide.style.flexDirection = "column";
            rightSide.style.alignItems = "flex-end";
            rightSide.style.justifyContent = "center";
            rightSide.style.gap = "6px";

            const time = document.createElement("span");
            time.className = "chat-time";
            time.textContent = formatChatTime(chat.last_message_at);

            rightSide.appendChild(time);

            const unreadCount = Number(chat.unread_count) || 0;

            if (unreadCount > 0) {
                const badge = document.createElement("span");

                badge.className = "unread-badge";
                badge.textContent = unreadCount > 99 ? "99+" : unreadCount;

                badge.style.background = "#39FF88";
                badge.style.color = "#071b12";
                badge.style.minWidth = "20px";
                badge.style.height = "20px";
                badge.style.padding = "0 6px";
                badge.style.borderRadius = "20px";
                badge.style.display = "flex";
                badge.style.alignItems = "center";
                badge.style.justifyContent = "center";
                badge.style.fontSize = "11px";
                badge.style.fontWeight = "700";

                rightSide.appendChild(badge);
            }

            chatItem.appendChild(avatar);
            chatItem.appendChild(details);
            chatItem.appendChild(rightSide);

            chatItem.addEventListener("click", function () {
                openExistingConversation(chat);
            });

            conversationList.appendChild(chatItem);
        });

    } catch (error) {
        console.error("Load conversations error:", error);

        conversationList.innerHTML = `
            <p class="search-status">
                Unable to load conversations. Please try again.
            </p>
        `;
    }
}


// =============================================
// OPEN EXISTING CONVERSATION
// =============================================

async function openExistingConversation(chat) {
    activeChatUser = {
        id: chat.user_id,
        fullname: chat.fullname,
        username: chat.username,
        profile_picture: chat.profile_picture
    };

    currentConversationId = chat.conversation_id;
    joinConversationRoom(currentConversationId);

    updateChatHeader(activeChatUser);

    document.querySelectorAll("#conversationList .chat").forEach(
        function (item) {
            item.classList.remove("active");

            if (
                Number(item.dataset.conversationId) ===
                Number(currentConversationId)
            ) {
                item.classList.add("active");
            }
        }
    );

    messages.innerHTML = `
        <p class="search-status">Opening conversation...</p>
    `;

    await loadMessages();

    messageInput.focus();
}


// =============================================
// UPDATE CHAT HEADER
// =============================================

function updateChatHeader(user) {
    if (chatAvatar) {
        chatAvatar.textContent =
            (user.fullname || "T").charAt(0).toUpperCase();

        if (user.profile_picture) {
            chatAvatar.innerHTML = "";

            const image = document.createElement("img");
            image.src = user.profile_picture;
            image.alt = user.fullname;

            image.style.width = "100%";
            image.style.height = "100%";
            image.style.objectFit = "cover";
            image.style.borderRadius = "50%";

            image.onerror = function () {
                chatAvatar.textContent =
                    (user.fullname || "T").charAt(0).toUpperCase();
            };

            chatAvatar.appendChild(image);
        }
    }

    if (chatName) {
        chatName.textContent = user.fullname || "Texzard User";
    }

    if (chatStatus) {
        chatStatus.textContent = "@" + (user.username || "user");
    }
}


// =============================================
// OPEN NEW OR EXISTING CONVERSATION FROM SEARCH
// =============================================

window.openTexzardConversation = async function (user) {
    if (!user || !user.id) return;

    if (Number(user.id) === Number(currentUser.id)) {
        alert("You cannot chat with yourself.");
        return;
    }

    activeChatUser = user;
    currentConversationId = null;

    updateChatHeader(user);

    messages.innerHTML = `
        <p class="search-status">Opening conversation...</p>
    `;

    try {
        const response = await fetch(
            `${API_URL}/conversations`,
            {
                method: "POST",
                headers: getAuthHeaders(),
                body: JSON.stringify({
                    otherUserId: Number(user.id)
                })
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || "Could not open conversation."
            );
        }

        currentConversationId = data.conversationId;
        joinConversationRoom(currentConversationId);

        await loadMessages();
        await loadConversations();

        document.querySelectorAll("#conversationList .chat").forEach(
            function (item) {
                if (
                    Number(item.dataset.conversationId) ===
                    Number(currentConversationId)
                ) {
                    item.classList.add("active");
                }
            }
        );

        messageInput.focus();

    } catch (error) {
        console.error("Conversation error:", error);

        messages.innerHTML = `
            <p class="search-status">
                Unable to open conversation. Please try again.
            </p>
        `;

        currentConversationId = null;
    }
};


// =============================================
// LOAD MESSAGES FROM DATABASE
// =============================================

async function loadMessages() {
    if (!currentConversationId) return;

    try {
        const response = await fetch(
            `${API_URL}/conversations/${currentConversationId}/messages`,
            {
                headers: getAuthHeaders()
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || "Could not load messages."
            );
        }

        messages.innerHTML = "";

        if (!data.messages || data.messages.length === 0) {
            messages.innerHTML = `
                <p class="search-status">
                    No messages yet. Say hello! 👋
                </p>
            `;
            return;
        }

        data.messages.forEach(function (item) {
            createMessage(item);
        });

        messages.scrollTop = messages.scrollHeight;

    } catch (error) {
        console.error("Load messages error:", error);

        messages.innerHTML = `
            <p class="search-status">
                Unable to load messages.
            </p>
        `;
    }
}


// =============================================
// CREATE MESSAGE ELEMENT
// =============================================

function createMessage(data) {
    const isSent =
        Number(data.sender_id) === Number(currentUser.id);

    const message = document.createElement("div");

    message.className = isSent
        ? "message sent"
        : "message received";

    message.dataset.messageId = String(data.id || "");

    const messageText = document.createElement("div");
    messageText.className = "message-text";
    messageText.textContent = data.message_text || "";

    message.appendChild(messageText);

    const time = document.createElement("div");
    time.className = "message-time";

    time.textContent = data.created_at
        ? formatTime(data.created_at)
        : getCurrentTime();

    message.appendChild(time);

    const actions = document.createElement("div");
    actions.className = "message-actions";

    actions.innerHTML = `
        <button class="quick-react" type="button" title="React">
            😊
        </button>

        <button class="more-options" type="button" title="More options">
            ⋮
        </button>

        <div class="message-menu">
            <button class="reply" type="button">
                <span>↩️</span> Reply
            </button>

            <button class="react" type="button">
                <span>😊</span> React
            </button>

            ${isSent ? `
                <button class="edit" type="button">
                    <span>✏️</span> Edit
                </button>

                <button class="delete" type="button">
                    <span>🗑️</span> Delete
                </button>
            ` : ""}
        </div>
    `;

    message.appendChild(actions);
    messages.appendChild(message);

    return message;
}


// =============================================
// SEND MESSAGE TO DATABASE
// =============================================

async function sendMessage() {
    const text = messageInput.value.trim();

    if (!text) return;

    if (!currentConversationId) {
        alert("Please select a user before sending a message.");
        return;
    }

    sendButton.disabled = true;

    try {
        const response = await fetch(
            `${API_URL}/conversations/${currentConversationId}/messages`,
            {
                method: "POST",
                headers: getAuthHeaders(),
                body: JSON.stringify({
                    messageText: text
                })
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || "Message could not be sent."
            );
        }

        messageInput.value = "";
        replyMessage = null;

        if (replyPreview) {
            replyPreview.style.display = "none";
        }

        if (emojiPicker) {
            emojiPicker.style.display = "none";
        }

        await loadMessages();
        await loadConversations();

        document.querySelectorAll("#conversationList .chat").forEach(
            function (item) {
                if (
                    Number(item.dataset.conversationId) ===
                    Number(currentConversationId)
                ) {
                    item.classList.add("active");
                }
            }
        );

    } catch (error) {
        console.error("Send message error:", error);
        alert("Message could not be sent. Please try again.");
    } finally {
        sendButton.disabled = false;
        messageInput.focus();
    }
}


if (sendButton) {
    sendButton.addEventListener("click", sendMessage);
}


// =============================================
// TYPING STATUS
// =============================================

if (messageInput) {
    messageInput.addEventListener("input", function () {
        if (!currentConversationId) return;

        socket.emit("typing");

        clearTimeout(typingTimeout);

        typingTimeout = setTimeout(function () {
            socket.emit("stop_typing");
        }, 1200);
    });
}

if (messageInput) {
    messageInput.addEventListener("keydown", function (event) {
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            sendMessage();
        }
    });
}


// =============================================
// WHATSAPP-STYLE MESSAGE ACTIONS
// =============================================

if (messages) {
    messages.addEventListener("click", function (event) {
        const button = event.target.closest("button");

        if (!button) return;

        const message = button.closest(".message");

        if (!message) return;

        const menu = message.querySelector(".message-menu");

        if (button.classList.contains("more-options")) {
            event.stopPropagation();

            document.querySelectorAll(".message-menu.show").forEach(
                function (item) {
                    if (item !== menu) {
                        item.classList.remove("show");
                    }
                }
            );

            if (menu) {
                menu.classList.toggle("show");
            }

            return;
        }

        if (menu) {
            menu.classList.remove("show");
        }

        if (button.classList.contains("reply")) {
            const text = message.querySelector(".message-text");

            if (!text) return;

            replyMessage = text.textContent;

            replyText.textContent = replyMessage;
            replyPreview.style.display = "flex";

            messageInput.focus();
        }

        if (button.classList.contains("delete")) {
            messageToDelete = message;
            deleteModal.style.display = "flex";
        }

        if (button.classList.contains("edit")) {
            const textElement = message.querySelector(".message-text");

            if (!textElement || message.classList.contains("editing")) {
                return;
            }

            const oldText = textElement.textContent;

            message.dataset.oldText = oldText;
            message.classList.add("editing");

            const input = document.createElement("input");
            input.className = "edit-input";
            input.type = "text";
            input.value = oldText;

            const buttons = document.createElement("div");
            buttons.className = "edit-buttons";

            buttons.innerHTML = `
                <button class="save-btn" type="button">Save</button>
                <button class="cancel-btn" type="button">Cancel</button>
            `;

            textElement.replaceChildren(input, buttons);
            input.focus();
        }

        if (button.classList.contains("save-btn")) {
            const input = message.querySelector(".edit-input");

            if (!input) return;

            const newText = input.value.trim();

            if (!newText) return;

            const textElement = message.querySelector(".message-text");

            textElement.textContent = newText;

            message.classList.remove("editing");

            delete message.dataset.oldText;
        }

        if (button.classList.contains("cancel-btn")) {
            const textElement = message.querySelector(".message-text");

            textElement.textContent = message.dataset.oldText || "";

            message.classList.remove("editing");

            delete message.dataset.oldText;
        }

        if (
            button.classList.contains("quick-react") ||
            button.classList.contains("react")
        ) {
            let reaction = message.querySelector(".message-reaction");

            if (!reaction) {
                reaction = document.createElement("span");
                reaction.className = "message-reaction";
                reaction.textContent = "❤️";

                message.appendChild(reaction);
            } else {
                reaction.remove();
            }
        }
    });
}


// =============================================
// CLOSE MESSAGE MENUS
// =============================================

document.addEventListener("click", function (event) {
    if (event.target.closest(".message-actions")) return;

    document.querySelectorAll(".message-menu.show").forEach(
        function (menu) {
            menu.classList.remove("show");
        }
    );
});


// =============================================
// DOUBLE CLICK HEART
// =============================================

if (messages) {
    messages.addEventListener("dblclick", function (event) {
        const message = event.target.closest(".message");

        if (!message) return;

        if (message.querySelector(".heart")) return;

        const heart = document.createElement("div");

        heart.className = "heart";
        heart.textContent = "❤️";

        message.appendChild(heart);

        setTimeout(function () {
            heart.remove();
        }, 2000);
    });
}


// =============================================
// DELETE MESSAGE MODAL
// NOTE: This is still a visual-only delete.
// Database deletion will be implemented separately.
// =============================================

if (cancelDelete) {
    cancelDelete.addEventListener("click", function () {
        deleteModal.style.display = "none";
        messageToDelete = null;
    });
}

if (confirmDelete) {
    confirmDelete.addEventListener("click", function () {
        if (!messageToDelete) return;

        messageToDelete.style.transition = ".3s";
        messageToDelete.style.opacity = "0";
        messageToDelete.style.transform = "scale(.8)";

        setTimeout(function () {
            messageToDelete.remove();

            deleteModal.style.display = "none";
            messageToDelete = null;
        }, 300);
    });
}


// =============================================
// CANCEL REPLY
// =============================================

if (cancelReply) {
    cancelReply.addEventListener("click", function () {
        replyMessage = null;
        replyPreview.style.display = "none";
    });
}


// =============================================
// EMOJI PICKER
// =============================================

function filterEmojis(searchText) {
    if (!emojiGrid) return;

    const search = searchText.trim().toLowerCase();

    emojiGrid.querySelectorAll(".emoji-group").forEach(
        function (group) {
            let visibleCount = 0;

            group.querySelectorAll(".emoji-items span").forEach(
                function (emoji) {
                    const matches = !search ||
                        emoji.textContent.toLowerCase().includes(search);

                    emoji.style.display = matches ? "flex" : "none";

                    if (matches) visibleCount++;
                }
            );

            group.style.display =
                visibleCount > 0 ? "block" : "none";
        }
    );
}


function resetEmojiCategories() {
    emojiCategories.forEach(function (button) {
        button.classList.remove("active");
    });

    if (!emojiGrid) return;

    emojiGrid.querySelectorAll(".emoji-group").forEach(
        function (group) {
            group.style.display = "block";

            group.querySelectorAll(".emoji-items span").forEach(
                function (emoji) {
                    emoji.style.display = "flex";
                }
            );
        }
    );
}


if (emojiButton) {
    emojiButton.addEventListener("click", function (event) {
        event.stopPropagation();

        const isOpen = emojiPicker.style.display === "flex";

        if (isOpen) {
            emojiPicker.style.display = "none";
        } else {
            emojiPicker.style.display = "flex";

            emojiSearch.value = "";

            resetEmojiCategories();

            emojiSearch.focus();
        }
    });
}


if (closeEmojiPicker) {
    closeEmojiPicker.addEventListener("click", function () {
        emojiPicker.style.display = "none";
    });
}


if (emojiGrid) {
    emojiGrid.addEventListener("click", function (event) {
        const emoji = event.target.closest(".emoji-items span");

        if (!emoji) return;

        messageInput.value += emoji.textContent;
        messageInput.focus();
    });
}


if (emojiSearch) {
    emojiSearch.addEventListener("input", function () {
        emojiCategories.forEach(function (button) {
            button.classList.remove("active");
        });

        filterEmojis(emojiSearch.value);
    });
}


emojiCategories.forEach(function (button) {
    button.addEventListener("click", function () {
        const category = button.dataset.category;

        emojiCategories.forEach(function (item) {
            item.classList.remove("active");
        });

        button.classList.add("active");

        emojiSearch.value = "";

        if (!emojiGrid) return;

        emojiGrid.querySelectorAll(".emoji-group").forEach(
            function (group) {
                group.style.display =
                    group.dataset.category === category
                        ? "block"
                        : "none";

                group.querySelectorAll(".emoji-items span").forEach(
                    function (emoji) {
                        emoji.style.display = "flex";
                    }
                );
            }
        );
    });
});


document.addEventListener("click", function (event) {
    if (
        emojiPicker &&
        emojiButton &&
        !emojiPicker.contains(event.target) &&
        !emojiButton.contains(event.target)
    ) {
        emojiPicker.style.display = "none";
    }
});


// =============================================
// INITIALIZE DASHBOARD
// =============================================

loadConversations();
