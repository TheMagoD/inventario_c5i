import React, { useState, useEffect, useMemo, useRef } from "react";
import { BarraSeleccion } from "../components/common/BarraSeleccion";
import { EliminarSeleccionModal } from "../components/common/EliminarSeleccionModal";
import { EditarSeleccionModal } from "../components/common/EditarSeleccionModal";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  ArrowLeft,
  HardDrive,
  Plus,
  Minus,
  Search,
  Trash2,
  Edit,
  AlertCircle,
  CheckCircle,
  RefreshCw,
  Filter,
  X,
  ChevronLeft,
  ChevronRight,
  FileText,
  FileSpreadsheet,
  Upload,
} from "lucide-react";
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

import * as XLSX from "xlsx";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

import {
  AREAS_OPCIONES,
  ADQUISICION_OPCIONES,
  TIPOS_UNIDAD_ALMACENAMIENTO_OPCIONES,
  CAPACIDADES_ALMACENAMIENTO_OPCIONES,
  type UnidadAlmacenamientoItem,
} from "../types/inventario";
import { useOpcionesConDatos } from "../utils/catalogos";

// Busca el valor de una columna aceptando varios nombres de encabezado
const leerColumna = (row: Record<string, unknown>, ...nombres: string[]) => {
  const buscados = nombres.map(normalizarTexto);
  for (const key of Object.keys(row)) {
    if (buscados.includes(normalizarTexto(key))) {
      const valor = row[key];
      if (valor !== undefined && valor !== null && String(valor).trim() !== "") {
        return String(valor).trim();
      }
    }
  }
  return "";
};

// Separa las observaciones en la descripción (Modelo / Marca) y la lista de
// números de serie ("N/S: XXX N/S: YYY"), para mostrar los N/S de 2 en 2
// en la tabla en lugar de estirar la celda en una sola línea.
const separarObservaciones = (observaciones?: string) => {
  if (!observaciones) return { descripcion: "", series: [] as string[] };

  const [antes, ...partes] = observaciones.split(/N\/S:/i);
  const series = partes
    .map((ns) => ns.trim().replace(/[,;/]+$/, "").trim())
    .filter(Boolean);
  const descripcion = antes
    .replace(/\s*(\/\s*)*Marca:/i, " / Marca:")
    .trim()
    .replace(/^\/\s*/, "")
    .replace(/[\s/,;]+$/, "");

  return { descripcion, series };
};

import { EditUnidadAlmacenamientoModal } from "../components/inventory/EditUnidadAlmacenamientoModal";
import { DeleteUnidadAlmacenamientoModal } from "../components/inventory/DeleteUnidadAlmacenamientoModal";
import { CoordinateInput } from "../components/common/CoordinateInput";
import { NotaInput } from "../components/common/NotaInput";
import { MarcaFilterSelect } from "../components/common/MarcaFilterSelect";
import { normalizarMarca, useMarcasOpciones } from "../utils/marcas";
import { buscarEnCatalogo, normalizarTexto } from "../utils/catalogos";

