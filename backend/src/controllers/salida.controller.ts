import type { Request, Response } from "express";
import mongoose from "mongoose";
import { Salida } from "../models/Salida.ts";
import Categoria from "../models/categoria.ts";

// Colecciones dinámicas del inventario
const COLECCIONES_DIRECTAS = [
  "camaras",
  "componentes",
  "enlaces",
  "cpu",
  "switches",
  "postes",
];

/**
 * Aplica un $set a un equipo del inventario buscándolo por número de serie,
 * ya sea dentro de una categoría dinámica o en las colecciones directas.
 */
const actualizarEquipoInventario = async (
  disp: Record<string, any>,
  campos: Record<string, any>,
): Promise<void> => {
  const { num_serie, _coleccion_origen } = disp;
  if (!num_serie) return;

  const serieLimpia = String(num_serie).trim();

  if (_coleccion_origen === "categorias") {
    const setCamposCat: Record<string, any> = {};
    for (const [campo, valor] of Object.entries(campos)) {
      if (campo !== "updatedAt") setCamposCat[`dispositivos.$.${campo}`] = valor;
    }
    await Categoria.updateOne(
      {
        "dispositivos.num_serie": {
          $regex: `^${serieLimpia}$`,
          $options: "i",
        },
      },
      { $set: setCamposCat },
      { strict: false },
    );
    return;
  }

  const db = mongoose.connection.db;
  if (!db) return;

  const queryExacta = {
    num_serie: { $regex: `^${serieLimpia}$`, $options: "i" },
  };
  const listaAProbar = _coleccion_origen
    ? [
        _coleccion_origen,
        ...COLECCIONES_DIRECTAS.filter((c) => c !== _coleccion_origen),
      ]
    : COLECCIONES_DIRECTAS;

  for (const colNombre of listaAProbar) {
    const result = await db
      .collection(colNombre)
      .updateOne(queryExacta, { $set: { ...campos, updatedAt: new Date() } });
    if (result.matchedCount > 0) break;
  }
};

// Marca un equipo como fuera del almacén, asociado al nombre de la salida
const marcarEquipoEnExterior = (disp: Record<string, any>, nombre: string) =>
  actualizarEquipoInventario(disp, {
    area: "Exterior",
    gps: nombre,
    ubicacion: nombre,
  });

// Regresa un equipo quitado de la salida a los datos que tenía al escanearse
const restaurarEquipo = (disp: Record<string, any>) => {
  const campos: Record<string, any> = {};
  for (const campo of ["area", "gps", "ubicacion"]) {
    if (disp[campo] !== undefined) campos[campo] = disp[campo];
  }
  if (Object.keys(campos).length === 0) return Promise.resolve();
  return actualizarEquipoInventario(disp, campos);
};

const claveDispositivo = (disp: Record<string, any>) =>
  `${disp._coleccion_origen || ""}|${disp._id || String(disp.num_serie || "").trim().toLowerCase()}`;

/**
 * 1. Obtener todas las salidas activas
 */
export const getSalidasActivas = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  try {
    const salidas = await Salida.find({ estado: "activa" }).sort({
      createdAt: -1,
    });
    res.status(200).json(salidas);
  } catch (error: any) {
    res.status(500).json({
      message: "Error al obtener las salidas activas",
      error: error.message,
    });
  }
};

/**
 * Obtener el historial de salidas completadas
 */
export const getHistorialSalidas = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  try {
    const historial = await Salida.find({ estado: "completada" }).sort({
      updatedAt: -1,
      fecha: -1,
    });
    res.status(200).json(historial);
  } catch (error: any) {
    res.status(500).json({
      message: "Error al obtener el historial de salidas",
      error: error.message,
    });
  }
};

/**
 * 2. Crear una nueva salida y actualizar los equipos a "Exterior"
 */
export const createSalida = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { nombre, dispositivos, estado, fecha, nombres } = req.body;

    if (
      !nombre ||
      !dispositivos ||
      !Array.isArray(dispositivos) ||
      dispositivos.length === 0
    ) {
      res.status(400).json({
        message: "Faltan datos requeridos: nombre y al menos un dispositivo.",
      });
      return;
    }

    const nuevaSalida = new Salida({
      nombre,
      dispositivos,
      nombres: Array.isArray(nombres) ? nombres : [],
      estado: estado || "activa",
      fecha: fecha || new Date(),
    });

    const salidaGuardada = await nuevaSalida.save();

    await Promise.all(
      dispositivos.map((disp) => marcarEquipoEnExterior(disp, nombre)),
    );

    res.status(201).json(salidaGuardada);
  } catch (error: any) {
    res.status(500).json({
      message: "Error al crear la salida y actualizar equipos",
      error: error.message,
    });
  }
};

