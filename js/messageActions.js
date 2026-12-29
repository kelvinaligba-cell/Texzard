const deleteModal = document.getElementById("deleteModal");
const confirmDelete = document.getElementById("confirmDelete");
const cancelDelete = document.getElementById("cancelDelete");

let messageToDelete = null;

const messages = document.getElementById("messages");

messages.addEventListener("click", function(event){

    // DELETE
    if(event.target.classList.contains("delete")){

        const message = event.target.closest(".message");

        const confirmDelete = confirm("Delete this message?");

        if(confirmDelete){

            message.style.transition = ".3s";

            message.style.opacity = "0";

            message.style.transform = "scale(.8)";

            setTimeout(() => {
                message.remove();
            },300);

        }

    }

    // EDIT
    if(event.target.classList.contains("edit")){

        const message = event.target.closest(".message");

        const textElement = message.querySelector(".message-text");

        const oldText = textElement.textContent;

        message.classList.add("editing");

        textElement.innerHTML = `
            <input
                class="edit-input"
                type="text"
                value="${oldText}">

            <div class="edit-buttons">

                <button class="save-btn">
                    Save
                </button>

                <button class="cancel-btn">
                    Cancel
                </button>

            </div>
        `;

    }

    // SAVE
    if(event.target.classList.contains("save-btn")){

        const message = event.target.closest(".message");

        const input = message.querySelector(".edit-input");

        const newText = input.value.trim();

        if(newText === "") return;

        message.querySelector(".message-text").innerHTML = newText;

        message.classList.remove("editing");

    }

    // CANCEL
    if(event.target.classList.contains("cancel-btn")){

        location.reload();

    }

});

// DOUBLE CLICK REACTION
messages.addEventListener("dblclick", function(e){

    const msg = e.target.closest(".message");

    if(!msg) return;

    if(msg.querySelector(".heart")) return;

    const heart = document.createElement("div");

    heart.className = "heart";

    heart.innerHTML = "❤️";

    msg.appendChild(heart);

    setTimeout(() => {
        heart.remove();
    }, 2000);

});