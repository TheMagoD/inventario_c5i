import type { Request, Response } from "express";
import UnidadAlmacenamiento from "../models/unidad_almacenamiento.ts";

// Compara sin importar mayúsculas/minúsculas ("synology" == "Synology")
const COLACION_SIN_MAYUSCULAS = { locale: "es", strength: 2 };

const textoOpcional = (valor: unknown) => String(valor ?? "").trim();

// Marca/modelo vacíos también deben coincidir con registros anteriores
// que no tienen el campo guardado.
const filtroOpcional = (valor: string) =>
  valor === "" ? { $in: ["", null] } : valor;

// Arma el filtro que identifica un stack
const filtroStack = (datos: {
  tipo: string;
  capacidad: string;
  marca: string;
  modelo: string;
  area: string;
  adquisicion: string;
  anio_adquisicion: number;
}) => ({
  tipo: datos.tipo,
  capacidad: datos.capacidad,
  marca: filtroOpcional(datos.marca),
  modelo: filtroOpcional(datos.modelo),
  area: datos.area,
  adquisicion: datos.adquisicion,
  anio_adquisicion: datos.anio_adquisicion,
});

// Crear o "apilar" una unidad de almacenamiento.
// Si ya existe un stack con el mismo tipo + capacidad + marca + modelo +
// área + adquisición + año, se suma la cantidad al registro existente en
// vez de crear uno nuevo.
export const crearUnidadAlmacenamiento = async (
  req: Request,
  res: Response,
) => {
  try {
    // 1. Carga masiva (arreglo de filas enviado desde el Excel).
    // Cada fila se "apila": si ya existe el stack se suma la cantidad,
    // si no existe se crea (upsert).
    if (Array.isArray(req.body)) {
      if (req.body.length === 0) {
        return res.status(400).json({ mensaje: "El arreglo de unidades está vacío." });
      }

      const operaciones: any[] = [];
      let fallidos = 0;

      for (const fila of req.body) {
        const cantidadFila = Number(fila?.cantidad);
        if (!fila?.tipo || !fila?.capacidad || !(cantidadFila > 0)) {
          fallidos++;
          continue;
        }

        const marcaFila = textoOpcional(fila.marca);
        const modeloFila = textoOpcional(fila.modelo);

        const set: Record<string, string> = {};
        if (fila.ubicacion) set.ubicacion = fila.ubicacion;
        if (fila.observaciones) set.observaciones = fila.observaciones;

        operaciones.push({
          updateOne: {
            filter: filtroStack({
              tipo: fila.tipo,
              capacidad: fila.capacidad,
              marca: marcaFila,
              modelo: modeloFila,
              area: textoOpcional(fila.area) || "Oficina",
              adquisicion: textoOpcional(fila.adquisicion) || "Ninguno",
              anio_adquisicion: fila.anio_adquisicion
                ? Number(fila.anio_adquisicion)
                : new Date().getFullYear(),
            }),
            update: {
              $inc: { cantidad: cantidadFila },
              // Si el stack es nuevo se guardan marca/modelo tal como vienen
              $setOnInsert: { marca: marcaFila, modelo: modeloFila },
              ...(Object.keys(set).length > 0 ? { $set: set } : {}),
            },
            collation: COLACION_SIN_MAYUSCULAS,
            upsert: true,
          },
        });
      }

      if (operaciones.length === 0) {
        return res.status(400).json({
          mensaje: "Ninguna fila válida para registrar.",
          nuevos: 0,
          actualizados: 0,
          fallidos,
        });
      }

      const resultado = await UnidadAlmacenamiento.bulkWrite(operaciones, {
        ordered: false,
      });

      return res.status(200).json({
        mensaje: "Carga masiva de unidades procesada correctamente",
        nuevos: resultado.upsertedCount,
        actualizados: resultado.matchedCount,
        fallidos,
      });
    }

    // 2. Alta individual
    const { tipo, capacidad, cantidad, area, adquisicion, anio_adquisicion, ubicacion, observaciones } =
      req.body;

    if (!tipo || !capacidad) {
      return res.status(400).json({
        mensaje: "Tipo y capacidad son obligatorios",
      });
    }

    const cantidadNum = Number(cantidad) || 0;
    // Marca, modelo, adquisición y año forman parte de la identidad del
    // stack: un lote con distinta marca, modelo, adquisición o año NO es el
    // mismo stack, aunque coincidan tipo, capacidad y área.
    const datosStack = {
      tipo,
      capacidad,
      marca: textoOpcional(req.body.marca),
      modelo: textoOpcional(req.body.modelo),
      area: textoOpcional(area) || "Oficina",
      adquisicion: textoOpcional(adquisicion) || "N/A",
      anio_adquisicion: anio_adquisicion
        ? Number(anio_adquisicion)
        : new Date().getFullYear(),
    };

    const stackExistente = await UnidadAlmacenamiento.findOne(
      filtroStack(datosStack),
    ).collation(COLACION_SIN_MAYUSCULAS);

    if (stackExistente) {
      // La identidad del stack ya coincide por la búsqueda anterior: solo
      // se suma la cantidad y se actualizan datos secundarios
      // (ubicación/observaciones).
      stackExistente.cantidad += cantidadNum;
      if (ubicacion) stackExistente.ubicacion = ubicacion;
      if (observaciones) stackExistente.observaciones = observaciones;
      await stackExistente.save();

      return res.status(200).json({
        mensaje: `Ya existía un stack con ese tipo, capacidad, marca, modelo, adquisición y año: se sumaron ${cantidadNum} unidad(es) (${stackExistente.cantidad} en total)`,
        unidad: stackExistente,
      });
    }

    const nuevaUnidadData: typeof datosStack & {
      cantidad: number;
      ubicacion?: string;
      observaciones?: string;
    } = {
      ...datosStack,
      cantidad: cantidadNum,
    };

    if (ubicacion) nuevaUnidadData.ubicacion = ubicacion;
    if (observaciones) nuevaUnidadData.observaciones = observaciones;

    const nuevaUnidad = await UnidadAlmacenamiento.create(nuevaUnidadData);

    res.status(201).json({
      mensaje: "Nuevo stack registrado correctamente",
      unidad: nuevaUnidad,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      mensaje: "Error al registrar la unidad de almacenamiento",
    });
  }
};

