import { Router } from "express";
import { obtenerRegionesOaxaca, obtenerRegionPorId , crearRegionOaxaca} from "../controllers/regiones.controller.ts";
import { validarJWT } from "../middleware/auth.middleware.ts"; 

const router: Router = Router();

router.use(validarJWT);
router.post("/",crearRegionOaxaca);
router.get("/", obtenerRegionesOaxaca);
router.get("/buscar/:id", obtenerRegionPorId);

export default router;