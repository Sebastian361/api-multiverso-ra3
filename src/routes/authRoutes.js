const express = require("express");
const jwt = require("jsonwebtoken");
const passport = require("../config/passport");
const { verificarToken } = require("../middlewares/authMiddleware");

const router = express.Router();

const roles = new Set(["agente", "comandante", "director"]);

function seleccionarRol(usuario, solicitado) {
  if (solicitado && roles.has(solicitado)) return solicitado;
  const adminList = (process.env.ADMIN_EMAILS || "").split(",").map((value) => value.trim().toLower()).filter(Boolean);
  if (usuario.email && adminList.includes(usuario.email.toLower())) return "director";
  return "agente";
}

function firmarUsuario(usuario, solicitado) {
  const rol = seleccionarRol(usuario, solicitado);
  const payload = {
    id: usuario.id,
    nombre: usuario.nombre,
    email: usuario.email,
    proveedor: usuario.proveedor,
    rol
  };
  return { usuario: payload, token: jwt.sign(payload, process.env.SECRET_KEY, { expiresIn: "1h" }) };
}

router.get("/github", (req, res, next) => {
  if (!process.env.GITHUB_CLIENT_ID || process.env.GITHUB_CLIENT_ID.startsWith("tu_")) {
    return res.status(503).json({ error: "OAuth GitHub no configurado", detalle: "Configure GITHUB_CLIENT_ID y GITHUB_CLIENT_SECRET en .env" });
  }
  passport.authenticate("github", { scope: ["user:email"], state: req.query.rol || "agente" })(req, res, next);
});

router.get("/github/callback", passport.authenticate("github", { session: false, failureRedirect: "/?oauth_error=github" }), (req, res) => {
  const solicitado = req.query.state || req.query.rol;
  const resultado = firmarUsuario(req.user, solicitado);
  if (req.accepts(["html", "json"]) === "json") return res.status(200).json(resultado);
  res.redirect(`/?token=${encodeURIComponent(resultado.token)}`);
});

router.get("/google", (req, res, next) => {
  if (!process.env.GOOGLE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID.startsWith("tu_")) {
    return res.status(503).json({ error: "OAuth Google no configurado", detalle: "Configure GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET en .env" });
  }
  passport.authenticate("google", { scope: ["profile", "email"], state: req.query.rol || "agente" })(req, res, next);
});

router.get("/google/callback", passport.authenticate("google", { session: false, failureRedirect: "/?oauth_error=google" }), (req, res) => {
  const solicitado = req.query.state || req.query.rol;
  const resultado = firmarUsuario(req.user, solicitado);
  if (req.accepts(["html", "json"]) === "json") return res.status(200).json(resultado);
  res.redirect(`/?token=${encodeURIComponent(resultado.token)}`);
});

router.post("/cambiar-rol", verificarToken, (req, res) => {
  const rol = req.body && req.body.rol;
  if (!roles.has(rol)) return res.status(400).json({ error: "Rol inválido", rolesPermitidos: ["agente", "comandante", "director"] });
  const usuario = { ...req.usuario, rol };
  const token = jwt.sign(usuario, process.env.SECRET_KEY, { expiresIn: "1h" });
  res.json({ token, usuario });
});

router.post("/demo/token", (req, res) => {
  const rol = req.body && req.body.rol;
  const nombre = req.body && req.body.nombre;
  if (!roles.has(rol) || typeof nombre !== "string" || !nombre.trim()) {
    return res.status(400).json({ error: "Se requieren nombre y un rol válido" });
  }
  const usuario = {
    id: `demo-${Date.now()}`,
    nombre: nombre.trim(),
    email: `${nombre.trim().toLowerCase().replace(/\s+/g, ".")}@demo.local`,
    proveedor: "demo",
    rol
  };
  const token = jwt.sign(usuario, process.env.SECRET_KEY, { expiresIn: "1h" });
  res.status(200).json({ token, usuario });
});

router.get("/perfil", verificarToken, (req, res) => res.json({ usuario: req.usuario }));

module.exports = router;
