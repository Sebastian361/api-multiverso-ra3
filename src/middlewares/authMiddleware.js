const jwt = require("jsonwebtoken");

function verificarToken(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Acceso denegado: token no proporcionado" });
  }
  const token = header.slice(7).trim();
  try {
    req.usuario = jwt.verify(token, process.env.SECRET_KEY);
    return next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({ error: "Token expirado", detalle: error.message });
    }
    return res.status(401).json({ error: "Token inválido o alterado", detalle: error.message });
  }
}

function autorizarRoles(...rolesPermitidos) {
  return (req, res, next) => {
    if (!req.usuario || !rolesPermitidos.includes(req.usuario.rol)) {
      return res.status(403).json({
        error: "Permisos insuficientes para realizar esta operación",
        rolActual: req.usuario ? req.usuario.rol : null,
        rolesRequeridos: rolesPermitidos
      });
    }
    next();
  };
}

module.exports = { verificarToken, autorizarRoles };
