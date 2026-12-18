import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

export interface JwtPayloadCustom {
  id: string;
  rol: string;
}

// Extensión opcional pero recomendada del tipo Request de Express
declare global {
  namespace Express {
    interface Request {
      usuario?: JwtPayloadCustom;
    }
  }
}

export const validarJWT = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  try {
    const authorization = req.header("Authorization");

    if (!authorization) {
      res.status(401).json({
        mensaje: "Permiso denegado, necesita token de validación",
      });
      return;
    }

    const token = authorization.startsWith("Bearer ")
      ? authorization.substring(7)
      : authorization;

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      res.status(500).json({
        mensaje: "Error de configuración en el servidor (JWT_SECRET no definido)",
      });
      return;
    }

    const decoded = jwt.verify(token, secret) as JwtPayloadCustom;

    // Adjuntamos el usuario al request (ahora con soporte de TypeScript)
    req.usuario = decoded;

    next();
  } catch (error) {
    res.status(401).json({
      mensaje: "Token inválido o expirado",
    });
  }
};