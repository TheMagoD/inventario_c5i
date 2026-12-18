import { Router } from 'express';
import { 
  getSalidasActivas, 
  createSalida, 
  updateSalidaDispositivos,
  updateSalidaDatos,
  deleteSalida,
  cambiarUbicacionDispositivo,
  getHistorialSalidas
} from '../controllers/salida.controller.ts';
import { validarJWT } from "../middleware/auth.middleware.ts"; 

const router: Router = Router();

router.use(validarJWT);
router.get('/', getSalidasActivas);
router.post('/', createSalida);
router.put('/ubicacion-equipo', cambiarUbicacionDispositivo); 
router.get('/historial', getHistorialSalidas);
router.patch('/:id/datos', updateSalidaDatos);
router.put('/:id', updateSalidaDispositivos);
router.delete('/:id', deleteSalida);

export default router;