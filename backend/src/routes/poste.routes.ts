import { Router } from "express";

import {
  crearPoste,
  obtenerPostes,
  obtenerPoste,
  actualizarPoste,
  eliminarPoste,
  obtenerPostePorCodigo,
} from "../controllers/poste.controller.ts";
import { validarJWT } from "../middleware/auth.middleware.ts"; 
const router: Router = Router();

router.use(validarJWT);
router.post("/", crearPoste);

router.get("/", obtenerPostes);

router.get("/buscar/:codigo", obtenerPostePorCodigo);

router.get("/:id", obtenerPoste);

router.put("/:id", actualizarPoste);

router.delete("/:id", eliminarPoste);

export default router;
