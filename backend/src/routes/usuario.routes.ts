import { Router } from "express";
import {
  obtenerUsuarios,
  obtenerUsuario,
  actualizarUsuario,
  eliminarUsuario,
} from "../controllers/usuario.controller.ts";
import { validarJWT } from "../middleware/auth.middleware.ts"; 

const router: Router = Router();

router.use(validarJWT);
router.get("/", obtenerUsuarios);
router.get("/:id", obtenerUsuario);

router.put("/:id",actualizarUsuario);

// Endpoint: DELETE /api/usuarios/:id (Eliminar usuario por ID)
router.delete("/:id" ,eliminarUsuario);

export default router;