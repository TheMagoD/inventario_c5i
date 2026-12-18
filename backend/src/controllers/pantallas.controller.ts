import type { Request, Response } from "express";
import Pantalla from "../models/pantallas.ts";

// Crear cámara
export const crearPantalla = async (req: Request, res: Response) => {
  try {
    // Acepta un objeto o un arreglo de objetos
    const pantallas = Array.isArray(req.body) ? req.body : [req.body];

    const pantallasGuardadas = await Pantalla.insertMany(pantallas);

    res.status(201).json({
      mensaje: `${pantallasGuardadas.length} pantalla(s) registrada(s) correctamente`,
      pantallas: pantallasGuardadas,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      mensaje: "N/S repetido",
    });
  }
};

// Obtener todas las cámaras
export const obtenerPantallas = async (req: Request, res: Response) => {
  try {
    const pantalla = await Pantalla.find();

    res.json(pantalla);
  } catch (error) {
    res.status(500).json({
      mensaje: "Error al obtener la pantalla",
    });
  }
};

// Obtener cámara por código de barras
// El código de barras contiene el número de serie
export const obtenerPantallaPorCodigo = async (req: Request, res: Response) => {
  try {
    const codigo = req.params.codigo;

    if (!codigo || Array.isArray(codigo)) {
      return res.status(400).json({
        mensaje: "Código de barras inválido",
      });
    }

    const pantalla = await Pantalla.findOne({
      num_serie: codigo,
    });

    if (!pantalla) {
      return res.status(404).json({
        mensaje: "No se encontró una pantalla con ese número de serie",
      });
    }

    res.json(pantalla);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      mensaje: "Error al buscar la pantalla",
    });
  }
};

// Obtener cámara por ID
export const obtenerPantalla = async (req: Request, res: Response) => {
  try {
    const pantalla = await Pantalla.findById(req.params.id);

    if (!pantalla) {
      return res.status(404).json({
        mensaje: "Pantalla no encontrada",
      });
    }

    res.json(pantalla);
  } catch (error) {
    res.status(500).json({
      mensaje: "Error al buscar la pantalla",
    });
  }
};

// Actualizar cámara
export const actualizarPantalla = async (req: Request, res: Response) => {
  try {
    const pantalla = await Pantalla.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    });

    res.json(pantalla);
  } catch (error) {
    res.status(500).json({
      mensaje: "Error al actualizar la pantalla, n/s repetido",
    });
  }
};

// Eliminar cámara
export const eliminarPantalla = async (req: Request, res: Response) => {
  try {
    await Pantalla.findByIdAndDelete(req.params.id);

    res.json({
      mensaje: "Pantalla  eliminado",
    });
  } catch (error) {
    res.status(500).json({
      mensaje: "Error al eliminar la pantalla",
    });
  }
};
