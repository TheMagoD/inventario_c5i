import { Router } from "express";

import {
  crearServidor,
  obtenerServidores,
  obtenerServidor,
  actualizarServidor,
  eliminarServidor,
  obtenerServidorPorCodigo,
} from "../controllers/servidores.controller.ts";

const router: Router = Router();

router.post("/", crearServidor);

router.get("/", obtenerServidores);

router.get("/buscar/:codigo", obtenerServidorPorCodigo);

router.get("/:id", obtenerServidor);

router.put("/:id", actualizarServidor);

router.delete("/:id", eliminarServidor);

export default router;