/**
 * 3. Actualizar dispositivos (agregar/quitar/retornos) o dar por completada una salida.
 *    Los equipos agregados pasan a "Exterior"; los equipos pendientes que se
 *    quitan recuperan el área/ubicación que tenían al escanearse.
 */
export const updateSalidaDispositivos = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { id } = req.params;
    const { dispositivos, estado } = req.body;

    const salidaAnterior = await Salida.findById(id);
    if (!salidaAnterior) {
      res
        .status(404)
        .json({ message: "No se encontró la salida especificada." });
      return;
    }

    const updateFields: any = {};
    if (Array.isArray(dispositivos)) {
      if (dispositivos.length === 0) {
        res
          .status(400)
          .json({ message: "La salida debe tener al menos un dispositivo." });
        return;
      }
      updateFields.dispositivos = dispositivos;
    }
    if (estado) updateFields.estado = estado;

    const salidaActualizada = await Salida.findByIdAndUpdate(id, updateFields, {
      returnDocument: "after",
    });

    if (!salidaActualizada) {
      res
        .status(404)
        .json({ message: "No se encontró la salida especificada." });
      return;
    }

    const dispositivosAnteriores = salidaAnterior.dispositivos || [];
    const dispositivosNuevos = salidaActualizada.dispositivos || [];
    const clavesAnteriores = new Set(dispositivosAnteriores.map(claveDispositivo));
    const clavesNuevas = new Set(dispositivosNuevos.map(claveDispositivo));

    const sincronizacion: Promise<void>[] = [];

    for (const disp of dispositivosNuevos) {
      if (disp.estadoRetorno) continue;
      if (!clavesAnteriores.has(claveDispositivo(disp))) {
        sincronizacion.push(marcarEquipoEnExterior(disp, salidaActualizada.nombre));
      }
    }

    for (const disp of dispositivosAnteriores) {
      if (disp.estadoRetorno) continue;
      if (!clavesNuevas.has(claveDispositivo(disp))) {
        sincronizacion.push(restaurarEquipo(disp));
      }
    }

    await Promise.all(sincronizacion);

    res.status(200).json(salidaActualizada);
  } catch (error: any) {
    res.status(500).json({
      message: "Error al actualizar la salida",
      error: error.message,
    });
  }
};

/**
 * Modificar el nombre de una salida activa y/o su personal responsable.
 * Body: { nombre?: string, nombres?: string[] }
 * Si cambia el nombre, los equipos pendientes actualizan su ubicación/gps.
 */
export const updateSalidaDatos = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { id } = req.params;
    const { nombre, nombres } = req.body;

    if (nombre === undefined && nombres === undefined) {
      res.status(400).json({
        message: "Debes enviar el nombre y/o el personal responsable a modificar.",
      });
      return;
    }

    const updateFields: { nombre?: string; nombres?: string[] } = {};

    if (nombre !== undefined) {
      if (typeof nombre !== "string" || !nombre.trim()) {
        res
          .status(400)
          .json({ message: "El nombre de la salida no puede estar vacío." });
        return;
      }
      updateFields.nombre = nombre.trim();
    }

    if (nombres !== undefined) {
      if (
        !Array.isArray(nombres) ||
        nombres.some((n) => typeof n !== "string")
      ) {
        res.status(400).json({
          message: "El personal responsable debe ser una lista de nombres.",
        });
        return;
      }
      updateFields.nombres = [
        ...new Set(nombres.map((n: string) => n.trim()).filter(Boolean)),
      ];
    }

    const salidaAnterior = await Salida.findById(id);
    if (!salidaAnterior) {
      res
        .status(404)
        .json({ message: "No se encontró la salida especificada." });
      return;
    }
    if (salidaAnterior.estado !== "activa") {
      res
        .status(400)
        .json({ message: "Solo se pueden modificar salidas activas." });
      return;
    }

    const salidaActualizada = await Salida.findByIdAndUpdate(id, updateFields, {
      returnDocument: "after",
      runValidators: true,
    });

    if (!salidaActualizada) {
      res
        .status(404)
        .json({ message: "No se encontró la salida especificada." });
      return;
    }

    if (salidaActualizada.nombre !== salidaAnterior.nombre) {
      await Promise.all(
        (salidaActualizada.dispositivos || [])
          .filter((disp) => !disp.estadoRetorno)
          .map((disp) => marcarEquipoEnExterior(disp, salidaActualizada.nombre)),
      );
    }

    res.status(200).json(salidaActualizada);
  } catch (error: any) {
    res.status(500).json({
      message: "Error al modificar los datos de la salida",
      error: error.message,
    });
  }
};

