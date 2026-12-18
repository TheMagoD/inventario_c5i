import type { Request, Response } from "express";
import Switch from "../models/switch.ts";

// Crear cámara
export const crearSwitch = async (req: Request, res: Response) => {
  try {
    // 1. Inserción Masiva (Array de cámaras enviado desde el Excel)
    if (Array.isArray(req.body)) {
      if (req.body.length === 0) {
        return res.status(400).json({ mensaje: "El arreglo de cámaras está vacío." });
      }

      try {
        // ordered: false inserta todos los válidos e ignora los duplicados individuales
        const switches = await Switch.insertMany(req.body, { ordered: false });

        return res.status(201).json({
          mensaje: "Switches registradoss correctamente",
          insertados: switches.length,
          fallidos: 0,
          switches,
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
    const camara = new Switch(req.body);
    await camara.save();

    return res.status(201).json({
      mensaje: "Switch registrado correctamente",
      camara,
    });

  } catch (error: any) {
    console.error("Error en crearSwitch:", error);

    if (error.code === 11000) {
      return res.status(400).json({
        mensaje: "El número de serie (N/S) ya se encuentra registrado.",
        error: error.message,
      });
    }

    return res.status(500).json({
      mensaje: "Error interno del servidor al registrar switch",
      error: error.message,
    });
  }
};

// Obtener todos los switches
export const obtenerSwitches = async (req: Request, res: Response) => {
  try {
    const switches = await Switch.find();

    res.json(switches);
  } catch (error) {
    res.status(500).json({
      mensaje: "Error al obtener los switches",
    });
  }
};

export const obtenerSwitchPorCodigo = async (req: Request, res: Response) => {
  try {
    const codigo = req.params.codigo;

    if (!codigo || Array.isArray(codigo)) {
      return res.status(400).json({
        mensaje: "Código de barras inválido",
      });
    }

    const switc = await Switch.findOne({
      num_serie: codigo,
    });

    if (!switc) {
      return res.status(404).json({
        mensaje: "No se encontró un switch con ese número de serie",
      });
    }

    res.json(switc);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      mensaje: "Error al buscar el switch",
    });
  }
};

export const obtenerSwitch = async (req: Request, res: Response) => {
  try {
    const switc = await Switch.findById(req.params.id);

    if (!switc) {
      return res.status(404).json({
        mensaje: "Switch no encontrado",
      });
    }

    res.json(switc);
  } catch (error) {
    res.status(500).json({
      mensaje: "Error al buscar el Switch",
    });
  }
};

export const actualizarSwitch = async (req: Request, res: Response) => {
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

    const switc = await Switch.findByIdAndUpdate(
      req.params.id,
      datosActualizados,
      {
        new: true,
      },
    );

    if (!switc) {
      return res.status(404).json({
        mensaje: "Switch no encontrado",
      });
    }

    res.json({
      mensaje: "Switch actualizado correctamente",
      switc,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      mensaje: "Error al actualizar el Switch, n/s repetido",
    });
  }
};

// Eliminar cámara
export const eliminarSwitch = async (req: Request, res: Response) => {
  try {
    await Switch.findByIdAndDelete(req.params.id);

    res.json({
      mensaje: "Switch eliminado",
    });
  } catch (error) {
    res.status(500).json({
      mensaje: "Error al eliminar el Switch",
    });
  }
};
