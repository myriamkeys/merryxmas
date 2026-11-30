const names = ["Neli", "Noelia", "Alfredo", "Álvaro", "Vicky", "Rumi", "Miriam"];
const aliases = { neli: "Neli", noelia: "Noelia", alfredo: "Alfredo", alvaro: "Álvaro", "álvaro": "Álvaro", vicky: "Vicky", victoria: "Vicky", rumi: "Rumi", miriam: "Miriam" };
const storageKey = "carta-papa-noel";
const blankData = () => Object.fromEntries(names.map(name => [name, [{ gift: "", link: "" }]]));
let data = loadLocal();
let currentUser = null;
let viewMode = "edit";

function loadLocal() { try { return JSON.parse(localStorage.getItem(storageKey)) || blankData(); } catch { return blankData(); } }
function save() { localStorage.setItem(storageKey, JSON.stringify(data)); }
function normalizeName(value) { return value.trim().toLocaleLowerCase("es-ES").replace(/\s+/g, " "); }
function encode(value) { return btoa(unescape(encodeURIComponent(JSON.stringify(value)))); }
function decode(value) { return JSON.parse(decodeURIComponent(escape(atob(value)))); }
function escapeAttr(value = "") { return String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;"); }
function showToast(message) { const toast = document.querySelector("#toast"); toast.textContent = message; toast.classList.add("visible"); clearTimeout(showToast.timer); showToast.timer = setTimeout(() => toast.classList.remove("visible"), 2800); }

function render() {
  const grid = document.querySelector("#peopleGrid");
  const visibleNames = viewMode === "general" ? names.filter(name => name !== currentUser) : [currentUser];
  grid.innerHTML = visibleNames.map(name => `<article class="person-card" data-name="${name}"><div class="person-head"><div class="avatar">${name.slice(0, 1)}</div><h2 class="person-name">${name}</h2><span class="wish-count"></span></div><div class="gift-list">${(data[name] || [{ gift: "", link: "" }]).map((item, index) => `<div class="gift-row"><input data-field="gift" data-index="${index}" value="${escapeAttr(item.gift)}" placeholder="Regalo que quiero…" aria-label="Regalo para ${name}" ${viewMode === "general" ? "readonly" : ""} /><input data-field="link" data-index="${index}" value="${escapeAttr(item.link)}" placeholder="Pega aquí el enlace (opcional)" aria-label="Enlace del regalo para ${name}" ${viewMode === "general" ? "readonly" : ""} />${viewMode === "edit" ? `<button class="remove-gift" data-remove="${index}" type="button" aria-label="Borrar regalo">×</button>` : ""}</div>`).join("")}</div>${viewMode === "edit" ? `<button class="add-gift" type="button">+ Añadir otro regalo</button>` : ""}</article>`).join("");
  updateProgress();
  grid.querySelectorAll("input:not([readonly])").forEach(input => input.addEventListener("input", event => { const name = event.target.closest(".person-card").dataset.name; const index = Number(event.target.dataset.index); data[name][index][event.target.dataset.field] = event.target.value; save(); updateProgress(); }));
  grid.querySelectorAll(".add-gift").forEach(button => button.addEventListener("click", () => { data[currentUser].push({ gift: "", link: "" }); save(); render(); }));
  grid.querySelectorAll(".remove-gift").forEach(button => button.addEventListener("click", () => { const name = button.closest(".person-card").dataset.name; const list = data[name]; if (list.length > 1) list.splice(Number(button.dataset.remove), 1); else list[0] = { gift: "", link: "" }; if (viewMode === "edit") save(); render(); }));
}
function updateProgress() { const own = (data[currentUser] || []).filter(item => item.gift.trim()).length; document.querySelector("#progressText").textContent = `${own} regalo${own === 1 ? "" : "s"} apuntado${own === 1 ? "" : "s"}`; document.querySelector("#progressPercent").textContent = `${Math.min(own * 20, 100)}%`; document.querySelector("#progressBar").style.width = `${Math.min(own * 20, 100)}%`; const card = document.querySelector(`[data-name="${currentUser}"]`); if (card) card.querySelector(".wish-count").textContent = own ? `${own} deseo${own === 1 ? "" : "s"}` : ""; }
function openApp(user, mode = "edit", payload = null) { currentUser = user; viewMode = mode; if (payload) data = { ...blankData(), ...payload }; document.querySelector("#welcome").style.display = "none"; document.querySelector("#appContent").classList.add("active"); render(); }
function shareLink(mode) { const payload = mode === "private" ? { [currentUser]: data[currentUser] } : Object.fromEntries(names.filter(name => name !== currentUser).map(name => [name, data[name]])); return `${location.href.split("#")[0]}#${encode({ mode, user: currentUser, data: payload })}`; }
async function copyLink(mode, message) { const url = shareLink(mode); try { await navigator.clipboard.writeText(url); showToast(message); } catch { prompt("Copia este enlace para compartir:", url); } }

document.querySelector("#nameForm").addEventListener("submit", event => { event.preventDefault(); const found = aliases[normalizeName(document.querySelector("#nameInput").value)]; if (!found) { document.querySelector("#nameError").textContent = "Escribe uno de los nombres de la carta para continuar."; return; } currentUser = found; if (!data[found]) data[found] = [{ gift: "", link: "" }]; save(); openApp(found); });
document.querySelector("#shareButton").addEventListener("click", () => copyLink("private", "Enlace privado copiado ✨"));
document.querySelector("#generalButton").addEventListener("click", () => { const tab = window.open(shareLink("general"), "_blank"); if (!tab) showToast("El navegador ha bloqueado la pestaña nueva"); });
const hash = location.hash.slice(1);
if (hash) { try { const shared = decode(hash); currentUser = shared.user; viewMode = shared.mode === "general" ? "general" : "private"; openApp(currentUser, viewMode, shared.data); } catch { /* enlace inválido: se muestra la pantalla inicial */ } }
