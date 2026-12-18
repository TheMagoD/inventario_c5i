import type { Request, Response } from "express";
import RegionOaxaca from "../models/regiones.ts";

export const obtenerRegionesOaxaca = async (req: Request, res: Response) => {
  try {
    const regiones = await RegionOaxaca.find().sort({ nombre: 1 });

    if (!regiones || regiones.length === 0) {
      return res.status(404).json({
        mensaje: "No se encontraron regiones registradas en la base de datos.",
      });
    }

    return res.status(200).json(regiones);
  } catch (error: any) {
    console.error("Error al obtener regiones de Oaxaca:", error);

    return res.status(500).json({
      mensaje: "Error interno del servidor al obtener las regiones",
      error: error.message,
    });
  }
};

export const obtenerRegionPorId = async (req: Request, res: Response) => {
  try {
    const region = await RegionOaxaca.findById(req.params.id);

    if (!region) {
      return res.status(404).json({
        mensaje: "Región no encontrada",
      });
    }

    return res.status(200).json(region);
  } catch (error: any) {
    console.error("Error al buscar región por ID:", error);

    return res.status(500).json({
      mensaje: "Error al buscar la región",
      error: error.message,
    });
  }
};

// NUEVA FUNCIÓN: Insertar una nueva región con sus municipios
export const crearRegionOaxaca = async (req: Request, res: Response) => {
  try {
   
    const { nombre, municipios } = req.body;

    if (!nombre) {
      return res.status(400).json({
        mensaje: "El nombre de la región es obligatorio.",
      });
    }

    const regionExistente = await RegionOaxaca.findOne({
      nombre: { $regex: new RegExp(`^${nombre}$`, "i") },
    });

    if (regionExistente) {
      return res.status(400).json({
        mensaje: "Ya existe una región registrada con ese nombre.",
      });
    }

    const nuevaRegion = new RegionOaxaca({
      nombre,
      municipios: Array.isArray(municipios) ? municipios : [],
    });

    const regionGuardada = await nuevaRegion.save();

    return res.status(201).json({
      mensaje: "Región creada exitosamente",
      region: regionGuardada,
    });
  } catch (error: any) {
    console.error("Error al crear la región:", error);

    return res.status(500).json({
      mensaje: "Error interno del servidor al crear la región",
      error: error.message,
    });
  }
};