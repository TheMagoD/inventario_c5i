import { Router } from "express";

import {
  crearSwitch,
  obtenerSwitches,
  obtenerSwitch,
  actualizarSwitch,
  eliminarSwitch,
  obtenerSwitchPorCodigo,
} from "../controllers/swtich.controller.ts";
import { validarJWT } from "../middleware/auth.middleware.ts"; 

const router: Router = Router();

router.use(validarJWT);
router.post("/", crearSwitch);

router.get("/", obtenerSwitches);

router.get("/buscar/:codigo", obtenerSwitchPorCodigo);

router.get("/:id", obtenerSwitch);

router.put("/:id", actualizarSwitch);

router.delete("/:id", eliminarSwitch);

export default router;
