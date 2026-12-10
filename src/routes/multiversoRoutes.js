const express = require("express");
const { heroes, misiones, artefactos } = require("../data/multiversoData");
const { verificarToken, autorizarRoles } = require("../middlewares/authMiddleware");

const router = express.Router();
router.get("/version", (req, res) => {
  res.json({
    servicio: "API del Multiverso",
    version: "1.1.0",
    entorno: "docker",
    estado: "operativo"
  });
});

router.use(verificarToken);

const escribir = autorizarRoles("director", "comandante");
const estadosHeroe = new Set(["disponible", "en_mision"]);
const riesgos = new Set(["Bajo", "Medio", "Alto", "Crítico"]);
const estadosMision = new Set(["pendiente", "activa", "completada"]);

function obtener(array, id) {
  const numero = Number(id);
  return array.find((item) => item.id === numero);
}
function enteroPositivo(value) {
  return Number.isInteger(value) && value > 0;
}

router.get("/heroes", (req, res) => res.json(heroes));
router.get("/heroes/:id", (req, res) => {
  const item = obtener(heroes, req.params.id);
  if (!item) return res.status(404).json({ error: "Héroe no encontrado" });
  res.json(item);
});
router.post("/heroes", escribir, (req, res) => {
  const b = req.body;
  if (!b.nombre || !b.alias || !b.universo || !enteroPositivo(b.nivelPoder) || b.nivelPoder > 100 || !b.especialidad || !estadosHeroe.has(b.estado)) {
    return res.status(400).json({ error: "Datos de héroe inválidos" });
  }
  const item = { id: heroes.length ? Math.max(...heroes.map((h) => h.id)) + 1 : 1, nombre: b.nombre, alias: b.alias, universo: b.universo, nivelPoder: b.nivelPoder, especialidad: b.especialidad, estado: b.estado, imagen: b.imagen || `https://api.dicebear.com/9.x/bottts/svg?seed=${encodeURIComponent(b.alias)}` };
  heroes.push(item);
  res.status(201).json(item);
});
router.put("/heroes/:id", escribir, (req, res) => {
  const item = obtener(heroes, req.params.id);
  if (!item) return res.status(404).json({ error: "Héroe no encontrado" });
  if (!req.body.nombre || !req.body.alias || !req.body.universo || !enteroPositivo(req.body.nivelPoder) || req.body.nivelPoder > 100 || !req.body.especialidad || !estadosHeroe.has(req.body.estado)) {
    return res.status(400).json({ error: "Datos de héroe inválidos" });
  }
  Object.assign(item, req.body);
  res.json(item);
});
router.patch("/heroes/:id", escribir, (req, res) => {
  const item = obtener(heroes, req.params.id);
  if (!item) return res.status(404).json({ error: "Héroe no encontrado" });
  if (req.body.nivelPoder !== undefined && (!enteroPositivo(req.body.nivelPoder) || req.body.nivelPoder > 100)) return res.status(400).json({ error: "nivelPoder inválido" });
  if (req.body.estado !== undefined && !estadosHeroe.has(req.body.estado)) return res.status(400).json({ error: "estado inválido" });
  Object.assign(item, req.body);
  res.json(item);
});

