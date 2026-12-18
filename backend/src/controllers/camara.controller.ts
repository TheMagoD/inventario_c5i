import type { Request, Response } from "express";
import Camara from "../models/camara.ts";

// Crear cámara
export const crearCamara = async (req: Request, res: Response) => {
  try {
    // 1. Inserción Masiva (Array de cámaras enviado desde el Excel)
    if (Array.isArray(req.body)) {
      if (req.body.length === 0) {
        return res.status(400).json({ mensaje: "El arreglo de cámaras está vacío." });
      }

      try {
        // ordered: false inserta todos los válidos e ignora los duplicados individuales
        const camaras = await Camara.insertMany(req.body, { ordered: false });

        return res.status(201).json({
          mensaje: "Cámaras registradas correctamente",
          insertados: camaras.length,
          fallidos: 0,
          camaras,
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
    const camara = new Camara(req.body);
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
      mensaje: "Error interno del servidor al registrar cámara",
      error: error.message,
    });
  }
};

// Obtener todas las cámaras
export const obtenerCamaras = async (req: Request, res: Response) => {
  try {
    const camaras = await Camara.find();

    res.json(camaras);
  } catch (error) {
    res.status(500).json({
      mensaje: "Error al obtener cámaras",
    });
  }
};

// Obtener cámara por código de barras
// El código de barras contiene el número de serie
export const obtenerCamaraPorCodigo = async (req: Request, res: Response) => {
  try {
    const codigo = req.params.codigo;

    if (!codigo || Array.isArray(codigo)) {
      return res.status(400).json({
        mensaje: "Código de barras inválido",
      });
    }

    const camara = await Camara.findOne({
      num_serie: codigo,
    });

    if (!camara) {
      return res.status(404).json({
        mensaje: "No se encontró una cámara con ese número de serie",
      });
    }

    res.json(camara);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      mensaje: "Error al buscar cámara",
    });
  }
};

// Obtener cámara por ID
export const obtenerCamara = async (req: Request, res: Response) => {
  try {
    const camara = await Camara.findById(req.params.id);

    if (!camara) {
      return res.status(404).json({
        mensaje: "Cámara no encontrada",
      });
    }

    res.json(camara);
  } catch (error) {
    res.status(500).json({
      mensaje: "Error al buscar cámara",
    });
  }
};

// Actualizar cámara
export const actualizarCamara = async (req: Request, res: Response) => {
  try {
    const camara = await Camara.findByIdAndUpdate(req.params.id, req.body, {
      returnDocument: "after",
    });

    if (!camara) {
      return res.status(404).json({
        mensaje: "Cámara no encontrada",
      });
    }

    res.json({
      mensaje: "Cámara actualizada correctamente",
      camara,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      mensaje: "Error al actualizar cámara, n/s repetido",
    });
  }
};

// Eliminar cámara
export const eliminarCamara = async (req: Request, res: Response) => {
  try {
    await Camara.findByIdAndDelete(req.params.id);

    res.json({
      mensaje: "Cámara eliminada",
    });
  } catch (error) {
    res.status(500).json({
      mensaje: "Error al eliminar cámara",
    });
  }
};
