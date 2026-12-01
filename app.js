const STORAGE_KEY = "business-chat-conversations-v1";

const seedConversations = [
  {
    id: "nathalie-petit",
    name: "Nathalie Petit",
    company: "Atelier Nova",
    email: "nathalie@ateliernova.fr",
    phone: "06 12 34 56 78",
    unread: false,
    messages: [
      { from: "client", text: "Bonjour, je souhaiterais connaître les options disponibles pour ajouter une nouvelle équipe.", time: "09:32" },
      { from: "agent", text: "Bonjour Nathalie, bien sûr. Nous pouvons adapter votre abonnement selon le nombre de collaborateurs. De quel effectif avez-vous besoin ?", time: "09:35" },
      { from: "client", text: "Nous serions une douzaine. Y aurait-il une démo dédiée ?", time: "09:38" }
    ]
  }
];

let conversations = loadConversations();
let activeId = conversations[0]?.id ?? null;

const $ = (selector) => document.querySelector(selector);
const conversationList = $("#conversationList");
const messagesEl = $("#messages");
const messageInput = $("#messageInput");

function loadConversations() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(stored) && stored.length ? stored : structuredClone(seedConversations);
  } catch {
    return structuredClone(seedConversations);
  }
}

function saveConversations() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
}

function initials(name) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpper?.()).join("") || "?";
}

function activeConversation() {
  return conversations.find((conversation) => conversation.id === activeId);
}

function nowTime() {
  return new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" }).format(new Date());
}

function renderConversations() {
  $("#conversationCount").textContent = conversations.length;
  conversationList.innerHTML = "";
  conversations.forEach((conversation) => {
    const last = conversation.messages.at(-1);
    const button = document.createElement("button");
    button.className = `conversation${conversation.id === activeId ? " active" : ""}`;
    button.innerHTML = `<span class="avatar">${initials(conversation.name)}</span>
      <span><strong>${escapeHtml(conversation.name)}</strong><small>${escapeHtml(last?.text || "Aucun message")}</small></span>
      <time>${last?.time || ""}</time>`;
    button.addEventListener("click", () => { activeId = conversation.id; render(); });
    conversationList.appendChild(button);
  });
}

function renderMessages() {
  const conversation = activeConversation();
  messagesEl.innerHTML = "";
  if (!conversation) {
    messagesEl.innerHTML = '<div class="muted" style="text-align:center;margin-top:80px">Créez une conversation pour commencer.</div>';
    return;
  }
  conversation.messages.forEach((message) => {
    const row = document.createElement("div");
    row.className = `message-row ${message.from === "agent" ? "agent" : "client"}`;
    row.innerHTML = `<div class="message">${escapeHtml(message.text)}<time>${message.time}</time></div>`;
    messagesEl.appendChild(row);
  });
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function renderDetails() {
  const conversation = activeConversation();
  const fallback = { name: "Nouvelle conversation", company: "Client", email: "—", phone: "—" };
  const client = conversation || fallback;
  const initial = initials(client.name);
  $("#currentName").textContent = client.name;
  $("#detailsName").textContent = client.name;
  $("#detailsCompany").textContent = client.company;
  $("#detailsEmail").textContent = client.email || "—";
  $("#detailsPhone").textContent = client.phone || "—";
  $("#currentAvatar").textContent = initial;
  $("#detailsAvatar").textContent = initial;
}

function render() {
  renderConversations();
  renderMessages();
  renderDetails();
}

function escapeHtml(value) {
  const span = document.createElement("span");
  span.textContent = value;
  return span.innerHTML;
}

function sendMessage(text = messageInput.value.trim()) {
  const conversation = activeConversation();
  if (!conversation || !text) return;
  conversation.messages.push({ from: "agent", text, time: nowTime() });
  saveConversations();
  messageInput.value = "";
  render();
}

$("#sendBtn").addEventListener("click", () => sendMessage());
messageInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    sendMessage();
  }
});

$("#generateBtn").addEventListener("click", () => {
  const conversation = activeConversation();
  if (!conversation) return;
  const tone = $("#toneSelect").value;
  const drafts = {
    professionnel: `Bonjour ${firstName(conversation.name)},\n\nMerci pour votre message. Nous étudierons votre demande et vous transmettrons une réponse détaillée dans les meilleurs délais.\n\nBien cordialement,`,
    chaleureux: `Bonjour ${firstName(conversation.name)} ! 😊\n\nMerci pour votre confiance. Nous sommes ravis de pouvoir vous accompagner et revenons vers vous très vite avec les informations nécessaires.\n\nÀ bientôt,`,
    concise: `Bonjour ${firstName(conversation.name)}, votre demande a bien été reçue. Nous reviendrons vers vous rapidement.`,
    desole: `Bonjour ${firstName(conversation.name)},\n\nNous sommes sincèrement désolés pour ce désagrément. Nous allons analyser la situation et vous proposer une solution rapidement.\n\nBien cordialement,`
  };
  messageInput.value = drafts[tone];
  messageInput.focus();
});

function firstName(name) {
  return name.trim().split(/\s+/)[0] || name;
}

const dialog = $("#newConversationDialog");
$("#newConversationBtn").addEventListener("click", () => dialog.showModal());

$("#conversationForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const name = $("#clientName").value.trim();
  const company = $("#clientCompany").value.trim();
  const email = $("#clientEmail").value.trim();
  const phone = $("#clientPhone").value.trim();
  if (!name || !company) return;
  const conversation = {
    id: `${Date.now()}-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    name,
    company,
    email,
    phone,
    unread: false,
    messages: [{ from: "client", text: `Bonjour, je vous contacte au sujet de ${company}.`, time: nowTime() }]
  };
  conversations.unshift(conversation);
  activeId = conversation.id;
  saveConversations();
  event.currentTarget.reset();
  dialog.close();
  render();
});

render();