router.get("/misiones", (req, res) => res.json(misiones));
router.get("/misiones/:id", (req, res) => {
  const item = obtener(misiones, req.params.id);
  if (!item) return res.status(404).json({ error: "Misión no encontrada" });
  res.json(item);
});
router.post("/misiones", escribir, (req, res) => {
  const b = req.body;
  if (!b.titulo || !riesgos.has(b.nivelRiesgo) || !b.universoDestino || !estadosMision.has(b.estado) || !Array.isArray(b.heroesAsignados) || !Array.isArray(b.artefactosAsignados)) {
    return res.status(400).json({ error: "Datos de misión inválidos" });
  }
  const item = { id: misiones.length ? Math.max(...misiones.map((m) => m.id)) + 1 : 1, titulo: b.titulo, nivelRiesgo: b.nivelRiesgo, universoDestino: b.universoDestino, estado: b.estado, heroesAsignados: b.heroesAsignados, artefactosAsignados: b.artefactosAsignados };
  misiones.push(item);
  res.status(201).json(item);
});
router.put("/misiones/:id", escribir, (req, res) => {
  const item = obtener(misiones, req.params.id);
  if (!item) return res.status(404).json({ error: "Misión no encontrada" });
  const b = req.body;
  if (!b.titulo || !riesgos.has(b.nivelRiesgo) || !b.universoDestino || !estadosMision.has(b.estado) || !Array.isArray(b.heroesAsignados) || !Array.isArray(b.artefactosAsignados)) return res.status(400).json({ error: "Datos de misión inválidos" });
  Object.assign(item, b);
  res.json(item);
});
router.patch("/misiones/:id/asignar", escribir, (req, res) => {
  const item = obtener(misiones, req.params.id);
  if (!item) return res.status(404).json({ error: "Misión no encontrada" });
  if (req.body.heroesIds !== undefined && !Array.isArray(req.body.heroesIds)) return res.status(400).json({ error: "heroesIds debe ser un arreglo" });
  if (req.body.artefactosIds !== undefined && !Array.isArray(req.body.artefactosIds)) return res.status(400).json({ error: "artefactosIds debe ser un arreglo" });
  if (req.body.heroesIds) item.heroesAsignados = req.body.heroesIds;
  if (req.body.artefactosIds) item.artefactosAsignados = req.body.artefactosIds;
  res.json(item);
});

router.get("/artefactos", (req, res) => res.json(artefactos));
router.get("/artefactos/:id", (req, res) => {
  const item = obtener(artefactos, req.params.id);
  if (!item) return res.status(404).json({ error: "Artefacto no encontrado" });
  res.json(item);
});
router.post("/artefactos", escribir, (req, res) => {
  const b = req.body;
  if (!b.nombre || !b.origen || !enteroPositivo(b.nivelPoder) || b.nivelPoder > 100 || !b.tipo || typeof b.disponible !== "boolean") return res.status(400).json({ error: "Datos de artefacto inválidos" });
  const item = { id: artefactos.length ? Math.max(...artefactos.map((a) => a.id)) + 1 : 1, ...b };
  artefactos.push(item);
  res.status(201).json(item);
});
router.patch("/artefactos/:id", escribir, (req, res) => {
  const item = obtener(artefactos, req.params.id);
  if (!item) return res.status(404).json({ error: "Artefacto no encontrado" });
  if (req.body.nivelPoder !== undefined && (!enteroPositivo(req.body.nivelPoder) || req.body.nivelPoder > 100)) return res.status(400).json({ error: "nivelPoder inválido" });
  if (req.body.disponible !== undefined && typeof req.body.disponible !== "boolean") return res.status(400).json({ error: "disponible debe ser booleano" });
  Object.assign(item, req.body);
  res.json(item);
});

router.post("/despliegues", escribir, (req, res) => {
  const { misionId, heroesIds, artefactosIds } = req.body;
  if (!enteroPositivo(misionId) || !Array.isArray(heroesIds) || !heroesIds.length || !heroesIds.every(enteroPositivo) || !Array.isArray(artefactosIds) || !artefactosIds.every(enteroPositivo)) {
    return res.status(400).json({ error: "Datos de despliegue inválidos", detalle: "Se requieren misionId y arreglos válidos de heroesIds y artefactosIds" });
  }
  const mision = obtener(misiones, misionId);
  if (!mision) return res.status(404).json({ error: "Misión no encontrada" });
  const heroesFaltantes = heroesIds.filter((id) => !obtener(heroes, id));
  const artefactosFaltantes = artefactosIds.filter((id) => !obtener(artefactos, id));
  if (heroesFaltantes.length || artefactosFaltantes.length) return res.status(404).json({ error: "Uno o más recursos no existen", heroesFaltantes, artefactosFaltantes });

  heroesIds.forEach((id) => { obtener(heroes, id).estado = "en_mision"; });
  artefactosIds.forEach((id) => { obtener(artefactos, id).disponible = false; });
  mision.heroesAsignados = [...new Set([...mision.heroesAsignados, ...heroesIds])];
  mision.artefactosAsignados = [...new Set([...mision.artefactosAsignados, ...artefactosIds])];
  mision.estado = "activa";
  res.status(201).json({ mensaje: "Despliegue confirmado", mision });
});

module.exports = router;
