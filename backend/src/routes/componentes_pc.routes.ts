import { Router } from "express";

import {
  crearComponente,
  obtenerComponentes,
  obtenerComponente,
  actualizarComponente,
  eliminarComponente,
  obtenerComponentePorCodigo,
} from "../controllers/componentes_pc.controller.ts";
import { validarJWT } from "../middleware/auth.middleware.ts"; 

const router: Router = Router();

router.use(validarJWT);
// Crear cámara y generar código de barras
router.post("/", crearComponente);

// Obtener todas las cámaras
router.get("/", obtenerComponentes);

// Buscar cámara por código de barras / número de serie
router.get("/buscar/:codigo", obtenerComponentePorCodigo);

// Obtener una cámara por ID
router.get("/:id", obtenerComponente);

// Actualizar cámara
router.put("/:id", actualizarComponente);

// Eliminar cámara
router.delete("/:id", eliminarComponente);

export default router;
