import type { Request, Response } from "express";
import Ups from "../models/ups.ts";

// Crear cámara
export const crearUps = async (req: Request, res: Response) => {
  try {
    // Acepta un objeto o un arreglo de objetos
    const ups = Array.isArray(req.body) ? req.body : [req.body];

    const upsGuardados = await Ups.insertMany(ups);

    res.status(201).json({
      mensaje: `${upsGuardados.length} UPS registrado(s) correctamente`,
      ups: upsGuardados,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      mensaje: "N/S repetido",
    });
  }
};

export const obtenerUpss = async (req: Request, res: Response) => {
  try {
    const ups = await Ups.find();

    res.json(ups);
  } catch (error) {
    res.status(500).json({
      mensaje: "Error al obtener los ups",
    });
  }
};

export const obtenerUpsPorCodigo = async (req: Request, res: Response) => {
  try {
    const codigo = req.params.codigo;

    if (!codigo || Array.isArray(codigo)) {
      return res.status(400).json({
        mensaje: "Código de barras inválido",
      });
    }

    const ups = await Ups.findOne({
      num_serie: codigo,
    });

    if (!ups) {
      return res.status(404).json({
        mensaje: "No se encontró un switch con ese número de serie",
      });
    }

    res.json(ups);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      mensaje: "Error al buscar el switch",
    });
  }
};

export const obtenerUps = async (req: Request, res: Response) => {
  try {
    const ups = await Ups.findById(req.params.id);

    if (!ups) {
      return res.status(404).json({
        mensaje: "Switch no encontrado",
      });
    }

    res.json(ups);
  } catch (error) {
    res.status(500).json({
      mensaje: "Error al buscar el Switch",
    });
  }
};

export const actualizarUps = async (req: Request, res: Response) => {
  try {
    const ups = await Ups.findByIdAndUpdate(req.params.id, req.body, {
      returnDocument: "after",
    });

    if (!ups) {
      return res.status(404).json({
        mensaje: "Switch no encontrada",
      });
    }

    res.json({
      mensaje: "Switch actualizado correctamente",
      ups,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      mensaje: "Error al actualizar el ups, n/s repetido",
    });
  }
};

// Eliminar cámara
export const eliminarUps = async (req: Request, res: Response) => {
  try {
    await Ups.findByIdAndDelete(req.params.id);

    res.json({
      mensaje: "Switch eliminado",
    });
  } catch (error) {
    res.status(500).json({
      mensaje: "Error al eliminar el Switch",
    });
  }
};