export const UnidadesAlmacenamientoPage: React.FC = () => {
  const navigate = useNavigate();
  const { token } = useAuth();

  const [unidades, setUnidades] = useState<UnidadAlmacenamientoItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [success, setSuccess] = useState<string>("");

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTipoFilter, setSelectedTipoFilter] = useState("TODOS");
  const [selectedCapacidadFilter, setSelectedCapacidadFilter] = useState("TODAS");
  const [selectedAreaFilter, setSelectedAreaFilter] = useState("TODAS");
  const [selectedAdquisicionFilter, setSelectedAdquisicionFilter] = useState("TODAS");
  const [selectedMarcaFilter, setSelectedMarcaFilter] = useState("TODAS");
  const marcasOpciones = useMarcasOpciones(unidades);
  const [selectedAnioFilter, setSelectedAnioFilter] = useState("TODOS");
  // Incluye valores ya guardados que no están en el catálogo (p. ej. "FASP")
  const opcionesAdquisicionFiltro = useOpcionesConDatos(unidades, ADQUISICION_OPCIONES);

  // Filtro por rango de fecha de carga (basado en createdAt)
  const [fechaDesde, setFechaDesde] = useState<string>("");
  const [fechaHasta, setFechaHasta] = useState<string>("");

  // Sobre qué fecha aplican el rango y el orden de la tabla. Con "ninguno"
  // (lo que sale al abrir) la tabla conserva su orden original y el rango
  // de fechas filtra por fecha de carga, como antes.
  const [campoFecha, setCampoFecha] = useState<"ninguno" | "updatedAt" | "createdAt">("ninguno");
  const fechaDelItem = (item: { createdAt?: string; updatedAt?: string }) =>
    campoFecha === "updatedAt" ? item.updatedAt ?? "" : item.createdAt ?? "";

  // Filas marcadas con las casillas (por _id, para que la selección
  // aguante el cambio de página y de filtros)
  const [seleccionados, setSeleccionados] = useState<Set<string>>(new Set());
  const [isEliminarSeleccionOpen, setIsEliminarSeleccionOpen] = useState(false);
  const [isEditarSeleccionOpen, setIsEditarSeleccionOpen] = useState(false);

  const [currentPage, setCurrentPage] = useState<number>(1);
  const ITEMS_PER_PAGE = 10;

  const aniosOpciones = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const startYear = 2000;
    const years = [];
    for (let y = currentYear; y >= startYear; y--) {
      years.push(y);
    }
    return years;
  }, []);

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedUnidad, setSelectedUnidad] =
    useState<UnidadAlmacenamientoItem | null>(null);

  // Formulario de alta / stack
  const [tipo, setTipo] = useState<string>(TIPOS_UNIDAD_ALMACENAMIENTO_OPCIONES[0]);
  const [capacidad, setCapacidad] = useState<string>(CAPACIDADES_ALMACENAMIENTO_OPCIONES[0]);
  const [marca, setMarca] = useState("");
  const [modelo, setModelo] = useState("");
  const [cantidad, setCantidad] = useState<number | "">(1);
  const [adquisicion, setAdquisicion] = useState<string>("");
  const [anio, setAnio] = useState<number>(new Date().getFullYear());
  const [area, setArea] = useState<string>(AREAS_OPCIONES[0]); // Default: "Oficina"
  const [ubicacion, setUbicacion] = useState("");
  const [observaciones, setObservaciones] = useState("");

  const resetForm = () => {
    setTipo(TIPOS_UNIDAD_ALMACENAMIENTO_OPCIONES[0]);
    setCapacidad(CAPACIDADES_ALMACENAMIENTO_OPCIONES[0]);
    setMarca("");
    setModelo("");
    setCantidad(1);
    setAdquisicion("");
    setAnio(new Date().getFullYear());
    setArea(AREAS_OPCIONES[0]);
    setUbicacion("");
    setObservaciones("");
  };

  const cargarUnidades = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_URL}/unidades-almacenamiento`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok)
        throw new Error(
          data.mensaje || "Error al obtener las unidades de almacenamiento"
        );
      setUnidades(data);
    } catch (err: unknown) {
      if (err instanceof Error) setError(err.message);
      else setError("Error de conexión con el servidor");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarUnidades();
  }, [token]);

  useEffect(() => {
    setCurrentPage(1);
  }, [
    searchTerm,
    selectedTipoFilter,
    selectedCapacidadFilter,
    selectedAreaFilter,
    selectedAdquisicionFilter,
    selectedMarcaFilter,
    selectedAnioFilter,
    campoFecha,
    fechaDesde,
    fechaHasta,
  ]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!adquisicion) {
      setError("Por favor, selecciona una opción de adquisición.");
      return;
    }

    if (cantidad === "" || Number(cantidad) <= 0) {
      setError("La cantidad no puede estar vacía, ser 0 o negativa.");
      return;
    }

    setSubmitting(true);
    setError("");
    setSuccess("");

    const payload = {
      tipo,
      capacidad,
      marca: marca.trim(),
      modelo: modelo.trim(),
      cantidad: Number(cantidad),
      adquisicion,
      anio_adquisicion: Number(anio),
      area,
      ubicacion: ubicacion.trim() ? ubicacion.trim() : "N/A",
      observaciones: observaciones.trim() || undefined,
    };

    try {
      const res = await fetch(`${API_URL}/unidades-almacenamiento`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok)
        throw new Error(data.mensaje || "Error al registrar la unidad");

      setSuccess(data.mensaje || "Stock actualizado correctamente");
      resetForm();
      cargarUnidades();
    } catch (err: unknown) {
      if (err instanceof Error) setError(err.message);
      else setError("Error al guardar la unidad de almacenamiento");
    } finally {
      setSubmitting(false);
    }
  };

  // Ajuste rápido +/-1 de cantidad directo desde la tabla
  const handleAjustarCantidad = async (
    item: UnidadAlmacenamientoItem,
    delta: number
  ) => {
    const nuevaCantidad = Math.max(0, item.cantidad + delta);
    if (nuevaCantidad === item.cantidad) return;

    // Actualización optimista
    setUnidades((prev) =>
      prev.map((u) => (u._id === item._id ? { ...u, cantidad: nuevaCantidad } : u))
    );

    try {
      const res = await fetch(
        `${API_URL}/unidades-almacenamiento/${item._id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ cantidad: nuevaCantidad }),
        }
      );

      const data = await res.json();
      if (!res.ok) throw new Error(data.mensaje || "Error al ajustar la cantidad");
    } catch (err: unknown) {
      // Revertir si falla
      setUnidades((prev) =>
        prev.map((u) => (u._id === item._id ? { ...u, cantidad: item.cantidad } : u))
      );
      if (err instanceof Error) setError(err.message);
      else setError("Error al ajustar la cantidad");
    }
  };

  // Carga masiva desde Excel. Como las unidades no llevan número de serie,
  // cada fila se "apila": si el stack (tipo + capacidad + área + adquisición
  // + año) ya existe se le suma la cantidad; si no, se crea uno nuevo.
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const data = new Uint8Array(evt.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows: Record<string, unknown>[] = XLSX.utils.sheet_to_json(worksheet);

        if (rows.length === 0) {
          setError("El archivo Excel está vacío.");
          return;
        }

        setSubmitting(true);
        setError("");
        setSuccess("");

        // Filas repetidas dentro del mismo archivo se agrupan en un solo stack
        const lote = new Map<
          string,
          {
            tipo: string;
            capacidad: string;
            marca: string;
            modelo: string;
            cantidad: number;
            adquisicion: string;
            anio_adquisicion: number;
            area: string;
            ubicacion: string;
            observaciones?: string;
          }
        >();
        const filasInvalidas: number[] = [];

        rows.forEach((row, index) => {
          // +2: la fila 1 del Excel son los encabezados
          const numFila = index + 2;

          const tipoVal = buscarEnCatalogo(
            leerColumna(row, "Tipo"),
            TIPOS_UNIDAD_ALMACENAMIENTO_OPCIONES,
          );
          const capacidadVal = buscarEnCatalogo(
            leerColumna(row, "Capacidad"),
            CAPACIDADES_ALMACENAMIENTO_OPCIONES,
          );

          const cantidadRaw = leerColumna(row, "Cantidad");
          const cantidadVal = cantidadRaw === "" ? 1 : Number(cantidadRaw);

          // Adquisición vacía o "N/A" se toma como "Ninguno"
          const adquisicionRaw = leerColumna(row, "Adquisición");
          const adquisicionVal =
            adquisicionRaw === "" ||
            ["na", "ninguna"].includes(normalizarTexto(adquisicionRaw))
              ? "Ninguno"
              : buscarEnCatalogo(adquisicionRaw, ADQUISICION_OPCIONES);

          if (
            !tipoVal ||
            !capacidadVal ||
            !adquisicionVal ||
            !Number.isInteger(cantidadVal) ||
            cantidadVal <= 0
          ) {
            filasInvalidas.push(numFila);
            return;
          }

          const anioRaw = Number(leerColumna(row, "Año Adquisición", "Año", "anio"));
          const anioVal =
            Number.isInteger(anioRaw) && anioRaw > 1900
              ? anioRaw
              : new Date().getFullYear();

          const areaRaw = leerColumna(row, "Área");
          const areaVal = areaRaw
            ? buscarEnCatalogo(areaRaw, AREAS_OPCIONES) ?? areaRaw
            : "Oficina";

          const ubicacionRaw = leerColumna(row, "Ubicación/GPS", "Ubicación", "GPS");
          const ubicacionVal =
            areaVal === "Exterior" && ubicacionRaw && ubicacionRaw !== "N/A"
              ? ubicacionRaw
              : "N/A";

          const observacionesVal = leerColumna(row, "Observaciones");
          const marcaVal = leerColumna(row, "Marca").replace(/\s+/g, " ");
          const modeloVal = leerColumna(row, "Modelo").replace(/\s+/g, " ");

          // Marca y modelo se agrupan sin importar mayúsculas, igual que en el servidor
          const clave = [
            tipoVal,
            capacidadVal,
            marcaVal.toLowerCase(),
            modeloVal.toLowerCase(),
            areaVal,
            adquisicionVal,
            anioVal,
          ].join("|");
          const existente = lote.get(clave);
          if (existente) {
            existente.cantidad += cantidadVal;
            if (observacionesVal) existente.observaciones = observacionesVal;
            if (ubicacionVal !== "N/A") existente.ubicacion = ubicacionVal;
          } else {
            lote.set(clave, {
              tipo: tipoVal,
              capacidad: capacidadVal,
              marca: marcaVal,
              modelo: modeloVal,
              cantidad: cantidadVal,
              adquisicion: adquisicionVal,
              anio_adquisicion: anioVal,
              area: areaVal,
              ubicacion: ubicacionVal,
              observaciones: observacionesVal || undefined,
            });
          }
        });

        const detalleInvalidas =
          filasInvalidas.length > 0
            ? ` Filas omitidas por datos inválidos (tipo, capacidad, cantidad o adquisición): ${filasInvalidas
                .slice(0, 15)
                .join(", ")}${filasInvalidas.length > 15 ? "..." : ""}.`
            : "";

        if (lote.size === 0) {
          setError(`No se encontró ninguna fila válida en el Excel.${detalleInvalidas}`);
          return;
        }

        const res = await fetch(`${API_URL}/unidades-almacenamiento`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(Array.from(lote.values())),
        });

        const resData = await res.json();
        if (!res.ok)
          throw new Error(
            resData.mensaje || "Error en la carga masiva de unidades de almacenamiento",
          );

        setSuccess(
          `Importación finalizada. Stacks nuevos: ${resData.nuevos ?? 0}, stacks sumados: ${
            resData.actualizados ?? 0
          }.${detalleInvalidas}`,
        );
        cargarUnidades();
      } catch (err: unknown) {
        if (err instanceof Error && err.message) setError(err.message);
        else
          setError(
            "Error al procesar el archivo Excel. Asegúrate de que el formato sea válido.",
          );
      } finally {
        setSubmitting(false);
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    };

    reader.readAsArrayBuffer(file);
  };

  const unidadesFiltradas = useMemo(() => {
    return unidades.filter((item) => {
      const matchSearch =
        item.tipo.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.capacidad.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.marca && item.marca.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (item.modelo && item.modelo.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (item.area && item.area.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (item.ubicacion &&
          item.ubicacion.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchTipo =
        selectedTipoFilter === "TODOS" || item.tipo === selectedTipoFilter;
      const matchCapacidad =
        selectedCapacidadFilter === "TODAS" ||
        item.capacidad === selectedCapacidadFilter;
      const matchArea =
        selectedAreaFilter === "TODAS" || item.area === selectedAreaFilter;
      const matchAdquisicion =
        selectedAdquisicionFilter === "TODAS" ||
        item.adquisicion === selectedAdquisicionFilter;
      const matchMarca =
        selectedMarcaFilter === "TODAS" ||
        normalizarMarca(item.marca) === selectedMarcaFilter;
      const matchAnio =
        selectedAnioFilter === "TODOS" ||
        (item.anio_adquisicion &&
          item.anio_adquisicion.toString() === selectedAnioFilter);

      // Filtro por fecha de carga (createdAt), comparando solo año/mes/día
      let matchFecha = true;
      if (fechaDesde || fechaHasta) {
        const createdAt = fechaDelItem(item);
        if (!createdAt) {
          matchFecha = false;
        } else {
          const fc = new Date(createdAt);
          const fechaCargaSoloFecha = new Date(
            fc.getFullYear(),
            fc.getMonth(),
            fc.getDate(),
          );

          if (fechaDesde) {
            const [y, m, d] = fechaDesde.split("-").map(Number);
            const desde = new Date(y, m - 1, d);
            if (fechaCargaSoloFecha < desde) matchFecha = false;
          }
          if (matchFecha && fechaHasta) {
            const [y, m, d] = fechaHasta.split("-").map(Number);
            const hasta = new Date(y, m - 1, d);
            if (fechaCargaSoloFecha > hasta) matchFecha = false;
          }
        }
      }

      return matchSearch && matchTipo && matchCapacidad && matchArea && matchAdquisicion && matchMarca && matchAnio && matchFecha;
    });
  }, [
    unidades,
    searchTerm,
    selectedTipoFilter,
    selectedCapacidadFilter,
    selectedAreaFilter,
    selectedAdquisicionFilter,
    selectedMarcaFilter,
    selectedAnioFilter,
    campoFecha,
    fechaDesde,
    fechaHasta,
  ]);

  const totalPages = Math.ceil(unidadesFiltradas.length / ITEMS_PER_PAGE) || 1;

  // Se acomodan por la fecha elegida: lo más reciente primero.
  // Sin fecha elegida se respeta el orden original.
  const unidadesOrdenadas = useMemo(() => {
    if (campoFecha === "ninguno") return unidadesFiltradas;
    return [...unidadesFiltradas].sort(
      (a, b) =>
        new Date(fechaDelItem(a) || 0).getTime() === 0 &&
        new Date(fechaDelItem(b) || 0).getTime() === 0
          ? 0
          : new Date(fechaDelItem(b) || 0).getTime() -
            new Date(fechaDelItem(a) || 0).getTime(),
    );
  }, [unidadesFiltradas, campoFecha]);

  const unidadesPaginadas = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return unidadesOrdenadas.slice(start, start + ITEMS_PER_PAGE);
  }, [unidadesOrdenadas, currentPage]);

  // La selección se busca sobre la lista completa, no solo la página visible
  const itemsSeleccionados = useMemo(
    () => unidades.filter((item) => seleccionados.has(item._id)),
    [unidades, seleccionados],
  );

  const alternarSeleccion = (id: string) => {
    setSeleccionados((prev) => {
      const copia = new Set(prev);
      if (copia.has(id)) copia.delete(id);
      else copia.add(id);
      return copia;
    });
  };

  const paginaCompletaSeleccionada =
    unidadesPaginadas.length > 0 &&
    unidadesPaginadas.every((item) => seleccionados.has(item._id));

  const alternarPaginaCompleta = () => {
    setSeleccionados((prev) => {
      const copia = new Set(prev);
      if (paginaCompletaSeleccionada) {
        unidadesPaginadas.forEach((item) => copia.delete(item._id));
      } else {
        unidadesPaginadas.forEach((item) => copia.add(item._id));
      }
      return copia;
    });
  };

  const descargarExcel = (lista: UnidadAlmacenamientoItem[] = unidadesOrdenadas) => {
    if (lista.length === 0) {
      setError("No hay unidades para exportar con los filtros actuales.");
      return;
    }

    const dataFormatted = lista.map((item) => ({
      Tipo: item.tipo,
      Capacidad: item.capacidad,
      Marca: item.marca || "",
      Modelo: item.modelo || "",
      Cantidad: item.cantidad,
      Adquisición: item.adquisicion || "N/A",
      "Año Adquisición": item.anio_adquisicion || "N/A",
      "Área": item.area || "N/A",
"Ubicación/GPS": item.ubicacion && item.ubicacion !== "N/A"
  ? item.ubicacion.replace(/^-+\s*/, "")
  : "",
      Observaciones: item.observaciones || "",
      "Ingresó al sistema": item.createdAt
        ? new Date(item.createdAt).toLocaleDateString("es-MX")
        : "N/A",
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataFormatted);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Unidades Almacenamiento");

    worksheet["!cols"] = [
      { wch: 16 },
      { wch: 12 },
      { wch: 16 },
      { wch: 16 },
      { wch: 10 },
      { wch: 14 },
      { wch: 14 },
      { wch: 30 },
      { wch: 30 },
      { wch: 18 },
    ];

    XLSX.writeFile(
      workbook,
      `unidades-almacenamiento-${new Date().toISOString().slice(0, 10)}.xlsx`
    );
  };

  const descargarPDF = (lista: UnidadAlmacenamientoItem[] = unidadesOrdenadas) => {
    if (lista.length === 0) {
      setError("No hay unidades para exportar con los filtros actuales.");
      return;
    }

    const doc = new jsPDF();

    doc.setFontSize(16);
    doc.setTextColor(194, 0, 90);
    doc.text("Reporte de Unidades de Almacenamiento", 14, 20);

    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text(`Fecha de generación: ${new Date().toLocaleDateString()}`, 14, 26);
    doc.text(`Total de registros: ${lista.length}`, 14, 32);

    const tableColumn = ["Tipo", "Capacidad", "Marca / Modelo", "Cantidad", "Adquisición", "Año", "Área / Ubicación"];
    const tableRows = lista.map((item) => [
      item.tipo,
      item.capacidad,
      [item.marca, item.modelo].filter(Boolean).join(" / ") || "N/A",
      String(item.cantidad),
      item.adquisicion || "N/A",
      item.anio_adquisicion || "N/A",
      `${item.area || "N/A"}${item.ubicacion && item.ubicacion !== "N/A" ? ` - ${item.ubicacion}` : ""}`,
    ]);

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 38,
      theme: "grid",
      headStyles: { fillColor: [194, 0, 90] },
      styles: { fontSize: 9, cellPadding: 3 },
    });

    doc.save(
      `unidades-almacenamiento-${new Date().toISOString().slice(0, 10)}.pdf`
    );
  };

  const hayFiltroFecha = Boolean(fechaDesde || fechaHasta);

  return (
    <div className="min-h-screen bg-rose-50/60 text-slate-800 p-3 sm:p-4 md:p-6">
      <div className="max-w-[98%] xl:max-w-[1800px] mx-auto space-y-5">
        {/* Encabezado */}
        <header className="flex items-center justify-between bg-white p-4 rounded-2xl border border-rose-100 shadow-md">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/inventory")}
              className="p-2 bg-rose-50 hover:bg-rose-100 text-[#C2005A] rounded-xl transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                <HardDrive className="w-5 h-5 text-[#C2005A]" />
                Unidades de Almacenamiento
              </h1>
              <p className="text-xs text-slate-500">
                Discos, memorias y unidades por tipo y capacidad
              </p>
            </div>
          </div>
          <button
            onClick={cargarUnidades}
            className="p-2 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl transition-colors cursor-pointer"
            title="Recargar"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </header>

        {/* Alertas */}
        {error && (
          <div className="p-3 bg-red-500/10 border border-red-200 text-red-600 rounded-xl text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4" />
              {error}
            </div>
            <button onClick={() => setError("")} className="font-bold cursor-pointer">
              ✕
            </button>
          </div>
        )}

        {success && (
          <div className="p-3 bg-emerald-500/10 border border-emerald-200 text-emerald-600 rounded-xl text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4" />
              {success}
            </div>
            <button onClick={() => setSuccess("")} className="font-bold cursor-pointer">
              ✕
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Columna Izquierda: Formulario + Exportar */}
          <div className="lg:col-span-1 space-y-4">
            <div className="bg-white p-5 rounded-2xl border border-rose-100 shadow-sm h-fit">
              <h2 className="text-base font-bold text-slate-800 mb-1 flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#C2005A]" />
                Agregar Stock
              </h2>
              <p className="text-[11px] text-slate-500 mb-4">
                Si ya existe un stack con el mismo tipo, capacidad, marca,
                modelo, área, adquisición y año, la cantidad se suma
                automáticamente. Si cambia alguno de esos datos, se registra
                como un stack nuevo.
              </p>

              <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    Tipo *
                  </label>
                  <select
                    value={tipo}
                    onChange={(e) => setTipo(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-[#C2005A] cursor-pointer block"
                    required
                  >
                    {TIPOS_UNIDAD_ALMACENAMIENTO_OPCIONES.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Marca (opcional)
                    </label>
                    <input
                      type="text"
                      value={marca}
                      onChange={(e) => setMarca(e.target.value)}
                      placeholder="Ej. Synology"
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Modelo (opcional)
                    </label>
                    <input
                      type="text"
                      value={modelo}
                      onChange={(e) => setModelo(e.target.value)}
                      placeholder="Ej. HAT3300"
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Capacidad *
                    </label>
                    <select
                      value={capacidad}
                      onChange={(e) => setCapacidad(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-[#C2005A] cursor-pointer block"
                      required
                    >
                      {CAPACIDADES_ALMACENAMIENTO_OPCIONES.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Cantidad *
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={cantidad}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCantidad(val === "" ? "" : Number(val));
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A]"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Adquisición *
                    </label>
                    <select
                      value={adquisicion}
                      onChange={(e) => setAdquisicion(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-[#C2005A] cursor-pointer block"
                      required
                    >
                      <option value="" disabled>
                        Seleccionar
                      </option>
                      {ADQUISICION_OPCIONES.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Año *
                    </label>
                    <select
                      value={anio}
                      onChange={(e) => setAnio(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-[#C2005A] cursor-pointer block"
                      required
                    >
                      {aniosOpciones.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    Área *
                  </label>
                  <select
                    value={area}
                    onChange={(e) => {
                        setArea(e.target.value);
                        setUbicacion("");
                      }}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-[#C2005A] cursor-pointer block"
                    required
                  >
                    {AREAS_OPCIONES.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                {area === "Exterior" ? (
                  <CoordinateInput
                    value={ubicacion}
                    onChange={(val) => setUbicacion(val)}
                    required={true}
                  />
                ) : (
                  <NotaInput value={ubicacion} onChange={(val) => setUbicacion(val)} />
                )}

                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    Observaciones (opcional)
                  </label>
                  <textarea
                    rows={2}
                    value={observaciones}
                    onChange={(e) => setObservaciones(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A] resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-[#C2005A] hover:bg-[#A0004A] text-white font-bold py-2.5 rounded-xl transition-colors text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-2"
                >
                  {submitting ? "Guardando..." : "Guardar Stock"}
                </button>
              </form>
            </div>

            {/* Acciones de Excel y PDF */}
            <div className="bg-white p-4 rounded-2xl border border-rose-100 shadow-sm space-y-2">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                accept=".xlsx, .xls"
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={submitting}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 rounded-xl transition-colors text-xs flex items-center justify-center gap-2 cursor-pointer shadow-sm disabled:opacity-50"
              >
                <Upload className="w-4 h-4 text-emerald-200" />
                {submitting ? "Procesando..." : "Cargar Excel (.xlsx)"}
              </button>
              <p className="text-[10px] text-slate-400 leading-snug">
                Columnas: Tipo, Capacidad, Marca, Modelo, Cantidad, Adquisición, Año
                Adquisición, Área, Ubicación/GPS, Observaciones. Las
                cantidades se suman a los stacks existentes.
              </p>

              <button
                type="button"
                onClick={() => descargarExcel()}
                className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-bold py-2 rounded-xl transition-colors text-xs flex items-center justify-center gap-2 cursor-pointer shadow-sm"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-200" />
                Descargar Excel (.xlsx)
              </button>

              <button
                type="button"
                onClick={() => descargarPDF()}
                className="w-full bg-slate-800 hover:bg-slate-900 text-white font-bold py-2 rounded-xl transition-colors text-xs flex items-center justify-center gap-2 cursor-pointer shadow-sm"
              >
                <FileText className="w-4 h-4 text-rose-400" />
                Descargar PDF ({unidadesFiltradas.length})
              </button>
            </div>
          </div>

          {/* Tabla de Registros */}
          <div className="lg:col-span-3 space-y-4">
            <div className="bg-white p-4 rounded-2xl border border-rose-100 shadow-sm space-y-3">
              <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
                <div className="relative w-full md:w-96">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Buscar por tipo, capacidad, marca, modelo, área o ubicación..."
                    className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#C2005A]"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs w-full md:w-auto justify-start md:justify-end">
                  <div className="flex items-center gap-1 text-slate-500 font-semibold mr-1">
                    <Filter className="w-3.5 h-3.5" />
                    <span>Filtros:</span>
                  </div>

                  <select
                    value={selectedTipoFilter}
                    onChange={(e) => setSelectedTipoFilter(e.target.value)}
                    className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none cursor-pointer"
                  >
                    <option value="TODOS">Todos los tipos</option>
                    {TIPOS_UNIDAD_ALMACENAMIENTO_OPCIONES.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>

                  <select
                    value={selectedCapacidadFilter}
                    onChange={(e) => setSelectedCapacidadFilter(e.target.value)}
                    className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none cursor-pointer"
                  >
                    <option value="TODAS">Todas las capacidades</option>
                    {CAPACIDADES_ALMACENAMIENTO_OPCIONES.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>

                  <select
                    value={selectedAreaFilter}
                    onChange={(e) => setSelectedAreaFilter(e.target.value)}
                    className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none cursor-pointer"
                  >
                    <option value="TODAS">Todas las áreas</option>
                    {AREAS_OPCIONES.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>

                  <MarcaFilterSelect
                    value={selectedMarcaFilter}
                    onChange={setSelectedMarcaFilter}
                    opciones={marcasOpciones}
                  />

                  <select
                    value={selectedAdquisicionFilter}
                    onChange={(e) => setSelectedAdquisicionFilter(e.target.value)}
                    className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none cursor-pointer"
                  >
                    <option value="TODAS">Adquisición</option>
                    {opcionesAdquisicionFiltro.map((adq) => (
                      <option key={adq} value={adq}>
                        {adq}
                      </option>
                    ))}
                  </select>

                  <select
                    value={selectedAnioFilter}
                    onChange={(e) => setSelectedAnioFilter(e.target.value)}
                    className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none cursor-pointer"
                  >
                    <option value="TODOS">Años</option>
                    {aniosOpciones.map((y) => (
                      <option key={y} value={y.toString()}>
                        {y}
                      </option>
                    ))}
                  </select>

                  {/* Sobre qué fecha aplican el rango y el orden de la tabla */}
                  <select
                    value={campoFecha}
                    onChange={(e) => setCampoFecha(e.target.value as "ninguno" | "updatedAt" | "createdAt")}
                    className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none cursor-pointer"
                    title="El rango de fechas y el orden de la tabla usan esta fecha"
                  >
                    <option value="ninguno">Sin ordenar</option>
                    <option value="updatedAt">Última modificación</option>
                    <option value="createdAt">Fecha de carga</option>
                  </select>

                  {/* Filtro por rango de la fecha elegida */}
                  <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1">
                    <input
                      type="date"
                      value={fechaDesde}
                      onChange={(e) => setFechaDesde(e.target.value)}
                      max={fechaHasta || undefined}
                      title="Fecha de carga desde"
                      className="bg-transparent text-slate-700 font-medium focus:outline-none cursor-pointer text-[11px] w-[118px]"
                    />
                    <span className="text-slate-400 text-[11px]">→</span>
                    <input
                      type="date"
                      value={fechaHasta}
                      onChange={(e) => setFechaHasta(e.target.value)}
                      min={fechaDesde || undefined}
                      title="Fecha de carga hasta"
                      className="bg-transparent text-slate-700 font-medium focus:outline-none cursor-pointer text-[11px] w-[118px]"
                    />
                    {hayFiltroFecha && (
                      <button
                        type="button"
                        onClick={() => {
                          setFechaDesde("");
                          setFechaHasta("");
                        }}
                        className="p-0.5 hover:bg-slate-200 text-slate-500 rounded-md transition-colors cursor-pointer"
                        title="Limpiar filtro de fecha"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Acciones sobre las filas marcadas con las casillas */}
            <BarraSeleccion
              total={itemsSeleccionados.length}
              onExportarExcel={() => descargarExcel(itemsSeleccionados)}
              onExportarPDF={() => descargarPDF(itemsSeleccionados)}
              onEditar={() => setIsEditarSeleccionOpen(true)}
              onEliminar={() => setIsEliminarSeleccionOpen(true)}
              onLimpiar={() => setSeleccionados(new Set())}
            />

            <div className="bg-white rounded-2xl border border-rose-100 shadow-sm overflow-hidden flex flex-col justify-between">
              <div className="w-full overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[640px]">
                  <thead className="bg-rose-50/50 text-slate-600 font-bold border-b border-rose-100">
                    <tr>
                      {/* Casilla para seleccionar toda la página visible */}
                      <th className="px-3 py-3 w-10">
                        <input
                          type="checkbox"
                          checked={paginaCompletaSeleccionada}
                          onChange={alternarPaginaCompleta}
                          title="Seleccionar los registros de esta página"
                          className="w-4 h-4 accent-[#C2005A] cursor-pointer"
                        />
                      </th>
                      <th className="px-3 py-3 whitespace-nowrap">Tipo</th>
                      <th className="px-3 py-3 whitespace-nowrap">Capacidad</th>
                      <th className="px-3 py-3 whitespace-nowrap">Marca / Modelo</th>
                      <th className="px-3 py-3 whitespace-nowrap">Observaciones</th>
                      <th className="px-3 py-3 text-center whitespace-nowrap">Cantidad</th>
                      <th className="px-3 py-3 whitespace-nowrap">Adquisición</th>
                      <th className="px-3 py-3 whitespace-nowrap">Año</th>
                      <th className="px-3 py-3 whitespace-nowrap">Área / Ubicación</th>
                      <th className="px-3 py-3 whitespace-nowrap">Ingresó al sistema</th>
                      <th className="px-3 py-3 whitespace-nowrap">Última modificación</th>
                      <th className="px-3 py-3 text-center whitespace-nowrap">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {loading ? (
                      <tr>
                        <td colSpan={12} className="text-center py-8 text-slate-400">
                          Cargando unidades de almacenamiento...
                        </td>
                      </tr>
                    ) : unidadesPaginadas.length === 0 ? (
                      <tr>
                        <td colSpan={12} className="text-center py-8 text-slate-400">
                          No se encontraron unidades con los criterios de búsqueda.
                        </td>
                      </tr>
                    ) : (
                      unidadesPaginadas.map((item) => (
                        <tr
                          key={item._id}
                          className={`transition-colors ${
                            seleccionados.has(item._id)
                              ? "bg-rose-50/60"
                              : "hover:bg-rose-50/20"
                          }`}
                        >
                          <td className="px-3 py-3">
                            <input
                              type="checkbox"
                              checked={seleccionados.has(item._id)}
                              onChange={() => alternarSeleccion(item._id)}
                              className="w-4 h-4 accent-[#C2005A] cursor-pointer"
                            />
                          </td>
                          <td className="px-3 py-3 font-bold text-[#C2005A] whitespace-nowrap">
                            {item.tipo}
                          </td>
                          <td className="px-3 py-3 text-slate-600 font-medium whitespace-nowrap">
                            {item.capacidad}
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            {item.marca || item.modelo ? (
                              <>
                                <span className="block font-semibold text-slate-700">
                                  {item.marca || "—"}
                                </span>
                                {item.modelo && (
                                  <span className="block text-[11px] text-slate-400">
                                    {item.modelo}
                                  </span>
                                )}
                              </>
                            ) : (
                              <span className="text-slate-300">—</span>
                            )}
                          </td>
                          <td className="px-3 py-3 text-slate-600 font-medium align-top">
                            {(() => {
                              const { descripcion, series } = separarObservaciones(
                                item.observaciones,
                              );
                              return (
                                <>
                                  {descripcion && (
                                    <span className="block whitespace-nowrap">
                                      {descripcion}
                                    </span>
                                  )}
                                  {series.length > 0 && (
                                    <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 mt-1 text-[11px] whitespace-nowrap">
                                      {series.map((ns) => (
                                        <span key={ns} className="font-mono text-slate-500">
                                          <span className="font-sans font-semibold text-slate-400">
                                            N/S:
                                          </span>{" "}
                                          {ns}
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                </>
                              );
                            })()}
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => handleAjustarCantidad(item, -1)}
                                disabled={item.cantidad <= 0}
                                className="p-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                                title="Restar 1"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="font-bold text-slate-800 w-8 text-center">
                                {item.cantidad}
                              </span>
                              <button
                                onClick={() => handleAjustarCantidad(item, 1)}
                                className="p-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg cursor-pointer"
                                title="Sumar 1"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          </td>
                          <td className="px-3 py-3 text-slate-600 font-medium whitespace-nowrap">
                            {item.adquisicion || "N/A"}
                          </td>
                          <td className="px-3 py-3 text-slate-600 whitespace-nowrap">
                            {item.anio_adquisicion || "N/A"}
                          </td>
                          <td
                            className="px-3 py-3 text-slate-700 font-semibold max-w-[150px] truncate"
                            title={`${item.area || "N/A"}${
                              item.ubicacion && item.ubicacion !== "N/A" ? ` - ${item.ubicacion}` : ""
                            }`}
                          >
                            <span className="block truncate">{item.area || "N/A"}</span>
                            {item.ubicacion && item.ubicacion !== "N/A" && (
                              <span className="text-slate-400 block text-[11px] font-normal truncate">
                                {item.ubicacion}
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-3 text-slate-600 whitespace-nowrap text-[11px]">
                            {item.createdAt
                              ? new Date(item.createdAt).toLocaleDateString("es-MX", {
                                  year: "numeric",
                                  month: "short",
                                  day: "numeric",
                                })
                              : "N/A"}
                          </td>
                          <td className="px-3 py-3 text-slate-600 whitespace-nowrap text-[11px]">
                            {item.updatedAt
                              ? new Date(item.updatedAt).toLocaleString("es-MX", {
                                  year: "numeric",
                                  month: "short",
                                  day: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })
                              : "N/A"}
                          </td>
                          <td className="px-3 py-3 text-center space-x-1 whitespace-nowrap">
                            <button
                              onClick={() => {
                                setSelectedUnidad(item);
                                setIsEditOpen(true);
                              }}
                              className="p-1.5 hover:bg-rose-50 text-[#C2005A] rounded-lg transition-colors cursor-pointer inline-block"
                              title="Editar"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => {
                                setSelectedUnidad(item);
                                setIsDeleteOpen(true);
                              }}
                              className="p-1.5 hover:bg-red-50 text-red-500 rounded-lg transition-colors cursor-pointer inline-block"
                              title="Eliminar"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {!loading && unidadesFiltradas.length > 0 && (
                <div className="px-4 py-3 border-t border-rose-100 bg-rose-50/20 flex items-center justify-between text-xs text-slate-600">
                  <div>
                    Mostrando{" "}
                    <span className="font-semibold">
                      {(currentPage - 1) * ITEMS_PER_PAGE + 1}
                    </span>{" "}
                    a{" "}
                    <span className="font-semibold">
                      {Math.min(currentPage * ITEMS_PER_PAGE, unidadesFiltradas.length)}
                    </span>{" "}
                    de{" "}
                    <span className="font-semibold">{unidadesFiltradas.length}</span>{" "}
                    resultados
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                      disabled={currentPage === 1}
                      className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                      title="Página anterior"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="px-3 font-medium text-slate-700">
                      Página {currentPage} de {totalPages}
                    </span>
                    <button
                      onClick={() =>
                        setCurrentPage((prev) => Math.min(prev + 1, totalPages))
                      }
                      disabled={currentPage === totalPages}
                      className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                      title="Página siguiente"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modales */}
      {isEditarSeleccionOpen && (
        <EditarSeleccionModal
          items={itemsSeleccionados}
          token={token}
          urlActualizar={(item) => `${API_URL}/unidades-almacenamiento/${item._id}`}
          onClose={() => setIsEditarSeleccionOpen(false)}
          onSuccess={(msg) => {
            setSuccess(msg);
            setSeleccionados(new Set());
            cargarUnidades();
          }}
          onError={(msg) => setError(msg)}
        />
      )}

      {isEliminarSeleccionOpen && (
        <EliminarSeleccionModal
          items={itemsSeleccionados}
          token={token}
          urlEliminar={(item) => `${API_URL}/unidades-almacenamiento/${item._id}`}
          onClose={() => setIsEliminarSeleccionOpen(false)}
          onTerminado={({ mensaje, conErrores }) => {
            setCurrentPage(1);
            // Primero recargar: la recarga limpia los mensajes anteriores
            cargarUnidades();
            if (conErrores) {
              // Los que fallaron siguen en la tabla y quedan seleccionados
              setError(mensaje);
            } else {
              setSeleccionados(new Set());
              setSuccess(mensaje);
            }
          }}
        />
      )}

      {isEditOpen && selectedUnidad && (
        <EditUnidadAlmacenamientoModal
          unidad={selectedUnidad}
          token={token}
          onClose={() => setIsEditOpen(false)}
          onSuccess={() => {
            setSuccess("Unidad actualizada correctamente");
            cargarUnidades();
          }}
          onError={(msg) => setError(msg)}
        />
      )}

      {isDeleteOpen && selectedUnidad && (
        <DeleteUnidadAlmacenamientoModal
          unidad={selectedUnidad}
          token={token}
          onClose={() => setIsDeleteOpen(false)}
          onSuccess={(msg) => {
            setSuccess(msg);
            cargarUnidades();
          }}
          onError={(msg) => setError(msg)}
        />
      )}
    </div>
  );
};
