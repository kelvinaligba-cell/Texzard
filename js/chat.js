const messageInput = document.getElementById("messageInput");
const sendButton = document.getElementById("sendButton");
const messages = document.getElementById("messages");

function getCurrentTime() {
    const now = new Date();

    return now.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit"
    });
}

function sendMessage() {

    const text = messageInput.value.trim();

    if (text === "") return;

    const newMessage = document.createElement("div");

    newMessage.className = "message sent";

    newMessage.innerHTML = `
        <div class="message-text">${text}</div>

        <div class="message-time">
            ${getCurrentTime()}
        </div>

        <div class="message-actions">

            <button class="action-btn react">😊</button>

            <button class="action-btn edit">✏️</button>

            <button class="action-btn delete">🗑️</button>

        </div>
    `;

    messages.appendChild(newMessage);

    messageInput.value = "";

    messages.scrollTop = messages.scrollHeight;
}

sendButton.addEventListener("click", sendMessage);

messageInput.addEventListener("keydown", function(event){

    if(event.key === "Enter"){
        sendMessage();
    }

});