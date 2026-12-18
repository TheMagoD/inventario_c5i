import type { Request, Response, NextFunction } from "express";
import Usuario from "../models/usuario.ts"

export const esAdmin = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const usuarioToken = (req as any).usuario;

        if (!usuarioToken || (!usuarioToken.id && !usuarioToken._id)) {
            res.status(401).json({
                mensaje: "Usuario no autenticado"
            });
            return;
        }

        // Obtener el ID del payload del token (soporta .id o ._id)
        const userId = usuarioToken.id || usuarioToken._id;

        // Consultar la base de datos en tiempo real para verificar el rol actual
        const usuarioBD = await Usuario.findById(userId);

        if (!usuarioBD) {
            res.status(401).json({
                mensaje: "El usuario ya no existe en la base de datos"
            });
            return;
        }

        // Si el rol ya no es admin en la BD, se bloquea la petición
        if (usuarioBD.rol !== "admin") {
            res.status(403).json({
                mensaje: "Tus permisos han cambiado. Ya no tienes rol de Administrador."
            });
            return;
        }

        next();
    } catch (error) {
        res.status(500).json({
            mensaje: "Error al verificar los permisos del usuario"
        });
    }
};