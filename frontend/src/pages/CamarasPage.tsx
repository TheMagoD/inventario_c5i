import React, { useState, useEffect, useMemo, useRef } from "react";
import { BarraSeleccion } from "../components/common/BarraSeleccion";
import { EliminarSeleccionModal } from "../components/common/EliminarSeleccionModal";
import { EditarSeleccionModal } from "../components/common/EditarSeleccionModal";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  ArrowLeft,
  Camera,
  Plus,
  Search,
  Trash2,
  Edit,
  AlertCircle,
  CheckCircle,
  RefreshCw,
  Filter,
  Barcode,
  Download,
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
import JsBarcode from "jsbarcode";

import {
  AREAS_OPCIONES,
  TIPOS_CAMARA_OPCIONES,
  ADQUISICION_OPCIONES,
  ESTADO_OPCIONES,
  COLORES_CAMARA_OPCIONES,
  type CamaraItem,
} from "../types/inventario";
import { normalizarOpcion, useOpcionesConDatos } from "../utils/catalogos";
import { leerColumna } from "../utils/excel";

import { EditCamaraModal } from "../components/inventory/EditCamaraModal";
import { ColorCamaraDot } from "../components/inventory/ColorCamaraDot";
import { DeleteCamaraModal } from "../components/inventory/DeleteCamaraModal";
import { CoordinateInput } from "../components/common/CoordinateInput";
import { NotaInput } from "../components/common/NotaInput";
import { MarcaFilterSelect } from "../components/common/MarcaFilterSelect";
import { normalizarMarca, useMarcasOpciones } from "../utils/marcas";

// Devuelve el color solo si es uno de los permitidos (Blanco/Negro/Gris);
// cualquier otro valor del Excel se ignora y la cámara queda sin color.
const normalizarColorCamara = (valor: unknown): string => {
  const normalizado = normalizarOpcion(valor, COLORES_CAMARA_OPCIONES, "");
  return (COLORES_CAMARA_OPCIONES as readonly string[]).includes(normalizado)
    ? normalizado
    : "";
};

