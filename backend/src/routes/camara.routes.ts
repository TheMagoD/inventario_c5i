import { Router } from "express";

import {
  crearCamara,
  obtenerCamaras,
  obtenerCamara,
  actualizarCamara,
  eliminarCamara,
  obtenerCamaraPorCodigo,
} from "../controllers/camara.controller.ts";

import { validarJWT } from "../middleware/auth.middleware.ts"; 

const router: Router = Router();

router.use(validarJWT);
// Crear cámara y generar código de barras
router.post("/", crearCamara);

// Obtener todas las cámaras
router.get("/", obtenerCamaras);

// Buscar cámara por código de barras / número de serie
router.get("/buscar/:codigo", obtenerCamaraPorCodigo);

// Obtener una cámara por ID
router.get("/:id", obtenerCamara);

// Actualizar cámara
router.put("/:id", actualizarCamara);

// Eliminar cámara
router.delete("/:id", eliminarCamara);

export default router;
