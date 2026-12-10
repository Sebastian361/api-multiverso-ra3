const heroes = [
  { id: 1, nombre: "Ariadna Sol", alias: "Nova", universo: "Terra-Prime", nivelPoder: 92, especialidad: "Manipulación energética", estado: "disponible", imagen: "https://api.dicebear.com/9.x/bottts/svg?seed=Nova" },
  { id: 2, nombre: "Kael Voss", alias: "Cero", universo: "Nexus-7", nivelPoder: 88, especialidad: "Viaje dimensional", estado: "disponible", imagen: "https://api.dicebear.com/9.x/bottts/svg?seed=Cero" },
  { id: 3, nombre: "Maya Chen", alias: "Espectra", universo: "Orion-Delta", nivelPoder: 76, especialidad: "Camuflaje cuántico", estado: "en_mision", imagen: "https://api.dicebear.com/9.x/bottts/svg?seed=Espectra" }
];

const misiones = [
  { id: 101, titulo: "Rescate en el Nexo", nivelRiesgo: "Alto", universoDestino: "Nexus-7", estado: "pendiente", heroesAsignados: [], artefactosAsignados: [] },
  { id: 102, titulo: "Evacuación Solar", nivelRiesgo: "Crítico", universoDestino: "Terra-Prime", estado: "activa", heroesAsignados: [3], artefactosAsignados: [201] },
  { id: 103, titulo: "Cartografía de Orion", nivelRiesgo: "Medio", universoDestino: "Orion-Delta", estado: "pendiente", heroesAsignados: [], artefactosAsignados: [] }
];

const artefactos = [
  { id: 201, nombre: "Cristal Astral", origen: "Nexus-7", nivelPoder: 95, tipo: "Fuente de energía", disponible: false },
  { id: 202, nombre: "Báculo Temporal", origen: "Terra-Prime", nivelPoder: 84, tipo: "Manipulación temporal", disponible: true },
  { id: 203, nombre: "Llave Dimensional", origen: "Orion-Delta", nivelPoder: 72, tipo: "Portal", disponible: true }
];

module.exports = { heroes, misiones, artefactos };
