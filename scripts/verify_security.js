const http = require("http");
const jwt = require("jsonwebtoken");
const app = require("../server");

const port = 3310;
const server = app.listen(port);
const base = `http://127.0.0.1:${port}`;

async function request(path, options = {}) {
  const response = await fetch(base + path, options);
  const text = await response.text();
  let body;
  try { body = JSON.parse(text); } catch { body = text; }
  return { status: response.status, body };
}

async function waitForServer() {
  for (let i = 0; i < 30; i++) {
    try { await fetch(base + "/api/heroes"); return; } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error("El servidor temporal no inició");
}

async function main() {
  await waitForServer();
  const secret = process.env.SECRET_KEY || "clave_secreta_multiverso_super_segura_2026";

  const protectedReads = await Promise.all(["heroes", "misiones", "artefactos"].map((resource) => request(`/api/${resource}`)));
  if (protectedReads.some((response) => response.status !== 401)) {
    throw new Error(`Escenario 1: GET de lectura protegida esperado 401; recibidos ${protectedReads.map((response) => response.status).join(", ")}`);
  }

  const altered = jwt.sign({ rol: "director" }, secret).slice(0, -3) + "xxx";
  const scenario2 = await request("/api/heroes", { headers: { Authorization: `Bearer ${altered}` } });
  if (scenario2.status !== 401) throw new Error(`Escenario 2: esperado 401, recibido ${scenario2.status}`);

  const scenario3 = await request("/api/auth/demo/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nombre: "Operadora Demo", rol: "director" })
  });
  if (scenario3.status !== 200 || !scenario3.body.token) throw new Error(`Escenario 3: no se generó JWT válido (${scenario3.status})`);

  const agenteToken = jwt.sign({ id: "agent", nombre: "Agente", email: "a@demo.local", proveedor: "demo", rol: "agente" }, secret, { expiresIn: "1h" });
  const scenario4 = await request("/api/despliegues", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${agenteToken}` },
    body: JSON.stringify({ misionId: 101, heroesIds: [1], artefactosIds: [202] })
  });
  if (scenario4.status !== 403) throw new Error(`Escenario 4: esperado 403, recibido ${scenario4.status}`);

  const directorToken = jwt.sign({ id: "director", nombre: "Directora", email: "d@demo.local", proveedor: "demo", rol: "director" }, secret, { expiresIn: "1h" });
  const scenario5 = await request("/api/despliegues", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${directorToken}` },
    body: JSON.stringify({ misionId: 101, heroesIds: [1], artefactosIds: [202] })
  });
  if (scenario5.status !== 201) throw new Error(`Escenario 5: esperado 201, recibido ${scenario5.status}`);

  console.log("5 escenarios de seguridad aprobados:");
  console.log("1) Sin token: 401");
  console.log("2) Token alterado: 401");
  console.log("3) JWT válido generado: 200");
  console.log("4) Agente escribiendo: 403");
  console.log("5) Director desplegando: 201");
  server.close();
}

main().catch((error) => {
  console.error(error.message);
  server.close();
  process.exit(1);
});
