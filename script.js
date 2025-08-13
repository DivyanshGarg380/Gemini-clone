const promptForm = document.querySelector(".prompt-form");
const promptInput = document.querySelector(".prompt-input");
const chatsContainer = document.querySelector(".chats-container");
const container = document.querySelector(".container");
const fileInput = promptForm.querySelector("#file-input");
const fileUploadWrapper = promptForm.querySelector(".file-upload-wrapper");
const themeToggle = document.querySelector('#theme-toggle-btn');



let userData = {message: "" , file: {} };
const chatHistory = [];
let typingInterval , controller;

// API Setup
const API_KEY = 'AIzaSyB7lKEVSyBGeZ7ROUH9wxj9MpjuUAS7K9s';
// Insert your own key :)
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${API_KEY}`;

const createMsgElement = (content , ...classes) => {
    const div = document.createElement('div');
    div.classList.add("message",...classes);
    div.innerHTML = content;
    return div;
}

const scrollToBottom = () => container.scrollTo({top: container.scrollHeight , behavior: "smooth"});


const typingEffect = (text,textElement,botMsgDiv) =>{
    textElement.textContent = "";
    const word = text.split(" ");
    let wordIndex = 0;
    
    typingInterval = setInterval(() =>{
        if(wordIndex < word.length){
            textElement.textContent += (wordIndex===0  ? "" : " ") + word[wordIndex++];
            scrollToBottom();
        }else{
            clearInterval(typingInterval);
            botMsgDiv.classList.remove("loading");
            document.body.classList.remove("bot-responding");
        }
    },40);
}

// API calling
const generateResponse = async(botMsgDiv) =>{
    const textElement = botMsgDiv.querySelector(".message-text");
    controller = new AbortController();
    chatHistory.push({
        role: 'user',
        parts: [{ text: userData.message}, ...(userData.file.data ? [{ inline_data: (({ fileName , isImage, ...
        rest }) => rest )(userData.file)}] : [])]
    });
   
   
    try{
        const response = await fetch(API_URL,{
            method: "POST",
            headers: {"Content-type": "application/json" },
            body: JSON.stringify({contents: chatHistory}),
            signal: controller.signal
        });

        const data = await response.json();
        if(!response.ok) throw new Error(data.error.message);
        // Bot message
        const responseText = data.candidates[0].content.parts[0].text.replace(/\*\*([^*]+)\*\*/g, "$1").trim();
        typingEffect(responseText,textElement,botMsgDiv);
        chatHistory.push({
            role: 'model',
            parts: [{ text: responseText}]
        });
    }catch(error){
        textElement.style.color = '#d62939';
        textElement.textContent = error.name === "AbortError" ? "Response generation stopped. " : error.message;
        botMsgDiv.classList.remove("loading");
        document.body.classList.remove("bot-responding");
    }finally{
        userData.file = {};
    }
}

const handleFormSubmit = (e) => {
    e.preventDefault();
    const userMessage = promptInput.value.trim();
    if(!userMessage || document.body.classList.contains("bot-responding")) return;
    console.log(userMessage);
    promptInput.value = "";
    userData.message = userMessage;
    document.body.classList.add("bot-responding","chats-active");
    fileUploadWrapper.classList.remove("active","img-attached", "file-attached");
    const userMsgHTML = `
        <p class = "message-text"></p>
        ${userData.file.data ? (userData.file.isImage ? `<img src="data:${userData.file.mime_type};base64,
            ${userData.file.data}" class = "img-attachment" />` :  `<p class="file-attachement"><span
            class="material-symbols-rounded">description</span>${userData.file.fileName}</p>`):""}
    `;
    const userMsgDiv = createMsgElement(userMsgHTML,"user-message");
    userMsgDiv.querySelector(".message-text").textContent = userMessage;
    chatsContainer.appendChild(userMsgDiv);
    scrollToBottom();

    setTimeout(()=>{
        const botMsgHTML = `<img src = "gemini.svg" class = "avatar"><p class = "message-text">Just a sec buddy....</p>`;
        const botMsgDiv = createMsgElement(botMsgHTML,"bot-message","loading");
        chatsContainer.appendChild(botMsgDiv);
        scrollToBottom();
        generateResponse(botMsgDiv);
    },600);
}

fileInput.addEventListener("change", () => {
    const file = fileInput.files[0];
    if(!file) return;

    const isImage = file.type.startsWith("image/");
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (e) =>{
        fileInput.value = "";
        const base64String = e.target.result.split(",")[1];
        fileUploadWrapper.querySelector(".file-preview").src = e.target.result;
        fileUploadWrapper.classList.add("active",isImage ? "img-attached" : "file-attached");
        
        userData.file = {fileName : file.name , data: base64String , mime_type: file.type, isImage};
    
    }
});

// Cancel File upload
document.querySelector("#cancel-file-btn").addEventListener("click", () =>{
    userData.file = {};
    fileUploadWrapper.classList.remove("active","img-attached", "file-attached");
});

// Stop ongoing response
document.querySelector("#stop-response-btn").addEventListener("click", () =>{
    userData.file = {};
    controller?.abort();
    clearInterval(typingInterval);
    chatsContainer.querySelector(".bot-message.loading").classList.remove("loading");
    document.body.classList.remove("bot-responding");
});

// Delete chat 
document.querySelector("#delete-chats-btn").addEventListener("click", () =>{
    chatHistory.length = 0;
    chatsContainer.innerHTML = "";
    document.body.classList.remove("bot-responding","chats-active");
});

// Toggle dark/light theme
themeToggle.addEventListener("click", () => {
    const isLightTheme = document.body.classList.toggle("light-theme");
    localStorage.setItem("themeColor",isLightTheme ? "light_mode" : "dark_mode");
    themeToggle.textContent = isLightTheme ? "dark_mode" : "light_mode";
});

// Initial loading up page ka theme
const isLightTheme = localStorage.getItem("themeColor") === "light_mode";
document.body.classList.toggle("light-theme",isLightTheme);
themeToggle.textContent = isLightTheme ? "dark_mode" : "light_mode";

// Suggestion clicks
document.querySelectorAll(".suggestions-item").forEach(item =>{
    item.addEventListener("click", () =>{
        promptInput.value = item.querySelector(".text").textContent;
        promptForm.dispatchEvent(new Event("submit"));
    });
});

promptForm.addEventListener("submit",handleFormSubmit);
promptForm.querySelector("#add-file-btn").addEventListener("click",() => fileInput.click());