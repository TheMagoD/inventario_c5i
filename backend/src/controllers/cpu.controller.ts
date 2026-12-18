import type { Request, Response } from "express";
import Cpu from "../models/cpu.ts";

// Crear CPU
export const crearCpu = async (req: Request, res: Response) => {
  try {
    // 1. Manejar Carga Masiva (Array de CPU)
    if (Array.isArray(req.body)) {
      if (req.body.length === 0) {
        return res.status(400).json({ mensaje: "El array de CPU está vacío." });
      }

      try {
        // ordered: false permite insertar los válidos aunque algunos fallen por N/S duplicado
        const cpus = await Cpu.insertMany(req.body, { ordered: false });

        return res.status(201).json({
          mensaje: "Todos los CPU fueron registrados correctamente",
          insertados: cpus.length,
          fallidos: 0,
          cpus,
        });
      } catch (bulkError: any) {
        // Si hay duplicados con { ordered: false }, Mongoose lanza un MongoBulkWriteError
        if (bulkError.name === "MongoBulkWriteError" || bulkError.code === 11000) {
          const insertados = bulkError.insertedDocs ? bulkError.insertedDocs.length : 0;
          const fallidos = req.body.length - insertados;

          return res.status(207).json({
            mensaje: "Carga masiva completada con algunas omisiones (duplicados o datos inválidos).",
            insertados,
            fallidos,
            errores: bulkError.writeErrors?.map((e: any) => e.errmsg) || [],
          });
        }
        throw bulkError; // Si es otro tipo de error, lo manda al catch principal
      }
    }

    // 2. Manejar Creación Individual
    const cpu = new Cpu(req.body);
    await cpu.save();

    return res.status(201).json({
      mensaje: "CPU registrado correctamente",
      cpu,
    });

  } catch (error: any) {
    console.error("Error en crearCpu:", error);

    // Error de clave duplicada (N/S repetido) en registro individual
    if (error.code === 11000) {
      return res.status(400).json({
        mensaje: "El número de serie (N/S) ya se encuentra registrado en la base de datos.",
        error: error.message,
      });
    }

    return res.status(500).json({
      mensaje: "Error interno del servidor al procesar el registro",
      error: error.message,
    });
  }
};

// Obtener todos los CPU
export const obtenerCpus = async (req: Request, res: Response) => {
  try {
    const cpus = await Cpu.find();

    res.json(cpus);
  } catch (error) {
    res.status(500).json({
      mensaje: "Error al obtener CPU",
    });
  }
};

// Obtener CPU por código de barras
// El código de barras contiene el número de serie
export const obtenerCpuPorCodigo = async (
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

    const cpu = await Cpu.findOne({
      num_serie: codigo,
    });

    if (!cpu) {
      return res.status(404).json({
        mensaje: "No se encontró un CPU con ese número de serie",
      });
    }

    res.json(cpu);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      mensaje: "Error al buscar el CPU",
    });
  }
};

// Obtener CPU por ID
export const obtenerCpu = async (req: Request, res: Response) => {
  try {
    const cpu = await Cpu.findById(req.params.id);

    if (!cpu) {
      return res.status(404).json({
        mensaje: "CPU no encontrado",
      });
    }

    res.json(cpu);
  } catch (error) {
    res.status(500).json({
      mensaje: "Error al buscar el CPU",
    });
  }
};

// Actualizar CPU
export const actualizarCpu = async (req: Request, res: Response) => {
  try {
    const cpu = await Cpu.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
      },
    );

    res.json(cpu);
  } catch (error) {
    res.status(500).json({
      mensaje: "Error al actualizar el CPU, n/s repetido",
    });
  }
};

// Eliminar CPU
export const eliminarCpu = async (req: Request, res: Response) => {
  try {
    await Cpu.findByIdAndDelete(req.params.id);

    res.json({
      mensaje: "CPU eliminado",
    });
  } catch (error) {
    res.status(500).json({
      mensaje: "Error al eliminar CPU",
    });
  }
};