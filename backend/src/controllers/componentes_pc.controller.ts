import type { Request, Response } from "express";
import Componente from "../models/componentes_pc.ts";

// Crear cámara
export const crearComponente = async (req: Request, res: Response) => {
  try {
    // 1. Manejar Carga Masiva (Array de componentes)
    if (Array.isArray(req.body)) {
      if (req.body.length === 0) {
        return res.status(400).json({ mensaje: "El array de componentes está vacío." });
      }

      try {
        // ordered: false permite insertar los válidos aunque algunos fallen por N/S duplicado
        const componentes = await Componente.insertMany(req.body, { ordered: false });

        return res.status(201).json({
          mensaje: "Todos los componentes fueron registrados correctamente",
          insertados: componentes.length,
          fallidos: 0,
          componentes,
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
    const componente = new Componente(req.body);
    await componente.save();

    return res.status(201).json({
      mensaje: "Componente registrado correctamente",
      componente,
    });

  } catch (error: any) {
    console.error("Error en crearComponente:", error);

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

// Obtener todas las cámaras
export const obtenerComponentes = async (req: Request, res: Response) => {
  try {
    const componente = await Componente.find();

    res.json(componente);
  } catch (error) {
    res.status(500).json({
      mensaje: "Error al obtener componente",
    });
  }
};

// Obtener cámara por código de barras
// El código de barras contiene el número de serie
export const obtenerComponentePorCodigo = async (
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

    const componente = await Componente.findOne({
      num_serie: codigo,
    });

    if (!componente) {
      return res.status(404).json({
        mensaje: "No se encontró un componente con ese número de serie",
      });
    }

    res.json(componente);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      mensaje: "Error al buscar el componente",
    });
  }
};

// Obtener cámara por ID
export const obtenerComponente = async (req: Request, res: Response) => {
  try {
    const componente = await Componente.findById(req.params.id);

    if (!componente) {
      return res.status(404).json({
        mensaje: "Componente no encontrada",
      });
    }

    res.json(componente);
  } catch (error) {
    res.status(500).json({
      mensaje: "Error al buscar el componente",
    });
  }
};

// Actualizar cámara
export const actualizarComponente = async (req: Request, res: Response) => {
  try {
    const componente = await Componente.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
      },
    );

    res.json(componente);
  } catch (error) {
    res.status(500).json({
      mensaje: "Error al actualizar el componente, n/s repetido",
    });
  }
};

// Eliminar cámara
export const eliminarComponente = async (req: Request, res: Response) => {
  try {
    await Componente.findByIdAndDelete(req.params.id);

    res.json({
      mensaje: "Componenente eliminada",
    });
  } catch (error) {
    res.status(500).json({
      mensaje: "Error al eliminar componente",
    });
  }
};
