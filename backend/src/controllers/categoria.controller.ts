import type { Request, Response } from "express";
import Categoria from "../models/categoria.ts";

// Crear categoría
export const crearCategoria = async (req: Request, res: Response) => {
  try {
    const { nombre } = req.body;

    // Validar si ya existe una categoría con el mismo nombre
    const categoriaExistente = await Categoria.findOne({
      nombre: { $regex: `^${nombre.trim()}$`, $options: "i" },
    });

    if (categoriaExistente) {
      return res.status(400).json({
        mensaje: "Ya existe una categoría con ese nombre.",
      });
    }

    const categoria = new Categoria(req.body);

    await categoria.save();

    res.status(201).json({
      mensaje: "Categoría creada correctamente",
      categoria,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      mensaje: "Error al crear categoría",
    });
  }
};
// Obtener todas las categorías
export const obtenerCategorias = async (req: Request, res: Response) => {
  try {
    const categorias = await Categoria.find();

    res.json(categorias);
  } catch (error) {
    res.status(500).json({
      mensaje: "Error al obtener categorías",
    });
  }
};

// Obtener una categoría específica por ID (con todos sus dispositivos)
export const obtenerCategoriaPorId = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const categoria = await Categoria.findById(id);

    if (!categoria) {
      return res.status(404).json({
        mensaje: "Categoría no encontrada",
      });
    }

    res.json(categoria);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      mensaje: "Error al obtener la categoría",
    });
  }
};

// Actualizar una categoría por su ID
export const actualizarCategoria = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { nombre, descripcion, icono } = req.body;

    const categoriaActualizada = await Categoria.findByIdAndUpdate(
      id,
      { nombre, descripcion, icono },
      { new: true, runValidators: true }
    );

    if (!categoriaActualizada) {
      return res.status(404).json({
        mensaje: "Categoría no encontrada",
      });
    }

    res.json({
      mensaje: "Categoría actualizada correctamente",
      categoria: categoriaActualizada,
    });
  } catch (error) {
    console.error("Error al actualizar la categoría:", error);
    res.status(500).json({
      mensaje: "Error al actualizar la categoría",
      error: error instanceof Error ? error.message : error,
    });
  }
};

// Eliminar una categoría completa por su ID
export const eliminarCategoria = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const categoriaEliminada = await Categoria.findByIdAndDelete(id);

    if (!categoriaEliminada) {
      return res.status(404).json({
        mensaje: "Categoría no encontrada",
      });
    }

    res.json({
      mensaje: "Categoría eliminada correctamente",
      categoria: categoriaEliminada,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      mensaje: "Error al eliminar la categoría",
    });
  }
};

export const agregarDispositivos = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Detectar si el body es un Array directo o si viene como { dispositivos: [...] }
    const listaDispositivos = Array.isArray(req.body)
      ? req.body
      : Array.isArray(req.body?.dispositivos)
        ? req.body.dispositivos
        : [req.body];

    const esLote = Array.isArray(req.body) || Array.isArray(req.body?.dispositivos);

    if (listaDispositivos.length === 0) {
      return res.status(400).json({
        mensaje: "El arreglo de dispositivos está vacío.",
      });
    }

    const categoria = await Categoria.findById(id);

    if (!categoria) {
      return res.status(404).json({
        mensaje: "Categoría no encontrada",
      });
    }

    // Colección de series que existen ÚNICAMENTE en la categoría destino
    const seriesExistentes = new Set<string>();
    (categoria.dispositivos || []).forEach((d: any) => {
      if (d?.num_serie) {
        seriesExistentes.add(String(d.num_serie).trim().toLowerCase());
      }
    });

    const seriesProcesadasEnEsteLote = new Set<string>();
    const dispositivosValidos: any[] = [];
    let fallidos = 0;

    for (const disp of listaDispositivos) {
      const num_serie = disp?.num_serie ? String(disp.num_serie).trim() : "";
      const serieNormalizada = num_serie.toLowerCase();

      if (
        !num_serie ||
        seriesExistentes.has(serieNormalizada) ||
        seriesProcesadasEnEsteLote.has(serieNormalizada)
      ) {
        fallidos++;
        continue;
      }

      seriesProcesadasEnEsteLote.add(serieNormalizada);
      dispositivosValidos.push({ ...disp, num_serie });
    }

    if (dispositivosValidos.length === 0) {
      if (!esLote) {
        return res.status(400).json({
          mensaje: "El número de serie ya está registrado en esta categoría",
        });
      }

      return res.status(207).json({
        mensaje: "Carga masiva procesada con algunas omisiones (duplicados en esta categoría o datos inválidos).",
        insertados: 0,
        fallidos,
        categoria,
      });
    }

    categoria.dispositivos.push(...dispositivosValidos);
    await categoria.save();

    if (!esLote) {
      return res.status(201).json({
        mensaje: "Dispositivo agregado correctamente",
        categoria,
      });
    }

    const huboOmisiones = fallidos > 0;

    return res.status(huboOmisiones ? 207 : 201).json({
      mensaje: huboOmisiones
        ? "Carga masiva procesada con algunas omisiones (duplicados o datos inválidos)."
        : "Dispositivos registrados correctamente",
      insertados: dispositivosValidos.length,
      fallidos,
      categoria,
    });
  } catch (error) {
    console.error("Error en agregarDispositivos:", error);

    res.status(500).json({
      mensaje: "Error al agregar dispositivo(s)",
      error: error instanceof Error ? error.message : error,
    });
  }
};
// Modificar dispositivo dentro de una categoría
export const modificarDispositivo = async (req: Request, res: Response) => {
  try {
    const { id, dispositivoId } = req.params;

    if (!dispositivoId || Array.isArray(dispositivoId)) {
      return res.status(400).json({
        mensaje: "ID de dispositivo inválido",
      });
    }

    const categoria = await Categoria.findById(id);

    if (!categoria) {
      return res.status(404).json({
        mensaje: "Categoría no encontrada",
      });
    }

    // Buscar dispositivo por su _id dentro del arreglo
    const dispositivo = categoria.dispositivos.id(dispositivoId);

    if (!dispositivo) {
      return res.status(404).json({
        mensaje: "Dispositivo no encontrado",
      });
    }

    // Modificar datos del dispositivo
    dispositivo.num_serie = req.body.num_serie ?? dispositivo.num_serie;
    dispositivo.marca = req.body.marca ?? dispositivo.marca;
    dispositivo.modelo = req.body.modelo ?? dispositivo.modelo;
    dispositivo.tipo = req.body.tipo ?? dispositivo.tipo;
    dispositivo.adquisicion = req.body.adquisicion ?? dispositivo.adquisicion;
    dispositivo.anio = req.body.anio ?? dispositivo.anio;
    dispositivo.area = req.body.area ?? dispositivo.area;
    dispositivo.estado = req.body.estado ?? dispositivo.estado;
    dispositivo.ubicacion = req.body.ubicacion ?? dispositivo.ubicacion;
    dispositivo.observaciones = req.body.observaciones ?? dispositivo.observaciones;

    await categoria.save();

    res.json({
      mensaje: "Dispositivo modificado correctamente",
      dispositivo,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      mensaje: "Error al modificar dispositivo",
      error: error instanceof Error ? error.message : error,
    });
  }
};

