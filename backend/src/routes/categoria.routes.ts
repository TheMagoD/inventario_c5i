import { Router } from "express";

import {
  crearCategoria,
  obtenerCategorias,
  obtenerCategoriaPorId,
  actualizarCategoria, // <-- Importado para actualizar la categoría
  eliminarCategoria,
  agregarDispositivos,
  modificarDispositivo,
  obtenerDispositivoPorNumeroSerie,
  eliminarDispositivo,
  buscarDispositivoGlobal
} from "../controllers/categoria.controller.ts";
import { validarJWT } from "../middleware/auth.middleware.ts"; 
const router: Router = Router();

router.use(validarJWT);
router.post("/", crearCategoria);
router.get("/", obtenerCategorias);

router.get("/dispositivo/buscar/:num_serie", obtenerDispositivoPorNumeroSerie);

router.get("/:id", obtenerCategoriaPorId);
router.put("/:id", actualizarCategoria); // <-- Ruta agregada para actualizar la categoría
router.delete("/:id", eliminarCategoria); 

router.post("/:id/dispositivos", agregarDispositivos);
router.put("/:id/dispositivos/:dispositivoId", modificarDispositivo);
router.delete("/:id/dispositivos/:dispositivoId", eliminarDispositivo);

export default router;