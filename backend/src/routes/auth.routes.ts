import { Router } from "express";

import { registrar, login } from "../controllers/auth.controller.ts";

const router: Router = Router();

router.post("/register", registrar);

router.post("/login", login);

export default router;