// Buscar dispositivo global por número de serie
export const obtenerDispositivoPorNumeroSerie = async (
  req: Request,
  res: Response
) => {
  try {
    const num_serie = req.params.num_serie;

    if (!num_serie || Array.isArray(num_serie)) {
      return res.status(400).json({
        mensaje: "Número de serie inválido",
      });
    }

    const categoria = await Categoria.findOne({
      dispositivos: {
        $elemMatch: {
          num_serie: num_serie,
        },
      },
    });

    if (!categoria) {
      return res.status(404).json({
        mensaje: "No se encontró un dispositivo con ese número de serie",
      });
    }

    // Obtener solamente el dispositivo encontrado
    const dispositivo = categoria.dispositivos.find(
      (dispositivo) => dispositivo.num_serie === num_serie
    );

    res.json({
      categoria: categoria.nombre,
      dispositivo,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      mensaje: "Error al buscar dispositivo",
    });
  }
};

// Eliminar un dispositivo específico dentro de una categoría (Corrección del error 500)
export const eliminarDispositivo = async (req: Request, res: Response) => {
  try {
    const { id, dispositivoId } = req.params;

    if (!dispositivoId || Array.isArray(dispositivoId)) {
      return res.status(400).json({
        mensaje: "ID de dispositivo inválido",
      });
    }

    const categoria = await Categoria.findById(id);

    if (!categoria) {
      return res.status(404).json({
        mensaje: "Categoría no encontrada",
      });
    }

    const existe = categoria.dispositivos.some(
      (d) => d._id.toString() === dispositivoId
    );

    if (!existe) {
      return res.status(404).json({
        mensaje: "Dispositivo no encontrado en esta categoría",
      });
    }

    // Filtrar el dispositivo del arreglo para asegurar guardado sin fallas
    categoria.dispositivos = categoria.dispositivos.filter(
      (d) => d._id.toString() !== dispositivoId
    ) as typeof categoria.dispositivos;

    await categoria.save();

    res.json({
      mensaje: "Dispositivo eliminado correctamente",
      categoria,
    });
  } catch (error) {
    console.error("Error al eliminar dispositivo:", error);

    res.status(500).json({
      mensaje: "Error al eliminar dispositivo",
      error: error instanceof Error ? error.message : error,
    });
  }
};

// Búsqueda global en todas las categorías devuelta como ARRAY (para ScanPage.tsx)
export const buscarDispositivoGlobal = async (req: Request, res: Response) => {
  try {
    const { serie } = req.params;

    // Verificar si existe o si viene como un arreglo
    if (!serie || Array.isArray(serie)) {
      return res.status(400).json({ mensaje: "Número de serie inválido" });
    }

    // TypeScript ahora sabe con certeza que 'serie' es un string
    const serieLimpia = serie.trim();

    const categorias = await Categoria.find({
      "dispositivos.num_serie": { $regex: serieLimpia, $options: "i" },
    });

    return res.json(categorias);
  } catch (error) {
    console.error("Error en buscarDispositivoGlobal:", error);
    return res.status(500).json({ mensaje: "Error al buscar el dispositivo" });
  }
};