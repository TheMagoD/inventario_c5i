import type { Request, Response } from "express";
import Licencia from "../models/licencias.ts";

// Crear cámara
export const crearLicencia = async (req: Request, res: Response) => {
  try {
    // Acepta un objeto o un arreglo de objetos
    const licencias = Array.isArray(req.body) ? req.body : [req.body];

    const licenciasGuardadas =
      await Licencia.insertMany(licencias);

    res.status(201).json({
      mensaje: `${licenciasGuardadas.length} licencias(es) registrado(s) correctamente`,
      licencias: licenciasGuardadas,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      mensaje: "N/S repetido",
    });
  }
};

// Obtener todas las cámaras
export const obtenerLicencias = async (
  req: Request,
  res: Response,
) => {
  try {
    const licencia = await Licencia.find();

    res.json(licencia);
  } catch (error) {
    res.status(500).json({
      mensaje: "Error al obtener las licencias",
    });
  }
};

// Obtener cámara por código de barras
// El código de barras contiene el número de serie
export const obtenerLicenciaPorCodigo = async (
  req: Request,
  res: Response,
) => {
  try {
    const codigo = req.params.codigo;

    if (!codigo || Array.isArray(codigo)) {
      return res.status(400).json({
        mensaje: "Código de barras inválido",
      });
    }

    const licencia = await Licencia.findOne({
      num_serie: codigo,
    });

    if (!licencia) {
      return res.status(404).json({
        mensaje: "No se encontró una licencia con ese número de serie",
      });
    }

    res.json(licencia);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      mensaje: "Error al buscar la licencia",
    });
  }
};

// Obtener cámara por ID
export const obtenerLicencia = async (req: Request, res: Response) => {
  try {
    const licencia = await Licencia.findById(req.params.id);

    if (!licencia) {
      return res.status(404).json({
        mensaje: "Licencia no encontrada",
      });
    }

    res.json(licencia);
  } catch (error) {
    res.status(500).json({
      mensaje: "Error al buscar la licencia",
    });
  }
};

// Actualizar intercomunicador
export const actualizarLicencia = async (
  req: Request,
  res: Response,
) => {
  try {
    const { area, ubicacion, ...restoDatos } = req.body;

    let updateQuery;

    if (area === "Exterior") {
      // Si es exterior, actualizamos todos los campos incluyendo la ubicación
      updateQuery = {
        $set: {
          ...restoDatos,
          area,
          ubicacion,
        },
      };
    } else {
      // Si NO es exterior, actualizamos los datos y eliminamos explícitamente el campo ubicación de la BD
      updateQuery = {
        $set: {
          ...restoDatos,
          area,
        },
        $unset: {
          ubicacion: "",
        },
      };
    }

    const intercomunicador = await Licencia.findByIdAndUpdate(
      req.params.id,
      updateQuery,
      {
        new: true,
        runValidators: true,
      },
    );

    if (!intercomunicador) {
      return res.status(404).json({
        mensaje: "Intercomunicador no encontrado",
      });
    }

    res.json({
      mensaje: "Intercomunicador actualizado correctamente",
      intercomunicador,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      mensaje: "Error al actualizar el intercomunicador, n/s repetido",
    });
  }
};

// Eliminar cámara
export const eliminarLicencia = async (req: Request, res: Response) => {
  try {
    await Licencia.findByIdAndDelete(req.params.id);

    res.json({
      mensaje: "Licencia eliminada",
    });
  } catch (error) {
    res.status(500).json({
      mensaje: "Error al eliminar el intercomunicador",
    });
  }
};
