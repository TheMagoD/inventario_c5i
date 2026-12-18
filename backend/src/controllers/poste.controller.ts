import type { Request, Response } from "express";
import Poste from "../models/poste.ts";

// Crear poste
export const crearPoste = async (req: Request, res: Response) => {
  try {
    // Acepta un objeto o un arreglo de objetos
    const postes = Array.isArray(req.body) ? req.body : [req.body];

    const postesGuardados = await Poste.insertMany(postes);

    res.status(201).json({
      mensaje: `${postesGuardados.length} poste(s) registrado(s) correctamente`,
      postes: postesGuardados,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      mensaje: "N/S repetido o error al crear el poste",
    });
  }
};

// Obtener todos los postes
export const obtenerPostes = async (req: Request, res: Response) => {
  try {
    const postes = await Poste.find();

    res.json(postes);
  } catch (error) {
    res.status(500).json({
      mensaje: "Error al obtener los postes",
    });
  }
};

// Obtener poste por código de barras (número de serie)
export const obtenerPostePorCodigo = async (req: Request, res: Response) => {
  try {
    const codigo = req.params.codigo;

    if (!codigo || Array.isArray(codigo)) {
      return res.status(400).json({
        mensaje: "Código de barras inválido",
      });
    }

    const poste = await Poste.findOne({
      num_serie: codigo,
    });

    if (!poste) {
      return res.status(404).json({
        mensaje: "No se encontró un Poste con ese número de serie",
      });
    }

    res.json(poste);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      mensaje: "Error al buscar el Poste",
    });
  }
};

// Obtener poste por ID
export const obtenerPoste = async (req: Request, res: Response) => {
  try {
    const poste = await Poste.findById(req.params.id);

    if (!poste) {
      return res.status(404).json({
        mensaje: "Poste no encontrado",
      });
    }

    res.json(poste);
  } catch (error) {
    res.status(500).json({
      mensaje: "Error al buscar el Poste",
    });
  }
};

// Actualizar poste
export const actualizarPoste = async (req: Request, res: Response) => {
  try {
    const poste = await Poste.findByIdAndUpdate(
      req.params.id,
      req.body, // Se actualizan num_serie, direccion, ubicacion, adquisicion, anio_adquisicion, descripcion
      {
        new: true,
        runValidators: true,
      }
    );

    if (!poste) {
      return res.status(404).json({
        mensaje: "Poste no encontrado",
      });
    }

    res.json({
      mensaje: "Poste actualizado correctamente",
      poste,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      mensaje: "Error al actualizar el Poste, n/s repetido o datos inválidos",
    });
  }
};

// Eliminar poste
export const eliminarPoste = async (req: Request, res: Response) => {
  try {
    const posteEliminado = await Poste.findByIdAndDelete(req.params.id);

    if (!posteEliminado) {
      return res.status(404).json({
        mensaje: "Poste no encontrado para eliminar",
      });
    }

    res.json({
      mensaje: "Poste eliminado correctamente",
    });
  } catch (error) {
    res.status(500).json({
      mensaje: "Error al eliminar el Poste",
    });
  }
};