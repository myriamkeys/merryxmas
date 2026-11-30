const names = ["Neli", "Noelia", "Alfredo", "Álvaro", "Vicky", "Rumi", "Miriam"];
const storageKey = "carta-papa-noel";
const defaultData = Object.fromEntries(names.map(name => [name, [{ gift: "", link: "" }]]));

function readData() {
  try {
    const fromUrl = location.hash.slice(1);
    if (fromUrl) return JSON.parse(decodeURIComponent(escape(atob(fromUrl))));
    return JSON.parse(localStorage.getItem(storageKey)) || structuredClone(defaultData);
  } catch { return structuredClone(defaultData); }
}

let data = readData();
names.forEach(name => { if (!Array.isArray(data[name])) data[name] = [{ gift: "", link: "" }]; });
const grid = document.querySelector("#peopleGrid");

function initials(name) { return name.slice(0, 1); }
function render() {
  grid.innerHTML = names.map(name => `
    <article class="person-card" data-name="${name}">
      <div class="person-head"><div class="avatar">${initials(name)}</div><h2 class="person-name">${name}</h2><span class="wish-count"></span></div>
      <div class="gift-list">${data[name].map((item, index) => `
        <div class="gift-row">
          <input data-field="gift" data-index="${index}" value="${escapeAttr(item.gift)}" placeholder="Regalo que quiero…" aria-label="Regalo para ${name}" />
          <input data-field="link" data-index="${index}" value="${escapeAttr(item.link)}" placeholder="Pega aquí el enlace (opcional)" aria-label="Enlace del regalo para ${name}" />
          <button class="remove-gift" data-remove="${index}" type="button" aria-label="Borrar regalo">×</button>
        </div>`).join("")}</div>
      <button class="add-gift" type="button">+ Añadir otro regalo</button>
    </article>`).join("");
  updateProgress();
  grid.querySelectorAll("input").forEach(input => input.addEventListener("input", event => {
    const card = event.target.closest(".person-card"); const name = card.dataset.name; const index = Number(event.target.dataset.index);
    data[name][index][event.target.dataset.field] = event.target.value; save(); updateProgress();
  }));
  grid.querySelectorAll(".add-gift").forEach(button => button.addEventListener("click", () => { data[button.closest(".person-card").dataset.name].push({ gift: "", link: "" }); save(); render(); }));
  grid.querySelectorAll(".remove-gift").forEach(button => button.addEventListener("click", () => { const card = button.closest(".person-card"); const list = data[card.dataset.name]; if (list.length > 1) list.splice(Number(button.dataset.remove), 1); else list[0] = { gift: "", link: "" }; save(); render(); }));
}
function escapeAttr(value = "") { return String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;"); }
function save() { localStorage.setItem(storageKey, JSON.stringify(data)); }
function updateProgress() {
  const filled = names.reduce((total, name) => total + data[name].filter(item => item.gift.trim()).length, 0);
  const percent = Math.round((filled / names.length) * 100);
  document.querySelector("#progressText").textContent = `${filled} regalo${filled === 1 ? "" : "s"} apuntado${filled === 1 ? "" : "s"}`;
  document.querySelector("#progressPercent").textContent = `${percent}%`;
  document.querySelector("#progressBar").style.width = `${Math.min(percent, 100)}%`;
  names.forEach(name => { const card = document.querySelector(`[data-name="${name}"]`); if (card) { const count = data[name].filter(item => item.gift.trim()).length; card.querySelector(".wish-count").textContent = count ? `${count} deseo${count === 1 ? "" : "s"}` : ""; } });
}
function showToast(message) { const toast = document.querySelector("#toast"); toast.textContent = message; toast.classList.add("visible"); clearTimeout(showToast.timer); showToast.timer = setTimeout(() => toast.classList.remove("visible"), 2600); }
document.querySelector("#shareButton").addEventListener("click", async () => {
  const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(data))));
  const url = `${location.href.split("#")[0]}#${encoded}`;
  try { await navigator.clipboard.writeText(url); showToast("Enlace copiado. Ya puedes compartir la carta ✨"); }
  catch { prompt("Copia este enlace para compartir la carta:", url); }
});
render();
