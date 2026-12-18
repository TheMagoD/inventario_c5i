import { Router } from "express";

import {
  crearEnlace,
  obtenerEnlaces,
  obtenerEnlace,
  actualizarEnlace,
  eliminarEnlace,
  obtenerEnlacePorCodigo,
} from "../controllers/enlaces.controller.ts";
import { validarJWT } from "../middleware/auth.middleware.ts"; 

const router: Router = Router();

router.use(validarJWT);

router.post("/", crearEnlace);

router.get("/", obtenerEnlaces);

router.get("/buscar/:codigo", obtenerEnlacePorCodigo);

router.get("/:id", obtenerEnlace);

router.put("/:id", actualizarEnlace);

router.delete("/:id", eliminarEnlace);

export default router;
