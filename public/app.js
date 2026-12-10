let token = null;
let usuario = null;
let activeTab = "heroes";
let data = { heroes: [], misiones: [], artefactos: [] };
let selectedHeroes = new Map();
let selectedArtifacts = new Map();

const $ = (selector) => document.querySelector(selector);
async function api(path, options = {}) {
  const { auth = true, ...fetchOptions } = options;
  const headers = { "Content-Type": "application/json", ...(fetchOptions.headers || {}) };
  const hasExplicitAuthorization = Object.keys(headers).some((name) => name.toLowerCase() === "authorization");
  if (auth && token && !hasExplicitAuthorization) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(path, { ...fetchOptions, headers });
  const text = await response.text();
  let body;
  try { body = text ? JSON.parse(text) : {}; } catch { body = { raw: text }; }
  return { status: response.status, body };
}
function alertMessage(message, type = "success") {
  const box = $("#alertBox");
  box.textContent = message;
  box.className = `alert ${type}`;
  setTimeout(() => box.classList.add("hidden"), 5000);
}
function decodeJwt(value) {
  try {
    const parts = value.split(".");
    return { header: JSON.parse(atob(parts[0].replace(/-/g, "+").replace(/_/g, "/"))), payload: JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/"))) };
  } catch { return { header: {}, payload: {} }; }
}
function updateJwtView() {
  $("#tokenView").value = token || "";
  const decoded = token ? decodeJwt(token) : { header: {}, payload: {} };
  $("#headerView").textContent = JSON.stringify(decoded.header, null, 2);
  $("#payloadView").textContent = JSON.stringify(decoded.payload, null, 2);
}

async function init() {
  const urlToken = new URLSearchParams(location.search).get("token");
  token = urlToken || localStorage.getItem("multiverso_token");
  if (urlToken) {
    localStorage.setItem("multiverso_token", urlToken);
    history.replaceState({}, "", "/");
  }
  if (!token) return showLogin();

  const profile = await api("/api/auth/perfil");
  if (profile.status !== 200) {
    localStorage.removeItem("multiverso_token");
    token = null;
    showLogin();
    alertMessage("Sesión expirada. Inicia sesión nuevamente.", "error");
    return;
  }
  usuario = profile.body.usuario;
  showApp();
}
function showLogin() {
  $("#loginScreen").classList.remove("hidden");
  $("#appScreen").classList.add("hidden");
}
function showApp() {
  $("#loginScreen").classList.add("hidden");
  $("#appScreen").classList.remove("hidden");
  $("#userName").textContent = usuario.nombre;
  $("#roleBadge").textContent = usuario.rol.toUpperCase();
  updateJwtView();
  loadData();
}

async function loadData() {
  for (const resource of ["heroes", "misiones", "artefactos"]) {
    const response = await api(`/api/${resource}`);
    if (response.status === 200) data[resource] = response.body;
  }
  renderMissionSelect();
  renderCards();
}
function renderMissionSelect() {
  $("#missionSelect").innerHTML = data.misiones.map((m) => `<option value="${m.id}">${m.id} - ${m.titulo}</option>`).join("");
}
function renderCards() {
  const titles = { heroes: "Héroes", misiones: "Misiones", artefactos: "Artefactos" };
  $("#sectionTitle").textContent = titles[activeTab];
  const cards = $("#cards");
  if (activeTab === "heroes") {
    cards.innerHTML = data.heroes.map((h) => `<article class="card ${selectedHeroes.has(h.id) ? "selected" : ""}">
      <img src="${h.imagen}" alt="${h.alias}"><h3>${h.nombre}</h3><p>${h.alias} · ${h.universo}<br>Poder ${h.nivelPoder} · ${h.estado}</p>
      <button data-select-hero="${h.id}">${selectedHeroes.has(h.id) ? "Quitar selección" : "Seleccionar para despliegue"}</button></article>`).join("");
  } else if (activeTab === "artefactos") {
    cards.innerHTML = data.artefactos.map((a) => `<article class="card ${selectedArtifacts.has(a.id) ? "selected" : ""}">
      <h3>${a.nombre}</h3><p>ID ${a.id} · ${a.origen}<br>Poder ${a.nivelPoder} · ${a.disponible ? "Disponible" : "Asignado"} · ${a.tipo}</p>
      <button data-select-artifact="${a.id}">${selectedArtifacts.has(a.id) ? "Quitar selección" : "Seleccionar para despliegue"}</button></article>`).join("");
  } else {
    cards.innerHTML = data.misiones.map((m) => `<article class="card"><h3>${m.titulo}</h3><p>ID ${m.id} · ${m.universoDestino}<br>Riesgo ${m.nivelRiesgo} · ${m.estado}</p><p>Héroes: ${m.heroesAsignados.length} · Artefactos: ${m.artefactosAsignados.length}</p></article>`).join("");
  }
}
function updateSelection() {
  $("#heroCount").textContent = selectedHeroes.size;
  $("#artifactCount").textContent = selectedArtifacts.size;
  const heroPower = [...selectedHeroes.values()].reduce((sum, h) => sum + h.nivelPoder, 0);
  const artifactPower = [...selectedArtifacts.values()].reduce((sum, a) => sum + a.nivelPoder, 0);
  $("#totalPower").textContent = heroPower + artifactPower;
  const items = [...selectedHeroes.values(), ...selectedArtifacts.values()].map((item) => item.nombre || item.alias);
  $("#selectedList").textContent = items.length ? items.join(" · ") : "Sin elementos seleccionados";
}

document.addEventListener("click", (event) => {
  const tab = event.target.closest("[data-tab]");
  if (tab) {
    document.querySelectorAll(".tab").forEach((item) => item.classList.remove("active"));
    tab.classList.add("active");
    activeTab = tab.dataset.tab;
    renderCards();
  }
  const heroButton = event.target.closest("[data-select-hero]");
  if (heroButton) {
    const id = Number(heroButton.dataset.selectHero);
    const hero = data.heroes.find((item) => item.id === id);
    selectedHeroes.has(id) ? selectedHeroes.delete(id) : selectedHeroes.set(id, hero);
    updateSelection(); renderCards();
  }
  const artifactButton = event.target.closest("[data-select-artifact]");
  if (artifactButton) {
    const id = Number(artifactButton.dataset.selectArtifact);
    const artifact = data.artefactos.find((item) => item.id === id);
    selectedArtifacts.has(id) ? selectedArtifacts.delete(id) : selectedArtifacts.set(id, artifact);
    updateSelection(); renderCards();
  }
});

$("#deployBtn").addEventListener("click", async () => {
  if (!selectedHeroes.size && !selectedArtifacts.size) return alertMessage("Selecciona al menos un héroe o artefacto.", "error");
  const response = await api("/api/despliegues", { method: "POST", body: JSON.stringify({
    misionId: Number($("#missionSelect").value),
    heroesIds: [...selectedHeroes.keys()],
    artefactosIds: [...selectedArtifacts.keys()]
  }) });
  if (response.status === 201) {
    alertMessage(`201 - Despliegue confirmado: ${response.body.mensaje}`, "success");
    selectedHeroes.clear(); selectedArtifacts.clear(); updateSelection(); await loadData();
  } else if (response.status === 403) alertMessage(`403 - Acceso denegado: rol ${response.body.rolActual || "agente"}`, "error");
  else alertMessage(`${response.status} - ${response.body.error || "Error en despliegue"}`, "error");
});
$("#logoutBtn").addEventListener("click", () => { localStorage.removeItem("multiverso_token"); location.reload(); });

document.querySelectorAll("[data-test]").forEach((button) => button.addEventListener("click", async () => {
  const test = button.dataset.test;
  let response;
  if (test === "none") response = await api("/api/heroes", { auth: false });
  else if (test === "altered") response = await api("/api/heroes", { headers: { Authorization: `Bearer ${token}alterado` } });
  else {
    const role = test === "agent" ? "agente" : "director";
    const demo = await api("/api/auth/demo/token", { method: "POST", body: JSON.stringify({ nombre: `Prueba ${role}`, rol: role }) });
    if (demo.status !== 200) response = demo;
    else response = await api("/api/despliegues", { headers: { Authorization: `Bearer ${demo.body.token}` }, method: "POST", body: JSON.stringify({ misionId: data.misiones[0].id, heroesIds: [data.heroes[0].id], artefactosIds: [] }) });
  }
  $("#rawResponse").textContent = `HTTP ${response.status}\n${JSON.stringify(response.body, null, 2)}`;
}));

init();