/**
 * 4. Eliminar una salida
 */
export const deleteSalida = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { id } = req.params;
    const salidaEliminada = await Salida.findByIdAndDelete(id);

    if (!salidaEliminada) {
      res.status(404).json({ message: "No se encontró la salida a eliminar." });
      return;
    }

    res.status(200).json({ message: "Salida eliminada correctamente." });
  } catch (error: any) {
    res.status(500).json({
      message: "Error al eliminar la salida",
      error: error.message,
    });
  }
};

/**
 * 5. Actualizar Ubicación / Área manteniendo "Exterior" si hay Falla o Extravío
 */
export const cambiarUbicacionDispositivo = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const {
      num_serie,
      nuevaUbicacion,
      coleccion,
      esInstalado,
      tipoIncidencia,
      observaciones,
    } = req.body;

    if (!num_serie) {
      res.status(400).json({ message: "El número de serie es requerido." });
      return;
    }

    const serieLimpia = num_serie.trim();

    let areaFinal = "Exterior";
    let gpsFinal = "N/A";
    let ubicacionFinal = "N/A";
    let estadoOperativo = "operativa";
    let detalleObservaciones = observaciones || "";

    if (tipoIncidencia === "extraviada") {
      areaFinal = "Exterior";
      ubicacionFinal = "Reportado como Extraviado";
      estadoOperativo = "extraviada";
      detalleObservaciones = `EXTRAVÍO: ${observaciones || "Sin detalles"}`;
    } else if (tipoIncidencia === "falla") {
      areaFinal = nuevaUbicacion || "Almacén";
      ubicacionFinal = "Reportado con Falla";
      estadoOperativo = "falla";
      detalleObservaciones = `FALLA REGISTRADA: ${observaciones || "Sin detalles"}`;
    } else if (esInstalado) {
      areaFinal = "Exterior";
      gpsFinal = nuevaUbicacion || "N/A";
      ubicacionFinal = nuevaUbicacion || "N/A";
    } else {
      areaFinal = nuevaUbicacion || "Almacén";
      ubicacionFinal = nuevaUbicacion || "Almacén";
    }

    const camposActualizacion: any = {
      ubicacion: ubicacionFinal,
      gps: gpsFinal,
      area: areaFinal,
      estado: estadoOperativo,
      updatedAt: new Date(),
    };

    if (detalleObservaciones) {
      camposActualizacion.observaciones = detalleObservaciones;
    }

    if (coleccion === "categorias" || !coleccion) {
      const setCamposCat: any = {
        "dispositivos.$.ubicacion": ubicacionFinal,
        "dispositivos.$.gps": gpsFinal,
        "dispositivos.$.area": areaFinal,
        "dispositivos.$.estado": estadoOperativo,
      };
      if (detalleObservaciones) {
        setCamposCat["dispositivos.$.observaciones"] = detalleObservaciones;
      }

      const resultCat = await Categoria.updateOne(
        {
          "dispositivos.num_serie": {
            $regex: `^${serieLimpia}$`,
            $options: "i",
          },
        },
        { $set: setCamposCat },
        { strict: false },
      );

      if (resultCat.matchedCount > 0) {
        res.status(200).json({
          message: `Dispositivo actualizado en Categoría (Área: ${areaFinal}).`,
        });
        return;
      }
    }

    const db = mongoose.connection.db;
    if (!db) {
      res
        .status(500)
        .json({ message: "Error de conexión con la base de datos." });
      return;
    }

    const queryExacta = {
      num_serie: { $regex: `^${serieLimpia}$`, $options: "i" },
    };
    const listaAProbar =
      coleccion && coleccion !== "categorias"
        ? [coleccion, ...COLECCIONES_DIRECTAS.filter((c) => c !== coleccion)]
        : COLECCIONES_DIRECTAS;

    for (const colNombre of listaAProbar) {
      const result = await db
        .collection(colNombre)
        .updateOne(queryExacta, { $set: camposActualizacion });

      if (result.matchedCount > 0) {
        res.status(200).json({
          message: `Equipo actualizado en "${colNombre}" (Área: ${areaFinal}).`,
        });
        return;
      }
    }

    res.status(404).json({
      message:
        "No se encontró el dispositivo en ninguna colección del inventario.",
    });
  } catch (error: any) {
    res.status(500).json({
      message: "Error al actualizar el dispositivo",
      error: error.message,
    });
  }
};