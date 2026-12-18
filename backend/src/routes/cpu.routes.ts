import { Router } from "express";

import {
  crearCpu,
  obtenerCpus,
  obtenerCpu,
  actualizarCpu,
  eliminarCpu,
  obtenerCpuPorCodigo,
} from "../controllers/cpu.controller.ts";
import { validarJWT } from "../middleware/auth.middleware.ts"; 
const router: Router = Router();

router.use(validarJWT);
// Crear CPU (individual o carga masiva)
router.post("/", crearCpu);

// Obtener todos los CPU
router.get("/", obtenerCpus);

// Buscar CPU por código de barras / número de serie
router.get("/buscar/:codigo", obtenerCpuPorCodigo);

// Obtener un CPU por ID
router.get("/:id", obtenerCpu);

// Actualizar CPU
router.put("/:id", actualizarCpu);

// Eliminar CPU
router.delete("/:id", eliminarCpu);

export default router;