// Obtener todas las unidades de almacenamiento
export const obtenerUnidadesAlmacenamiento = async (
  _req: Request,
  res: Response,
) => {
  try {
    const unidades = await UnidadAlmacenamiento.find().sort({
      tipo: 1,
      capacidad: 1,
    });

    res.json(unidades);
  } catch (error) {
    res.status(500).json({
      mensaje: "Error al obtener las unidades de almacenamiento",
    });
  }
};

// Obtener una unidad de almacenamiento por ID
export const obtenerUnidadAlmacenamiento = async (
  req: Request,
  res: Response,
) => {
  try {
    const unidad = await UnidadAlmacenamiento.findById(req.params.id);

    if (!unidad) {
      return res.status(404).json({
        mensaje: "Unidad de almacenamiento no encontrada",
      });
    }

    res.json(unidad);
  } catch (error) {
    res.status(500).json({
      mensaje: "Error al buscar la unidad de almacenamiento",
    });
  }
};

// Actualizar unidad: edición directa (tipo, capacidad, marca, modelo,
// cantidad, área, ubicación, observaciones). También se usa para los botones rápidos +/-
// de cantidad desde la tabla, enviando solo { cantidad: nuevoValor }.
export const actualizarUnidadAlmacenamiento = async (
  req: Request,
  res: Response,
) => {
  try {
    if (req.body.cantidad !== undefined && Number(req.body.cantidad) < 0) {
      return res.status(400).json({
        mensaje: "La cantidad no puede ser negativa",
      });
    }

    const unidad = await UnidadAlmacenamiento.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true },
    );

    if (!unidad) {
      return res.status(404).json({
        mensaje: "Unidad de almacenamiento no encontrada",
      });
    }

    res.json(unidad);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      mensaje:
        "Error al actualizar la unidad de almacenamiento (¿ya existe un stack con esa combinación de tipo/capacidad/marca/modelo/área/adquisición/año?)",
    });
  }
};

// Eliminar unidad de almacenamiento
export const eliminarUnidadAlmacenamiento = async (
  req: Request,
  res: Response,
) => {
  try {
    await UnidadAlmacenamiento.findByIdAndDelete(req.params.id);

    res.json({
      mensaje: "Unidad de almacenamiento eliminada",
    });
  } catch (error) {
    res.status(500).json({
      mensaje: "Error al eliminar la unidad de almacenamiento",
    });
  }
};