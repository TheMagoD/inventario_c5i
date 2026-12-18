import { Router } from "express";

import {
  crearLicencia,
  obtenerLicencias,
  obtenerLicencia,
  actualizarLicencia,
  eliminarLicencia,
  obtenerLicenciaPorCodigo,
} from "../controllers/licencia.controller.ts";
import { validarJWT } from "../middleware/auth.middleware.ts"; 

const router: Router = Router();

router.use(validarJWT);
router.post("/", crearLicencia);

router.get("/", obtenerLicencias);

router.get("/buscar/:codigo", obtenerLicenciaPorCodigo);

router.get("/:id", obtenerLicencia);

router.put("/:id", actualizarLicencia);

router.delete("/:id", eliminarLicencia);

export default router;
