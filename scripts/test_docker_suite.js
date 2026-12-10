require("dotenv").config();

const jwt = require("jsonwebtoken");
const { performance } = require("node:perf_hooks");

const baseUrl = process.env.TEST_BASE_URL || "http://localhost:3000";
const secret = process.env.SECRET_KEY;

if (!secret) {
  console.error("Falta SECRET_KEY. Configure .env con el mismo secreto usado por el contenedor.");
  process.exit(1);
}

function createToken(rol) {
  return jwt.sign({
    id: `test-${rol}`,
    nombre: `Prueba ${rol}`,
    email: `${rol}@test.local`,
    proveedor: "test",
    rol
  }, secret, { expiresIn: "5m" });
}

async function request(path, { method = "GET", token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const response = await fetch(new URL(path, baseUrl), {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const text = await response.text();
  let responseBody;
  try {
    responseBody = text ? JSON.parse(text) : null;
  } catch {
    responseBody = text;
  }
  return { status: response.status, body: responseBody };
}

function expectStatus(label, result, expectedStatus) {
  if (result.status !== expectedStatus) {
    throw new Error(`${label}: se esperaba ${expectedStatus}, se recibió ${result.status}. Respuesta: ${JSON.stringify(result.body)}`);
  }
}

async function runFunctionalTests() {
  const version = await request("/api/version");
  expectStatus("Versión del servicio", version, 200);
  if (
    version.body.version !== "1.1.0" ||
    version.body.servicio !== "API del Multiverso" ||
    version.body.entorno !== "docker" ||
    version.body.estado !== "operativo"
  ) {
    throw new Error(`Respuesta de /api/version inesperada: ${JSON.stringify(version.body)}`);
  }

  const agentToken = createToken("agente");
  const directorToken = createToken("director");

  expectStatus("GET héroes sin token", await request("/api/heroes"), 401);

  const signedToken = createToken("agente");
  const lastCharacter = signedToken[signedToken.length - 1];
  const tamperedToken = `${signedToken.slice(0, -1)}${lastCharacter === "a" ? "b" : "a"}`;
  expectStatus("GET héroes con token alterado", await request("/api/heroes", { token: tamperedToken }), 401);

  const heroes = await request("/api/heroes", { token: agentToken });
  expectStatus("GET héroes con agente", heroes, 200);
  if (!Array.isArray(heroes.body) || heroes.body.length === 0) {
    throw new Error("GET /api/heroes no devolvió una lista de héroes.");
  }

  expectStatus("GET héroe inexistente", await request("/api/heroes/9999", { token: agentToken }), 404);
  expectStatus("POST despliegue inválido", await request("/api/despliegues", {
    method: "POST",
    token: directorToken,
    body: {}
  }), 400);

  const deployment = { misionId: 101, heroesIds: [1], artefactosIds: [202] };
  expectStatus("POST despliegue como agente", await request("/api/despliegues", {
    method: "POST",
    token: agentToken,
    body: deployment
  }), 403);
  expectStatus("POST despliegue como director", await request("/api/despliegues", {
    method: "POST",
    token: directorToken,
    body: deployment
  }), 201);

  console.log("Pruebas funcionales e integración aprobadas:");
  console.log("- GET /api/version: 200 (v1.1.0)");
  console.log("- Sin token / token alterado: 401");
  console.log("- Lectura válida / recurso inexistente: 200 / 404");
  console.log("- Despliegue inválido / agente / director: 400 / 403 / 201");
}

async function runLoadTest() {
  const agentToken = createToken("agente");
  const directorToken = createToken("director");
  const requests = [];

  for (let index = 0; index < 14; index += 1) {
    requests.push({ label: `lectura válida ${index + 1}`, expected: 200, run: () => request("/api/heroes", { token: agentToken }) });
  }
  for (let index = 0; index < 13; index += 1) {
    requests.push({ label: `lectura sin token ${index + 1}`, expected: 401, run: () => request("/api/heroes") });
  }
  for (let index = 0; index < 13; index += 1) {
    requests.push({
      label: `despliegue inválido ${index + 1}`,
      expected: 400,
      run: () => request("/api/despliegues", { method: "POST", token: directorToken, body: {} })
    });
  }

  const startedAt = performance.now();
  const results = await Promise.all(requests.map(async (test) => {
    const requestStartedAt = performance.now();
    const result = await test.run();
    return {
      label: test.label,
      expected: test.expected,
      status: result.status,
      latencyMs: performance.now() - requestStartedAt
    };
  }));
  const elapsedMs = performance.now() - startedAt;
  const failures = results.filter((result) => result.status !== result.expected || result.status >= 500);
  if (failures.length) {
    throw new Error(`Prueba de carga detectó ${failures.length} respuesta(s) inesperada(s): ${JSON.stringify(failures)}`);
  }

  const averageLatencyMs = results.reduce((sum, result) => sum + result.latencyMs, 0) / results.length;
  const maximumLatencyMs = Math.max(...results.map((result) => result.latencyMs));
  console.log(`Prueba de carga aprobada: ${results.length} solicitudes concurrentes, 0 respuestas 5xx.`);
  console.log(`Tiempo total: ${elapsedMs.toFixed(2)} ms; latencia promedio: ${averageLatencyMs.toFixed(2)} ms; máxima: ${maximumLatencyMs.toFixed(2)} ms.`);
}

async function main() {
  try {
    await runFunctionalTests();
    await runLoadTest();
    console.log(`Suite completada contra ${baseUrl}`);
  } catch (error) {
    console.error(`Suite Docker fallida: ${error.message}`);
    process.exitCode = 1;
  }
}

main();
