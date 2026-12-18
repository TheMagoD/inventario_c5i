import type { Request, Response } from "express";
import Enlace from "../models/enlaces.ts";

// Crear cámara
export const crearEnlace = async (req: Request, res: Response) => {
  try {
    // 1. Inserción Masiva (Array de cámaras enviado desde el Excel)
    if (Array.isArray(req.body)) {
      if (req.body.length === 0) {
        return res.status(400).json({ mensaje: "El arreglo de cámaras está vacío." });
      }

      try {
        // ordered: false inserta todos los válidos e ignora los duplicados individuales
        const enlaces = await Enlace.insertMany(req.body, { ordered: false });

        return res.status(201).json({
          mensaje: "Enlaces registrados correctamente",
          insertados: enlaces.length,
          fallidos: 0,
          enlaces,
        });
      } catch (bulkError: any) {
        // Capturar cuando hay duplicados u otros errores en inserción masiva
        if (bulkError.name === "MongoBulkWriteError" || bulkError.code === 11000) {
          const insertados = bulkError.insertedDocs ? bulkError.insertedDocs.length : 0;
          const fallidos = req.body.length - insertados;

          return res.status(207).json({
            mensaje: "Carga masiva procesada con algunas omisiones (duplicados o datos inválidos).",
            insertados,
            fallidos,
            errores: bulkError.writeErrors?.map((e: any) => e.errmsg) || [],
          });
        }
        throw bulkError;
      }
    }

    // 2. Inserción Individual
    const camara = new Enlace(req.body);
    await camara.save();

    return res.status(201).json({
      mensaje: "Cámara registrada correctamente",
      camara,
    });

  } catch (error: any) {
    console.error("Error en crearCamara:", error);

    if (error.code === 11000) {
      return res.status(400).json({
        mensaje: "El número de serie (N/S) ya se encuentra registrado.",
        error: error.message,
      });
    }

    return res.status(500).json({
      mensaje: "Error interno del servidor al registrar el enlace",
      error: error.message,
    });
  }
};

// Obtener todas las cámaras
export const obtenerEnlaces = async (req: Request, res: Response) => {
  try {
    const enlace = await Enlace.find();

    res.json(enlace);
  } catch (error) {
    res.status(500).json({
      mensaje: "Error al obtener el enlace",
    });
  }
};

// Obtener cámara por código de barras
// El código de barras contiene el número de serie
export const obtenerEnlacePorCodigo = async (req: Request, res: Response) => {
  try {
    const codigo = req.params.codigo;

    if (!codigo || Array.isArray(codigo)) {
      return res.status(400).json({
        mensaje: "Código de barras inválido",
      });
    }

    const enlace = await Enlace.findOne({
      num_serie: codigo,
    });

    if (!enlace) {
      return res.status(404).json({
        mensaje: "No se encontró un componente con ese número de serie",
      });
    }

    res.json(enlace);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      mensaje: "Error al buscar el componente",
    });
  }
};

// Obtener cámara por ID
export const obtenerEnlace = async (req: Request, res: Response) => {
  try {
    const enlace = await Enlace.findById(req.params.id);

    if (!enlace) {
      return res.status(404).json({
        mensaje: "Enlace no encontrada",
      });
    }

    res.json(enlace);
  } catch (error) {
    res.status(500).json({
      mensaje: "Error al buscar el componente",
    });
  }
};

// Actualizar cámara
export const actualizarEnlace = async (req: Request, res: Response) => {
  try {
    const datosActualizados = { ...req.body };

    // Fuera de Exterior/C5i el campo "ubicacion" guarda un comentario o nota
    // libre, así que se respeta lo que mande el frontend. Solo si viene
    // vacío se normaliza a "N/A".
    if (
      typeof datosActualizados.ubicacion === "string" &&
      datosActualizados.ubicacion.trim() === ""
    ) {
      datosActualizados.ubicacion = "N/A";
    }

    const enlace = await Enlace.findByIdAndUpdate(
      req.params.id,
      datosActualizados,
      {
        new: true,
      },
    );

    res.json(enlace);
  } catch (error) {
    res.status(500).json({
      mensaje: "Error al actualizar el enlace, n/s repetido",
    });
  }
};

// Eliminar cámara
export const eliminarEnlace = async (req: Request, res: Response) => {
  try {
    await Enlace.findByIdAndDelete(req.params.id);

    res.json({
      mensaje: "Enlace eliminada",
    });
  } catch (error) {
    res.status(500).json({
      mensaje: "Error al eliminar el enlace",
    });
  }
};
