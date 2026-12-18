import { Router } from "express";

import {
  crearUnidadAlmacenamiento,
  obtenerUnidadesAlmacenamiento,
  obtenerUnidadAlmacenamiento,
  actualizarUnidadAlmacenamiento,
  eliminarUnidadAlmacenamiento,
} from "../controllers/unidad_almacenamiento.controller.ts";
import { validarJWT } from "../middleware/auth.middleware.ts"; 

const router: Router = Router();

router.use(validarJWT);
router.post("/", crearUnidadAlmacenamiento);

router.get("/", obtenerUnidadesAlmacenamiento);

router.get("/:id", obtenerUnidadAlmacenamiento);

router.put("/:id", actualizarUnidadAlmacenamiento);

router.delete("/:id", eliminarUnidadAlmacenamiento);

export default router;