require("dotenv").config();
const express = require("express");
const cors = require("cors");
const session = require("express-session");
const passport = require("./src/config/passport");
const authRoutes = require("./src/routes/authRoutes");
const multiversoRoutes = require("./src/routes/multiversoRoutes");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(session({
  secret: process.env.SECRET_KEY || "session-secret",
  resave: false,
  saveUninitialized: false
}));
app.use(passport.initialize());
app.use(passport.session());

app.use(express.static("public"));
app.use("/auth", authRoutes);
app.use("/api/auth", authRoutes);
app.get("/api/version", (req, res) => {
  res.json({
    servicio: "API del Multiverso",
    version: "1.1.0",
    entorno: "docker",
    estado: "operativo"
  });
});
app.use("/api", multiversoRoutes);

app.use((req, res) => res.status(404).json({ error: "Ruta no encontrada" }));

if (require.main === module) {
  const port = process.env.PORT || 3000;
  app.listen(port, () => console.log(`API del Multiverso escuchando en http://localhost:${port}`));
}

module.exports = app;