export const CamarasPage: React.FC = () => {
  const navigate = useNavigate();
  const { token } = useAuth();

  const [camaras, setCamaras] = useState<CamaraItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [success, setSuccess] = useState<string>("");

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedAreaFilter, setSelectedAreaFilter] = useState("TODAS");
  const [selectedTipoFilter, setSelectedTipoFilter] = useState("TODOS");
  const [selectedAdquisicionFilter, setSelectedAdquisicionFilter] =
    useState("TODAS");
  const [selectedMarcaFilter, setSelectedMarcaFilter] = useState("TODAS");
  const marcasOpciones = useMarcasOpciones(camaras);
  const [selectedAnioFilter, setSelectedAnioFilter] = useState("TODOS");
  // Incluye valores ya guardados que no están en el catálogo (p. ej. "FASP")
  const opcionesAdquisicionFiltro = useOpcionesConDatos(camaras, ADQUISICION_OPCIONES);
  const [selectedEstadoFilter, setSelectedEstadoFilter] = useState("TODOS");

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
  const [isBarcodeOpen, setIsBarcodeOpen] = useState(false);
  const [selectedCamara, setSelectedCamara] = useState<CamaraItem | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [numSerie, setNumSerie] = useState("");
  const [marca, setMarca] = useState("");
  const [modelo, setModelo] = useState("");
  const [color, setColor] = useState<string>("");
  const [tipo, setTipo] = useState<string>(TIPOS_CAMARA_OPCIONES[0]);
  const [adquisicion, setAdquisicion] = useState<string>("");
  const [area, setArea] = useState<string>(AREAS_OPCIONES[0]);
  const [ubicacion, setUbicacion] = useState("");
  const [anio, setAnio] = useState<number>(new Date().getFullYear());

  const [modoCargaRapida, setModoCargaRapida] = useState<boolean>(true);
  const numSerieInputRef = useRef<HTMLInputElement | null>(null);

  const resetForm = (limpiarTodo: boolean = false) => {
    // N° de Serie y Ubicación SIEMPRE se borran al guardar
    setNumSerie("");
    setUbicacion("");

    // Si se fuerza la limpieza total o si NO está activo el modo carga rápida:
    if (limpiarTodo || !modoCargaRapida) {
      setMarca("");
      setModelo("");
      setColor("");
      setTipo(TIPOS_CAMARA_OPCIONES[0]);
      setAdquisicion("");
      setArea(AREAS_OPCIONES[0]);
      setAnio(new Date().getFullYear());
    }
  };

  const cargarCamaras = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_URL}/camaras`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.mensaje || "Error al obtener cámaras");
      setCamaras(data);
    } catch (err: unknown) {
      if (err instanceof Error) setError(err.message);
      else setError("Error de conexión con el servidor");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarCamaras();
  }, [token]);

  useEffect(() => {
    setCurrentPage(1);
  }, [
    searchTerm,
    selectedAreaFilter,
    selectedTipoFilter,
    selectedAdquisicionFilter,
    selectedMarcaFilter,
    selectedAnioFilter,
    selectedEstadoFilter,
    campoFecha,
    fechaDesde,
    fechaHasta,
  ]);

  useEffect(() => {
    if (isBarcodeOpen && selectedCamara && canvasRef.current) {
      try {
        const textLength = selectedCamara.num_serie.length;

        let dynamicWidth = 1.2;
        let fontSize = 10;

        if (textLength > 16) {
          dynamicWidth = 0.8;
          fontSize = 8;
        } else if (textLength > 11) {
          dynamicWidth = 1.0;
          fontSize = 9;
        }

        JsBarcode(canvasRef.current, selectedCamara.num_serie, {
          format: "CODE128",
          lineColor: "#000000",
          width: dynamicWidth,
          height: 30,
          displayValue: true,
          fontSize: fontSize,
          textMargin: 2,
          margin: 4,
        });
      } catch (e) {
        console.error("Error generando código de barras:", e);
      }
    }
  }, [isBarcodeOpen, selectedCamara]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adquisicion) {
      setError("Por favor, selecciona una opción de adquisición.");
      return;
    }

    setSubmitting(true);
    setError("");
    setSuccess("");

    const payload = {
      num_serie: numSerie,
      marca,
      modelo,
      color: color || "",
      tipo,
      adquisicion,
      area,
      ubicacion: ubicacion.trim() ? ubicacion.trim() : "N/A",
      anio_adquisicion: Number(anio),
      estado: "operativa",
    };

    try {
      const res = await fetch(`${API_URL}/camaras`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.mensaje || "Error al registrar cámara");

      setSuccess("Cámara registrada correctamente");
      resetForm();
      cargarCamaras();
      numSerieInputRef.current?.focus();
    } catch (err: unknown) {
      if (err instanceof Error) setError(err.message);
      else setError("Error al guardar la cámara");
    } finally {
      setSubmitting(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        // Usar ArrayBuffer en lugar de BinaryString (compatible en producción)
        const data = new Uint8Array(evt.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];

        const rows: any[] = XLSX.utils.sheet_to_json(worksheet);

        if (rows.length === 0) {
          setError("El archivo Excel está vacío.");
          return;
        }

        setSubmitting(true);
        setError("");

        // 1. Obtener las cámaras ya registradas en la BD para filtrado previo
        let seriesExistentesEnBD = new Set<string>();
        try {
          const resGet = await fetch(`${API_URL}/camaras`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });
          if (resGet.ok) {
            const camarasActuales = await resGet.json();
            camarasActuales.forEach((c: any) => {
              if (c.num_serie)
                seriesExistentesEnBD.add(String(c.num_serie).trim());
            });
          }
        } catch (err) {
          console.error("No se pudo verificar la lista previa de cámaras", err);
        }

        const seriesProcesadasEnEsteLote = new Set<string>();
        const payloadLote: any[] = [];
        let countFallidos = 0;

        // 2. Filtrar y preparar el arreglo masivo en memoria
        for (const row of rows) {
          const numeroVal =
            row["N°"] ||
            row["Nº"] ||
            row["N°."] ||
            row["No."] ||
            row["No"] ||
            row["Num"] ||
            row["Número"] ||
            row["numero"];

          const num_serie_raw =
            row["Nº Serie"] || row["nº serie"] || row["num_serie"];
          const marca = row["Marca"] || row["marca"];
          const modelo = row["Modelo"] || row["modelo"];

          if (!num_serie_raw || !marca || !modelo) {
            countFallidos++;
            continue;
          }

          const num_serie = String(num_serie_raw).trim();

          if (
            seriesProcesadasEnEsteLote.has(num_serie) ||
            seriesExistentesEnBD.has(num_serie)
          ) {
            countFallidos++;
            continue;
          }

          seriesProcesadasEnEsteLote.add(num_serie);

          const tipoVal = row["Tipo"] || row["tipo"];
          const adquisicionVal = row["Adquisición"] || row["adquisicion"];
          // El área y la ubicación se leen sin importar mayúsculas, acentos
          // ni cómo esté escrito el encabezado
          const areaVal = leerColumna(row, "Área", "Area");
          const ubicacionVal = leerColumna(
            row,
            "Ubicación / Coordenadas GPS",
            "Ubicación/GPS",
            "Ubicación",
            "Coordenadas GPS",
            "Coordenadas",
            "GPS",
          );
          const anioVal =
            row["Año"] || row["año adquisición"] || row["anio_adquisicion"];
          const colorVal = row["Color"] || row["color"];

          payloadLote.push({
            // Se mapea la columna del número (si existe se convierte a número, si no se deja null o 0)
            no:
              numeroVal && !isNaN(Number(numeroVal)) ? Number(numeroVal) : null,
            num_serie: num_serie,
            marca: String(marca).trim(),
            modelo: String(modelo).trim(),
            // Color opcional: solo se guarda si coincide con Blanco/Negro/Gris
            color: normalizarColorCamara(colorVal),
            tipo:
              tipoVal && String(tipoVal).trim() !== ""
                ? String(tipoVal).trim()
                : "N/A",
            adquisicion: normalizarOpcion(adquisicionVal, ADQUISICION_OPCIONES, "N/A"),
            area: normalizarOpcion(areaVal, AREAS_OPCIONES, "N/A"),
            // Excepción de esta categoría: al cargar por Excel se respeta la
            // ubicación que traiga el archivo aunque el área no sea Exterior
            // (p. ej. una cámara en Almacén que ya tenía coordenadas). Al
            // capturar o editar a mano sigue aplicando la regla de siempre.
            ubicacion:
              ubicacionVal && ubicacionVal.trim() !== "" && ubicacionVal.trim() !== "N/A"
                ? ubicacionVal.trim()
                : "N/A",
            anio_adquisicion:
              anioVal && !isNaN(Number(anioVal))
                ? Number(anioVal)
                : new Date().getFullYear(),
          });
        }

        if (payloadLote.length === 0) {
          setSuccess(
            `Proceso finalizado. Se omitieron ${countFallidos} registros duplicados o vacíos. Novedades registradas: 0`,
          );
          return;
        }

        // 3. Enviar TODO el arreglo en UNA SOLA PETICIÓN HTTP al backend
        const res = await fetch(`${API_URL}/camaras`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payloadLote),
        });

        if (res.ok || res.status === 207) {
          const data = await res.json();
          const insertadosCount = data.insertados ?? payloadLote.length;
          const fallidosTotal = countFallidos + (data.fallidos ?? 0);

          setSuccess(
            `Importación finalizada. Registrados: ${insertadosCount}, Omitidos/Fallidos: ${fallidosTotal}`,
          );
          cargarCamaras();
        } else {
          setError("Error en el servidor al realizar la carga masiva.");
        }
      } catch (err) {
        setError(
          "Error al procesar el archivo Excel. Asegúrate de que el formato sea válido.",
        );
      } finally {
        setSubmitting(false);
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const camarasFiltradas = useMemo(() => {
    return camaras.filter((item) => {
      const term = searchTerm.trim().toLowerCase();
      const isOnlyNumbers = /^\d+$/.test(term);
      // Palabra clave "color": muestra todas las cámaras que tengan un color asignado
      const buscaTodosLosColores = term === "color";

      const matchSearch = buscaTodosLosColores
        ? Boolean(item.color && item.color.trim() !== "")
        : isOnlyNumbers
        ? // 1. Si el usuario escribió SOLO NÚMEROS: buscar únicamente coincidencia EXACTA en 'no'
          String(item.no ?? "").toLowerCase() === term
        : // 2. Si contiene letras o símbolos: realizar la búsqueda general
          item.num_serie?.toLowerCase().includes(term) ||
          item.marca?.toLowerCase().includes(term) ||
          item.modelo?.toLowerCase().includes(term) ||
          item.color?.toLowerCase().includes(term) ||
          item.tipo?.toLowerCase().includes(term) ||
          item.area?.toLowerCase().includes(term) ||
          item.adquisicion?.toLowerCase().includes(term) ||
          item.estado?.toLowerCase().includes(term) ||
          item.ubicacion?.toLowerCase().includes(term) ||
          String(item.anio_adquisicion ?? "")
            .toLowerCase()
            .includes(term);

      const matchArea =
        selectedAreaFilter === "TODAS" || item.area === selectedAreaFilter;
      const matchTipo =
        selectedTipoFilter === "TODOS" || item.tipo === selectedTipoFilter;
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
      const matchEstado =
        selectedEstadoFilter === "TODOS" ||
        (item.estado &&
          item.estado.toLowerCase() === selectedEstadoFilter.toLowerCase());

      // Filtro por fecha de carga (createdAt), comparando solo año/mes/día
      let matchFecha = true;
      if (fechaDesde || fechaHasta) {
        const fechaRef = fechaDelItem(item);
        if (!fechaRef) {
          matchFecha = false;
        } else {
          const fc = new Date(fechaRef);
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

      return (
        matchSearch &&
        matchArea &&
        matchTipo &&
        matchAdquisicion &&
        matchMarca &&
        matchAnio &&
        matchEstado &&
        matchFecha
      );
    });
  }, [
    camaras,
    searchTerm,
    selectedAreaFilter,
    selectedTipoFilter,
    selectedAdquisicionFilter,
    selectedMarcaFilter,
    selectedAnioFilter,
    selectedEstadoFilter,
    campoFecha,
    fechaDesde,
    fechaHasta,
  ]);

  const totalPages = Math.ceil(camarasFiltradas.length / ITEMS_PER_PAGE) || 1;

  // Se acomodan por la fecha elegida: lo más reciente primero.
  // Sin fecha elegida se respeta el orden original.
  const camarasOrdenadas = useMemo(() => {
    if (campoFecha === "ninguno") return camarasFiltradas;
    return [...camarasFiltradas].sort(
      (a, b) =>
        new Date(fechaDelItem(a) || 0).getTime() === 0 &&
        new Date(fechaDelItem(b) || 0).getTime() === 0
          ? 0
          : new Date(fechaDelItem(b) || 0).getTime() -
            new Date(fechaDelItem(a) || 0).getTime(),
    );
  }, [camarasFiltradas, campoFecha]);

  const camarasPaginadas = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return camarasOrdenadas.slice(start, start + ITEMS_PER_PAGE);
  }, [camarasOrdenadas, currentPage]);

  // La selección se busca sobre la lista completa, no solo la página visible
  const itemsSeleccionados = useMemo(
    () => camaras.filter((item) => seleccionados.has(item._id)),
    [camaras, seleccionados],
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
    camarasPaginadas.length > 0 &&
    camarasPaginadas.every((item) => seleccionados.has(item._id));

  const alternarPaginaCompleta = () => {
    setSeleccionados((prev) => {
      const copia = new Set(prev);
      if (paginaCompletaSeleccionada) {
        camarasPaginadas.forEach((item) => copia.delete(item._id));
      } else {
        camarasPaginadas.forEach((item) => copia.add(item._id));
      }
      return copia;
    });
  };

  const handleOpenEdit = (camara: CamaraItem) => {
    setSelectedCamara(camara);
    setIsEditOpen(true);
  };

  const handleOpenDelete = (camara: CamaraItem) => {
    setSelectedCamara(camara);
    setIsDeleteOpen(true);
  };

  const handleOpenBarcode = (camara: CamaraItem) => {
    setSelectedCamara(camara);
    setIsBarcodeOpen(true);
  };

  const downloadBarcode = () => {
    if (!canvasRef.current || !selectedCamara) return;
    const canvas = canvasRef.current;
    const imageURL = canvas.toDataURL("image/png");
    const downloadLink = document.createElement("a");
    downloadLink.href = imageURL;
    downloadLink.download = `${selectedCamara.num_serie}.png`;
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
  };

  const descargarExcel = (lista: CamaraItem[] = camarasOrdenadas) => {
    if (lista.length === 0) {
      setError("No hay cámaras para exportar con los filtros actuales.");
      return;
    }

    const dataFormatted = lista.map((item) => ({
      No: item.no,
      "Nº Serie": item.num_serie,
      Marca: item.marca,
      Modelo: item.modelo,
      Color: item.color || "",
      Tipo: item.tipo || "N/A",
      Adquisición: item.adquisicion || "N/A",
      "Año Adquisición": item.anio_adquisicion || "N/A",
      Área: item.area || "N/A",
      "Ubicación/GPS":
        item.ubicacion && item.ubicacion !== "N/A"
          ? item.ubicacion.replace(/^-+\s*/, "")
          : "",
      Estado: item.estado || "operativa",
      "Ingresó al sistema": item.createdAt
        ? new Date(item.createdAt).toLocaleDateString("es-MX")
        : "N/A",
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataFormatted);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Inventario Cámaras");

    const columnWidths = [
      { wch: 20 },
      { wch: 16 },
      { wch: 20 },
      { wch: 15 },
      { wch: 10 },
      { wch: 15 },
      { wch: 16 },
      { wch: 30 },
      { wch: 12 },
      { wch: 16 },
    ];
    worksheet["!cols"] = columnWidths;

    XLSX.writeFile(
      workbook,
      `inventario-camaras-${new Date().toISOString().slice(0, 10)}.xlsx`,
    );
  };

  const descargarPDF = (lista: CamaraItem[] = camarasOrdenadas) => {
    if (lista.length === 0) {
      setError("No hay cámaras para exportar con los filtros actuales.");
      return;
    }

    const doc = new jsPDF();

    doc.setFontSize(16);
    doc.setTextColor(194, 0, 90);
    doc.text("Reporte de Inventario de Cámaras", 14, 20);

    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text(`Fecha de generación: ${new Date().toLocaleDateString()}`, 14, 26);
    doc.text(`Total de registros: ${lista.length}`, 14, 32);

    const tableColumn = [
      "Nº Serie",
      "Marca",
      "Modelo",
      "Color",
      "Tipo",
      "Adquisición",
      "Año",
      "Área / Ubicación",
      "Estado",
    ];
    const tableRows = lista.map((item) => [
      item.num_serie,
      item.marca,
      item.modelo,
      item.color || "",
      item.tipo || "N/A",
      item.adquisicion || "N/A",
      item.anio_adquisicion || "N/A",
      `${item.area || "N/A"}${
        item.ubicacion && item.ubicacion !== "N/A" ? ` - ${item.ubicacion}` : ""
      }`,
      item.estado || "operativa",
    ]);

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 38,
      theme: "grid",
      headStyles: { fillColor: [194, 0, 90] },
      styles: { fontSize: 8, cellPadding: 3 },
    });

    doc.save(`reporte-camaras-${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  const descargarTodosLosCodigosDeBarrasPDF = () => {
    if (camarasFiltradas.length === 0) {
      setError(
        "No hay cámaras para generar códigos de barras con los filtros actuales.",
      );
      return;
    }

    // compress:true comprime texto/fuentes a nivel de documento
    // (no afecta la calidad de las imágenes).
    const doc = new jsPDF({ compress: true });
    const canvasTemp = document.createElement("canvas");

    // Ya no es el principal responsable del peso del archivo (ver
    // nota abajo), así que puedes subirlo si necesitas más nitidez.
    const RENDER_SCALE = 4;

    const fixedBarWidth = 1.2 * RENDER_SCALE;
    const barcodeHeight = 25 * RENDER_SCALE;
    const barcodeMargin = 3 * RENDER_SCALE;

    const pageMarginX = 14;
    const startY = 18;
    const gapX = 6;
    const gapY = 5;
    const maxPageWidth = 210 - pageMarginX * 2;

    // Grid fijo de 3 columnas en vez de ancho variable por texto.
    const cardsPerRow = 3;
    const cardWidth = (maxPageWidth - gapX * (cardsPerRow - 1)) / cardsPerRow;
    const cardHeight = 24;
    const barcodeImgHeight = 16;

    let currentX = pageMarginX;
    let currentY = startY;

    const drawTitle = () => {
      doc.setFontSize(12);
      doc.setTextColor(194, 0, 90);
      doc.text(
        "Etiquetas de Códigos de Barras",
        14,
        12,
      );
    };

    drawTitle();

    camarasFiltradas.forEach((camara) => {
      try {
        // Sin texto embebido en la imagen: solo las barras.
        JsBarcode(canvasTemp, camara.num_serie, {
          format: "CODE128",
          lineColor: "#000000",
          width: fixedBarWidth,
          height: barcodeHeight,
          displayValue: false,
          margin: barcodeMargin,
        });

        // Binariza el canvas (negro/blanco puro, sin grises de
        // antialiasing). Esto es lo que permite que el PNG comprima
        // muchísimo mejor y de paso deja las barras más definidas.
        const ctx = canvasTemp.getContext("2d");
        if (!ctx) {
          throw new Error("No se pudo obtener el contexto 2D del canvas.");
        }
        const imageData = ctx.getImageData(
          0,
          0,
          canvasTemp.width,
          canvasTemp.height,
        );
        const data = imageData.data;
        for (let i = 0; i < data.length; i += 4) {
          const luminance =
            data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
          const value = luminance < 128 ? 0 : 255;
          data[i] = data[i + 1] = data[i + 2] = value;
          data[i + 3] = 255;
        }
        ctx.putImageData(imageData, 0, 0);

        const imgData = canvasTemp.toDataURL("image/png");

        if (currentX + cardWidth > pageMarginX + maxPageWidth) {
          currentX = pageMarginX;
          currentY += cardHeight + gapY;
        }

        if (currentY + cardHeight > 280) {
          doc.addPage();
          currentX = pageMarginX;
          currentY = startY;
          drawTitle();
        }

        doc.setDrawColor(210, 210, 210);
        doc.roundedRect(currentX, currentY, cardWidth, cardHeight, 1.5, 1.5);

        doc.addImage(
          imgData,
          "PNG",
          currentX + 2,
          currentY + 1.5,
          cardWidth - 4,
          barcodeImgHeight,
        );

        // Texto vectorial real del PDF, no imagen: pesa casi nada.
        doc.setTextColor(0, 0, 0);
        let labelFontSize = 8;
        doc.setFontSize(labelFontSize);
        const maxTextWidth = cardWidth - 4;
        while (
          doc.getTextWidth(camara.num_serie) > maxTextWidth &&
          labelFontSize > 5
        ) {
          labelFontSize -= 0.5;
          doc.setFontSize(labelFontSize);
        }
        doc.text(
          camara.num_serie,
          currentX + cardWidth / 2,
          currentY + barcodeImgHeight + 5.5,
          { align: "center" },
        );

        currentX += cardWidth + gapX;
      } catch (err) {
        console.error("Error generando código adaptativo:", err);
      }
    });

    doc.save(
      `codigos-barras-cámaras-${new Date().toISOString().slice(0, 10)}.pdf`,
    );
  };

  const renderEstadoBadge = (estado?: string) => {
    const est = estado?.toLowerCase() || "operativa";
    switch (est) {
      case "falla":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800 border border-amber-200">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
            En Falla
          </span>
        );
      case "extraviada":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-rose-100 text-rose-800 border border-rose-200">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
            Extraviada
          </span>
        );
      case "operativa":
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Operativa
          </span>
        );
    }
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
                <Camera className="w-5 h-5 text-[#C2005A]" />
                Gestión de Cámaras
              </h1>
              <p className="text-xs text-slate-500">
                Registro e inventario general de cámaras de video
              </p>
            </div>
          </div>
          <button
            onClick={cargarCamaras}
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
            <button
              onClick={() => setError("")}
              className="font-bold cursor-pointer"
            >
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
            <button
              onClick={() => setSuccess("")}
              className="font-bold cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Columna Izquierda: Formulario + Exportar / Importar */}
          <div className="lg:col-span-1 space-y-4">
            <div className="bg-white p-5 rounded-2xl border border-rose-100 shadow-sm h-fit">
              <h2 className="text-base font-bold text-slate-800 mb-4 flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#C2005A]" />
                Registrar Cámara
              </h2>

              <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
                <label className="flex items-start gap-2 p-2.5 bg-rose-50/60 border border-rose-100 rounded-xl cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={modoCargaRapida}
                    onChange={(e) => {
                      const activado = e.target.checked;
                      setModoCargaRapida(activado);
                      if (!activado) {
                        setNumSerie("");
                        setMarca("");
                        setModelo("");
                        setTipo(TIPOS_CAMARA_OPCIONES[0]);
                        setAdquisicion("");
                        setArea(AREAS_OPCIONES[0]);
                        setUbicacion("");
                        setAnio(new Date().getFullYear());
                      }
                    }}
                    className="mt-0.5 accent-[#C2005A] cursor-pointer"
                  />
                  <span className="text-[11px] text-slate-600 leading-snug">
                    <span className="font-bold text-slate-700">
                      Modo carga rápida:
                    </span>{" "}
                    al guardar, mantiene marca, modelo, tipo, adquisición, área
                    y año para la siguiente cámara. Solo tendrás que capturar el
                    N° de serie.
                  </span>
                </label>

                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    Nº de Serie *
                  </label>
                  <input
                    ref={numSerieInputRef}
                    type="text"
                    value={numSerie}
                    onChange={(e) => setNumSerie(e.target.value)}
                    onKeyDown={(e) => {
                      // Detiene el envío del formulario al escanear
                      if (e.key === "Enter") {
                        e.preventDefault();
                      }
                    }}
                    placeholder="Ej. CAM-123456"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A]"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Marca *
                    </label>
                    <input
                      type="text"
                      value={marca}
                      onChange={(e) => setMarca(e.target.value)}
                      placeholder="Hikvision"
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Modelo *
                    </label>
                    <input
                      type="text"
                      value={modelo}
                      onChange={(e) => setModelo(e.target.value)}
                      placeholder="DS-2CD2143G0"
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A]"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-600 mb-1 flex items-center gap-2">
                    Color
                    <span className="text-slate-400 font-normal">(opcional)</span>
                    <ColorCamaraDot color={color} />
                  </label>
                  <select
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-[#C2005A] cursor-pointer block"
                  >
                    <option value="">Sin especificar</option>
                    {COLORES_CAMARA_OPCIONES.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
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
                      {TIPOS_CAMARA_OPCIONES.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </div>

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
                </div>

                <div className="grid grid-cols-2 gap-2">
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

                {area === "Exterior" || area === "C5i" ? (
                  <CoordinateInput
                    value={ubicacion}
                    onChange={(val) => setUbicacion(val)}
                    required={true}
                  />
                ) : (
                  <NotaInput value={ubicacion} onChange={(val) => setUbicacion(val)} />
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-[#C2005A] hover:bg-[#A0004A] text-white font-bold py-2.5 rounded-xl transition-colors text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-2"
                >
                  {submitting ? "Guardando..." : "Guardar Cámara"}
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
                Descargar PDF ({camarasFiltradas.length})
              </button>

              <button
                type="button"
                onClick={descargarTodosLosCodigosDeBarrasPDF}
                className="w-full bg-rose-100 hover:bg-rose-200 text-[#C2005A] font-bold py-2 rounded-xl transition-colors text-xs flex items-center justify-center gap-2 cursor-pointer shadow-sm"
              >
                <Barcode className="w-4 h-4 text-[#C2005A]" />
                Imprimir Códigos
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
                    placeholder="Buscar por Serie, Marca, Modelo, Color, Tipo, Área, Ubicación..."
                    className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#C2005A]"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs w-full md:w-auto justify-start md:justify-end">
                  <div className="flex items-center gap-1 text-slate-500 font-semibold mr-1">
                    <Filter className="w-3.5 h-3.5" />
                    <span>Filtros:</span>
                  </div>

                  <select
                    value={selectedAreaFilter}
                    onChange={(e) => setSelectedAreaFilter(e.target.value)}
                    className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none cursor-pointer"
                  >
                    <option value="TODAS">Todas las áreas</option>
                    {AREAS_OPCIONES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>

                  <select
                    value={selectedTipoFilter}
                    onChange={(e) => setSelectedTipoFilter(e.target.value)}
                    className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none cursor-pointer"
                  >
                    <option value="TODOS">Todos los Tipos</option>
                    {TIPOS_CAMARA_OPCIONES.map((t) => (
                      <option key={t} value={t}>
                        {t}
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
                    onChange={(e) =>
                      setSelectedAdquisicionFilter(e.target.value)
                    }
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

                  <select
                    value={selectedEstadoFilter}
                    onChange={(e) => setSelectedEstadoFilter(e.target.value)}
                    className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none cursor-pointer capitalize"
                  >
                    <option value="TODOS">Estados</option>
                    {(
                      ESTADO_OPCIONES || ["operativa", "falla", "extraviada"]
                    ).map((est) => (
                      <option key={est} value={est}>
                        {est.charAt(0).toUpperCase() + est.slice(1)}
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
                <table className="w-full text-left text-xs min-w-[780px]">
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
                      <th className="px-3 py-3 whitespace-nowrap">No.</th>
                      <th className="px-3 py-3 whitespace-nowrap">Nº Serie</th>
                      <th className="px-3 py-3 whitespace-nowrap">
                        Marca/Modelo
                      </th>
                      <th className="px-3 py-3 whitespace-nowrap">Tipo</th>
                      <th className="px-3 py-3 whitespace-nowrap">
                        Adquisición
                      </th>
                      <th className="px-3 py-3 whitespace-nowrap">Año</th>
                      <th className="px-3 py-3 whitespace-nowrap">
                        Área / Ubicación
                      </th>
                      <th className="px-3 py-3 whitespace-nowrap">
                        Ingresó al sistema
                      </th>
                      <th className="px-3 py-3 whitespace-nowrap">
                        Última modificación
                      </th>
                      <th className="px-3 py-3 text-center whitespace-nowrap">
                        Estado
                      </th>
                      <th className="px-3 py-3 text-center whitespace-nowrap">
                        Acciones
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {loading ? (
                      <tr>
                        <td
                          colSpan={11}
                          className="text-center py-8 text-slate-400"
                        >
                          Cargando inventario de cámaras...
                        </td>
                      </tr>
                    ) : camarasPaginadas.length === 0 ? (
                      <tr>
                        <td
                          colSpan={11}
                          className="text-center py-8 text-slate-400"
                        >
                          No se encontraron cámaras con los criterios de
                          búsqueda.
                        </td>
                      </tr>
                    ) : (
                      camarasPaginadas.map((item) => (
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
                            {item.no}
                          </td>
                          <td className="px-3 py-3 font-bold text-[#C2005A] whitespace-nowrap">
                            {item.num_serie}
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <div>
                                <span className="font-semibold text-slate-800 block">
                                  {item.marca}
                                </span>
                                <span className="text-slate-400 block text-[11px]">
                                  {item.modelo}
                                </span>
                              </div>
                              <ColorCamaraDot color={item.color} />
                            </div>
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium text-[11px]">
                              {item.tipo || "N/A"}
                            </span>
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
                              item.ubicacion && item.ubicacion !== "N/A"
                                ? ` - ${item.ubicacion}`
                                : ""
                            }`}
                          >
                            <span className="block truncate">
                              {item.area || "N/A"}
                            </span>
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
                          <td className="px-3 py-3 text-center whitespace-nowrap">
                            {renderEstadoBadge(item.estado)}
                          </td>
                          <td className="px-3 py-3 text-center space-x-1 whitespace-nowrap">
                            <button
                              onClick={() => handleOpenBarcode(item)}
                              className="p-1.5 hover:bg-rose-50 text-[#C2005A] rounded-lg transition-colors cursor-pointer inline-block"
                              title="Generar código de barras"
                            >
                              <Barcode className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleOpenEdit(item)}
                              className="p-1.5 hover:bg-rose-50 text-[#C2005A] rounded-lg transition-colors cursor-pointer inline-block"
                              title="Editar cámara"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleOpenDelete(item)}
                              className="p-1.5 hover:bg-red-50 text-red-500 rounded-lg transition-colors cursor-pointer inline-block"
                              title="Eliminar cámara"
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

              {!loading && camarasFiltradas.length > 0 && (
                <div className="px-4 py-3 border-t border-rose-100 bg-rose-50/20 flex items-center justify-between text-xs text-slate-600">
                  <div>
                    Mostrando{" "}
                    <span className="font-semibold">
                      {(currentPage - 1) * ITEMS_PER_PAGE + 1}
                    </span>{" "}
                    a{" "}
                    <span className="font-semibold">
                      {Math.min(
                        currentPage * ITEMS_PER_PAGE,
                        camarasFiltradas.length,
                      )}
                    </span>{" "}
                    de{" "}
                    <span className="font-semibold">
                      {camarasFiltradas.length}
                    </span>{" "}
                    resultados
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() =>
                        setCurrentPage((prev) => Math.max(prev - 1, 1))
                      }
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

      {/* Modal Código de Barras */}
      {isBarcodeOpen && selectedCamara && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-xs w-full shadow-2xl border border-rose-100 space-y-4 text-center relative">
            <button
              onClick={() => setIsBarcodeOpen(false)}
              className="absolute top-4 right-4 p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-full transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div>
              <h3 className="text-sm font-bold text-slate-800 flex items-center justify-center gap-2">
                <Barcode className="w-4 h-4 text-[#C2005A]" />
                Código de Barras
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Serie:{" "}
                <span className="font-bold text-[#C2005A]">
                  {selectedCamara.num_serie}
                </span>
              </p>
            </div>

            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 flex justify-center items-center">
              <canvas
                ref={canvasRef}
                className="bg-white p-2 rounded-lg shadow-sm"
              />
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsBarcodeOpen(false)}
                className="w-1/3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold py-2 rounded-xl cursor-pointer"
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={downloadBarcode}
                className="w-1/3 bg-slate-800 hover:bg-slate-900 text-white text-[11px] font-bold py-2 rounded-xl shadow-md cursor-pointer flex justify-center items-center gap-1"
              >
                <Download className="w-3 h-3" />
                Guardar
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!canvasRef.current) return;
                  const dataUrl = canvasRef.current.toDataURL("image/png");
                  const ventanaImpresion = window.open("", "_blank");
                  if (ventanaImpresion) {
                    ventanaImpresion.document.write(`
                      <html>
                        <head><title>Imprimir Código - ${selectedCamara.num_serie}</title></head>
                        <body style="text-align:center; font-family:sans-serif; padding-top:30px;">
                          <div style="display:inline-block; border:1px dashed #bbb; padding:8px 12px; border-radius:6px;">
                            <img src="${dataUrl}" style="max-height:55px;" />
                          </div>
                          <script>
                            window.onload = function() { window.print(); window.close(); }
                          </script>
                        </body>
                      </html>
                    `);
                    ventanaImpresion.document.close();
                  }
                }}
                className="w-1/3 bg-[#C2005A] hover:bg-[#A0004A] text-white text-[11px] font-bold py-2 rounded-xl shadow-md cursor-pointer flex justify-center items-center gap-1"
              >
                <Barcode className="w-3 h-3" />
                Imprimir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modales */}
      {isEditarSeleccionOpen && (
        <EditarSeleccionModal
          items={itemsSeleccionados}
          token={token}
          permitirColor
          urlActualizar={(item) => `${API_URL}/camaras/${item._id}`}
          onClose={() => setIsEditarSeleccionOpen(false)}
          onSuccess={(msg) => {
            setSuccess(msg);
            setSeleccionados(new Set());
            cargarCamaras();
          }}
          onError={(msg) => setError(msg)}
        />
      )}

      {isEliminarSeleccionOpen && (
        <EliminarSeleccionModal
          items={itemsSeleccionados}
          token={token}
          urlEliminar={(item) => `${API_URL}/camaras/${item._id}`}
          onClose={() => setIsEliminarSeleccionOpen(false)}
          onTerminado={({ mensaje, conErrores }) => {
            setCurrentPage(1);
            // Primero recargar: la recarga limpia los mensajes anteriores
            cargarCamaras();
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

      {isEditOpen && selectedCamara && (
        <EditCamaraModal
          camara={selectedCamara}
          token={token}
          onClose={() => setIsEditOpen(false)}
          onSuccess={() => {
            setSuccess("Cámara actualizada correctamente");
            cargarCamaras();
          }}
          onError={(msg) => setError(msg)}
        />
      )}

      {isDeleteOpen && selectedCamara && (
        <DeleteCamaraModal
          camara={selectedCamara}
          token={token}
          onClose={() => setIsDeleteOpen(false)}
          onSuccess={() => {
            setSuccess("Cámara eliminada correctamente");
            cargarCamaras();
          }}
          onError={(msg) => setError(msg)}
        />
      )}
    </div>
  );
};
