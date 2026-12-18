import type { Request, Response } from "express";
import Servidor from "../models/servidores.ts";

// Crear cámara
export const crearServidor = async (req: Request, res: Response) => {
  try {
    // 1. Inserción Masiva (Array de cámaras enviado desde el Excel)
    if (Array.isArray(req.body)) {
      if (req.body.length === 0) {
        return res.status(400).json({ mensaje: "El arreglo de cámaras está vacío." });
      }

      try {
        // ordered: false inserta todos los válidos e ignora los duplicados individuales
        const servidores = await Servidor.insertMany(req.body, { ordered: false });

        return res.status(201).json({
          mensaje: "Servidores registradas correctamente",
          insertados: servidores.length,
          fallidos: 0,
          servidores,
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
    const camara = new Servidor(req.body);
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
export const obtenerServidores = async (req: Request, res: Response) => {
  try {
    const servidor = await Servidor.find();

    res.json(servidor);
  } catch (error) {
    res.status(500).json({
      mensaje: "Error al obtener el servidor",
    });
  }
};

// Obtener cámara por código de barras
// El código de barras contiene el número de serie
export const obtenerServidorPorCodigo = async (req: Request, res: Response) => {
  try {
    const codigo = req.params.codigo;

    if (!codigo || Array.isArray(codigo)) {
      return res.status(400).json({
        mensaje: "Código de barras inválido",
      });
    }

    const servidor = await Servidor.findOne({
      num_serie: codigo,
    });

    if (!servidor) {
      return res.status(404).json({
        mensaje: "No se encontró un servidor con ese número de serie",
      });
    }

    res.json(servidor);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      mensaje: "Error al buscar el servidor",
    });
  }
};

// Obtener cámara por ID
export const obtenerServidor = async (req: Request, res: Response) => {
  try {
    const servidor = await Servidor.findById(req.params.id);

    if (!servidor) {
      return res.status(404).json({
        mensaje: "Servidor no encontrado",
      });
    }

    res.json(servidor);
  } catch (error) {
    res.status(500).json({
      mensaje: "Error al buscar el servidor",
    });
  }
};

// Actualizar cámara
export const actualizarServidor = async (req: Request, res: Response) => {
  try {
    const servidor = await Servidor.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    });

    res.json(servidor);
  } catch (error) {
    res.status(500).json({
      mensaje: "Error al actualizar el dispositivo, n/s repetido",
    });
  }
};

// Eliminar cámara
export const eliminarServidor = async (req: Request, res: Response) => {
  try {
    await Servidor.findByIdAndDelete(req.params.id);

    res.json({
      mensaje: "Servidor  eliminado",
    });
  } catch (error) {
    res.status(500).json({
      mensaje: "Error al eliminar el dispositivo",
    });
  }
};
