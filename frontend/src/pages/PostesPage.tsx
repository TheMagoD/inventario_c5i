import React, { useState, useEffect, useMemo, useRef } from "react";
import { BarraSeleccion } from "../components/common/BarraSeleccion";
import { EliminarSeleccionModal } from "../components/common/EliminarSeleccionModal";

import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

import {
  ArrowLeft,
  MapPin,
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

import * as XLSX from "xlsx";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import JsBarcode from "jsbarcode";

import { ADQUISICION_OPCIONES, type PosteItem } from "../types/inventario";
import { normalizarOpcion, useOpcionesConDatos } from "../utils/catalogos";

import { EditPosteModal } from "../components/inventory/EditPosteModal";
import { DeletePosteModal } from "../components/inventory/DeletePosteModal";
import { CoordinateInput } from "../components/common/CoordinateInput";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export const PostesPage: React.FC = () => {
  const navigate = useNavigate();
  const { token } = useAuth();

  const [postes, setPostes] = useState<PosteItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const [error, setError] = useState<string>("");
  const [success, setSuccess] = useState<string>("");

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedAdquisicionFilter, setSelectedAdquisicionFilter] =
    useState("TODAS");
  const [selectedAnioFilter, setSelectedAnioFilter] = useState("TODOS");
  // Incluye valores ya guardados que no están en el catálogo (p. ej. "FASP")
  const opcionesAdquisicionFiltro = useOpcionesConDatos(postes, ADQUISICION_OPCIONES);

  // Orden de la tabla por fecha. Con "ninguno" (lo que sale al abrir)
  // se conserva el orden original.
  const [campoFecha, setCampoFecha] = useState<"ninguno" | "updatedAt" | "createdAt">("ninguno");
  const fechaDelItem = (item: { createdAt?: string; updatedAt?: string }) =>
    campoFecha === "updatedAt" ? item.updatedAt ?? "" : item.createdAt ?? "";

  // Filas marcadas con las casillas (por _id, para que la selección
  // aguante el cambio de página y de filtros)
  const [seleccionados, setSeleccionados] = useState<Set<string>>(new Set());
  const [isEliminarSeleccionOpen, setIsEliminarSeleccionOpen] = useState(false);

  const [currentPage, setCurrentPage] = useState<number>(1);

  const ITEMS_PER_PAGE = 10;

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isBarcodeOpen, setIsBarcodeOpen] = useState(false);

  const [selectedPoste, setSelectedPoste] = useState<PosteItem | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // =========================================================
  // REGIONES Y MUNICIPIOS
  // =========================================================

  const [regionesData, setRegionesData] = useState<any[]>([]);
  const [loadingRegiones, setLoadingRegiones] = useState<boolean>(true);

  const [regionSeleccionada, setRegionSeleccionada] = useState<string>("");

  const [municipioSeleccionado, setMunicipioSeleccionado] =
    useState<string>("");

  // =========================================================
  // FORMULARIO
  // =========================================================

  const [numSerie, setNumSerie] = useState("");
  const [direccion, setDireccion] = useState("");
  const [ubicacion, setUbicacion] = useState("");
  const [adquisicion, setAdquisicion] = useState<string>("");

  const [anioAdquisicion, setAnioAdquisicion] = useState<number>(
    new Date().getFullYear(),
  );

  const [descripcion, setDescripcion] = useState("");

  // =========================================================
  // AÑOS
  // =========================================================

  const aniosOpciones = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const years = [];

    for (let y = currentYear; y >= currentYear - 20; y--) {
      years.push(y);
    }

    return years;
  }, []);

  // =========================================================
  // CARGAR REGIONES
  // =========================================================

  useEffect(() => {
    fetch(`${API_URL}/region`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setRegionesData(data);
        } else {
          console.warn("La API no devolvió un arreglo de regiones:", data);

          setRegionesData([]);
        }

        setLoadingRegiones(false);
      })
      .catch((err) => {
        console.error("Error al cargar regiones:", err);

        setRegionesData([]);
        setLoadingRegiones(false);
      });
  }, [token]);

  // =========================================================
  // NOMBRES DE REGIONES
  // =========================================================

  const regionesOaxaca = useMemo(() => {
    return regionesData.map((item) => item.nombre);
  }, [regionesData]);

  // =========================================================
  // MUNICIPIOS DE LA REGIÓN SELECCIONADA
  // =========================================================

  const municipiosDisponibles = useMemo(() => {
    const regEncontrada = regionesData.find(
      (item) => item.nombre === regionSeleccionada,
    );

    return regEncontrada ? regEncontrada.municipios : [];
  }, [regionSeleccionada, regionesData]);

  // =========================================================
  // RESET FORMULARIO
  // =========================================================

  const resetForm = () => {
    setNumSerie("");
    setDireccion("");
    setUbicacion("");

    setRegionSeleccionada("");
    setMunicipioSeleccionado("");

    setAdquisicion("");

    setAnioAdquisicion(new Date().getFullYear());

    setDescripcion("");
  };

  // =========================================================
  // CARGAR POSTES
  // =========================================================

  const cargarPostes = async () => {
    setLoading(true);
    setError("");

    try {
      const res = await fetch(`${API_URL}/poste`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.mensaje || "Error al obtener postes");
      }

      setPostes(data);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Error de conexión con el servidor");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarPostes();
  }, [token]);

  // =========================================================
  // RESET PAGINACIÓN AL CAMBIAR FILTROS
  // =========================================================

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedAdquisicionFilter, selectedAnioFilter]);

  // =========================================================
  // GENERAR CÓDIGO DE BARRAS
  // =========================================================

  useEffect(() => {
    if (isBarcodeOpen && selectedPoste && canvasRef.current) {
      try {
        const textLength = selectedPoste.num_serie.length;

        let dynamicWidth = 1.2;
        let fontSize = 10;

        if (textLength > 16) {
          dynamicWidth = 0.8;
          fontSize = 8;
        } else if (textLength > 11) {
          dynamicWidth = 1.0;
          fontSize = 9;
        }

        JsBarcode(canvasRef.current, selectedPoste.num_serie, {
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
  }, [isBarcodeOpen, selectedPoste]);

  // =========================================================
  // REGISTRAR POSTE
  // =========================================================

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!adquisicion) {
      setError("Por favor, selecciona una opción de adquisición.");
      return;
    }

    if (!regionSeleccionada || !municipioSeleccionado) {
      setError("Por favor, selecciona una región y un municipio.");
      return;
    }

    setSubmitting(true);
    setError("");
    setSuccess("");

    const payload = {
      num_serie: numSerie.trim(),

      direccion: direccion.trim() ? direccion.trim() : "N/A",

      ubicacion: ubicacion.trim() ? ubicacion.trim() : "N/A",

      region: regionSeleccionada,

      muni: municipioSeleccionado,

      adquisicion,

      anio_adquisicion: anioAdquisicion,

      descripcion: descripcion.trim() ? descripcion.trim() : "N/A",
    };

    try {
      const res = await fetch(`${API_URL}/poste`, {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },

        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.mensaje || "Error al registrar poste");
      }

      setSuccess("Poste registrado correctamente");

      resetForm();

      cargarPostes();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Error al guardar el poste");
      }
    } finally {
      setSubmitting(false);
    }
  };

  // =========================================================
  // IMPORTAR EXCEL
  // =========================================================

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];

    if (!file) return;

    const reader = new FileReader();

    reader.onload = async (evt) => {
      try {
        const bstr = evt.target?.result;

        const workbook = XLSX.read(bstr, {
          type: "binary",
        });

        const firstSheetName = workbook.SheetNames[0];

        const worksheet = workbook.Sheets[firstSheetName];

        const rows: any[] = XLSX.utils.sheet_to_json(worksheet);

        if (rows.length === 0) {
          setError("El archivo Excel está vacío.");

          return;
        }

        setSubmitting(true);
        setError("");

        let countExitosos = 0;
        let countFallidos = 0;

        for (const row of rows) {
          const num_serie =
            row["Nº Serie"] ||
            row["nº serie"] ||
            row["num_serie"] ||
            row["Serie"];

          if (!num_serie) {
            countFallidos++;
            continue;
          }

          const direccionVal = row["Dirección"] || row["direccion"];

          const ubicacionVal =
            row["Coordenadas (GPS)"] ||
            row["Ubicación/GPS"] ||
            row["ubicacion"];

          const regionVal = row["Región"] || row["region"] || "N/A";

          const municipioVal = row["Municipio"] || row["municipio"] || "N/A";

          const adquisicionVal = row["Adquisición"] || row["adquisicion"];

          const anioVal =
            row["Año Adquisición"] ||
            row["Año"] ||
            row["año adquisición"] ||
            row["anio_adquisicion"];

          const descripcionVal = row["Descripción"] || row["descripcion"];

          const payload = {
            num_serie: String(num_serie).trim(),

            direccion:
              direccionVal && String(direccionVal).trim() !== ""
                ? String(direccionVal).trim()
                : "N/A",

            ubicacion:
              ubicacionVal && String(ubicacionVal).trim() !== ""
                ? String(ubicacionVal).trim()
                : "N/A",

            region: String(regionVal).trim(),

            muni: String(municipioVal).trim(),

            adquisicion: normalizarOpcion(adquisicionVal, ADQUISICION_OPCIONES, "N/A"),

            anio_adquisicion:
              anioVal && !isNaN(Number(anioVal))
                ? Number(anioVal)
                : new Date().getFullYear(),

            descripcion:
              descripcionVal && String(descripcionVal).trim() !== ""
                ? String(descripcionVal).trim()
                : "N/A",
          };

          try {
            const res = await fetch(`${API_URL}/poste`, {
              method: "POST",

              headers: {
                "Content-Type": "application/json",

                Authorization: `Bearer ${token}`,
              },

              body: JSON.stringify(payload),
            });

            if (res.ok) {
              countExitosos++;
            } else {
              countFallidos++;
            }
          } catch (err) {
            countFallidos++;
          }
        }

        setSuccess(
          `Importación finalizada. Registrados: ${countExitosos}, Duplicados: ${countFallidos}`,
        );

        cargarPostes();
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

    reader.readAsBinaryString(file);
  };

  // =========================================================
  // FILTRAR POSTES
  // =========================================================

  const postesFiltrados = useMemo(() => {
    return postes.filter((item: any) => {
      const searchLower = searchTerm.toLowerCase();

      const numSerie = item.num_serie?.toLowerCase() || "";

      const direccion = item.direccion?.toLowerCase() || "";

      const ubicacion = item.ubicacion?.toLowerCase() || "";

      const region = item.region?.toLowerCase() || "";

      const municipio = (item.muni || item.municipio || "").toLowerCase();

      const adquisicion = item.adquisicion?.toLowerCase() || "";

      const anioStr = String(item.anio_adquisicion || "");

      const descripcion = item.descripcion?.toLowerCase() || "";

      const matchSearch =
        numSerie.includes(searchLower) ||
        direccion.includes(searchLower) ||
        ubicacion.includes(searchLower) ||
        region.includes(searchLower) ||
        municipio.includes(searchLower) ||
        adquisicion.includes(searchLower) ||
        anioStr.includes(searchLower) ||
        descripcion.includes(searchLower);

      const matchAdquisicion =
        selectedAdquisicionFilter === "TODAS" ||
        item.adquisicion === selectedAdquisicionFilter;

      const matchAnio =
        selectedAnioFilter === "TODOS" ||
        String(item.anio_adquisicion) === selectedAnioFilter;

      return matchSearch && matchAdquisicion && matchAnio;
    });
  }, [postes, searchTerm, selectedAdquisicionFilter, selectedAnioFilter]);

  // =========================================================
  // PAGINACIÓN
  // =========================================================

  const totalPages = Math.ceil(postesFiltrados.length / ITEMS_PER_PAGE) || 1;

  // Se acomodan por la fecha elegida: lo más reciente primero.
  // Sin fecha elegida se respeta el orden original.
  const postesOrdenados = useMemo(() => {
    if (campoFecha === "ninguno") return postesFiltrados;
    return [...postesFiltrados].sort(
      (a, b) =>
        new Date(fechaDelItem(b) || 0).getTime() -
        new Date(fechaDelItem(a) || 0).getTime(),
    );
  }, [postesFiltrados, campoFecha]);

  const postesPaginados = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return postesOrdenados.slice(start, start + ITEMS_PER_PAGE);
  }, [postesOrdenados, currentPage]);

  // La selección se busca sobre la lista completa, no solo la página visible
  const itemsSeleccionados = useMemo(
    () => postes.filter((item) => seleccionados.has(item._id)),
    [postes, seleccionados],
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
    postesPaginados.length > 0 &&
    postesPaginados.every((item) => seleccionados.has(item._id));

  const alternarPaginaCompleta = () => {
    setSeleccionados((prev) => {
      const copia = new Set(prev);
      if (paginaCompletaSeleccionada) {
        postesPaginados.forEach((item) => copia.delete(item._id));
      } else {
        postesPaginados.forEach((item) => copia.add(item._id));
      }
      return copia;
    });
  };

  // =========================================================
  // DESCARGAR CÓDIGO DE BARRAS
  // =========================================================

  const downloadBarcode = () => {
    if (!canvasRef.current || !selectedPoste) {
      return;
    }

    const canvas = canvasRef.current;

    const imageURL = canvas.toDataURL("image/png");

    const downloadLink = document.createElement("a");

    downloadLink.href = imageURL;

    downloadLink.download = `${selectedPoste.num_serie}.png`;

    document.body.appendChild(downloadLink);

    downloadLink.click();

    document.body.removeChild(downloadLink);
  };

  // =========================================================
  // DESCARGAR EXCEL
  // =========================================================

  const descargarExcel = (lista: PosteItem[] = postesOrdenados) => {
    if (lista.length === 0) {
      setError("No hay postes para exportar con los filtros actuales.");

      return;
    }

    const dataFormatted = lista.map((item: any) => ({
      "Nº Serie": item.num_serie,

      Dirección: item.direccion || "N/A",

      "Coordenadas (GPS)": item.ubicacion || "N/A",

      Región: item.region || "N/A",

      Municipio: item.muni || item.municipio || "N/A",

      Adquisición: item.adquisicion || "N/A",

      "Año Adquisición": item.anio_adquisicion || "N/D",

      Descripción: item.descripcion || "N/A",
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataFormatted);

    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(workbook, worksheet, "Inventario Postes");

    worksheet["!cols"] = [
      { wch: 20 },
      { wch: 25 },
      { wch: 20 },
      { wch: 20 },
      { wch: 20 },
      { wch: 15 },
      { wch: 16 },
      { wch: 25 },
    ];

    XLSX.writeFile(
      workbook,
      `inventario-postes-${new Date().toISOString().slice(0, 10)}.xlsx`,
    );
  };

  // =========================================================
  // DESCARGAR PDF
  // =========================================================

  const descargarPDF = (lista: PosteItem[] = postesOrdenados) => {
    if (lista.length === 0) {
      setError("No hay postes para exportar con los filtros actuales.");

      return;
    }

    const doc = new jsPDF();

    doc.setFontSize(16);
    doc.setTextColor(194, 0, 90);

    doc.text("Reporte de Inventario de Postes", 14, 20);

    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);

    doc.text(`Fecha de generación: ${new Date().toLocaleDateString()}`, 14, 26);

    doc.text(`Total de registros: ${lista.length}`, 14, 32);

    const tableColumn = [
      "Núm. Serie",
      "Dirección",
      "Región / Municipio",
      "Adquisición",
      "Año",
    ];

    const tableRows = lista.map((item: any) => [
      item.num_serie,

      item.direccion || "N/A",

      `${item.region || "N/A"} / ${item.muni || item.municipio || "N/A"}`,

      item.adquisicion || "N/A",

      item.anio_adquisicion || "N/A",
    ]);

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 38,
      theme: "grid",

      headStyles: {
        fillColor: [194, 0, 90],
      },

      styles: {
        fontSize: 8,
        cellPadding: 3,
      },
    });

    doc.save(`reporte-postes-${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  // =========================================================
  // PDF CÓDIGOS DE BARRAS
  // =========================================================

  const descargarTodosLosCodigosDeBarrasPDF = () => {
    if (postesFiltrados.length === 0) {
      setError(
        "No hay postes para generar códigos de barras con los filtros actuales.",
      );

      return;
    }

    const doc = new jsPDF();

    const canvasTemp = document.createElement("canvas");

    const fixedBarWidth = 1.2;
    const fixedFontSize = 8.5;

    const pageMarginX = 14;
    const startY = 18;

    const gapX = 6;
    const gapY = 5;

    const maxPageWidth = 210 - pageMarginX * 2;

    let currentX = pageMarginX;

    let currentY = startY;

    doc.setFontSize(12);

    doc.setTextColor(194, 0, 90);

    doc.text("Etiquetas de Códigos de Barras - Postes", 14, 12);

    postesFiltrados.forEach((poste) => {
      try {
        const textLength = poste.num_serie.length;

        JsBarcode(canvasTemp, poste.num_serie, {
          format: "CODE128",
          lineColor: "#000000",
          width: fixedBarWidth,
          height: 25,
          displayValue: true,
          fontSize: fixedFontSize,
          margin: 3,
          textMargin: 1,
        });

        const imgData = canvasTemp.toDataURL("image/png");

        const dynamicCardWidth = Math.max(
          38,
          Math.min(180, textLength * 3.2 + 16),
        );

        const cardHeight = 22;

        if (currentX + dynamicCardWidth > pageMarginX + maxPageWidth) {
          currentX = pageMarginX;

          currentY += cardHeight + gapY;
        }

        if (currentY + cardHeight > 280) {
          doc.addPage();

          currentX = pageMarginX;

          currentY = startY;

          doc.setFontSize(12);

          doc.setTextColor(194, 0, 90);

          doc.text("Etiquetas de Códigos de Barras - Postes", 14, 12);
        }

        doc.setDrawColor(210, 210, 210);

        doc.roundedRect(
          currentX,
          currentY,
          dynamicCardWidth,
          cardHeight,
          1.5,
          1.5,
        );

        doc.addImage(
          imgData,
          "PNG",
          currentX + 2,
          currentY + 1,
          dynamicCardWidth - 4,
          cardHeight - 2,
        );

        currentX += dynamicCardWidth + gapX;
      } catch (err) {
        console.error("Error generando código adaptativo:", err);
      }
    });

    doc.save(
      `codigos-barras-postes-${new Date().toISOString().slice(0, 10)}.pdf`,
    );
  };

  // =========================================================
  // RENDER
  // =========================================================

  return (
    <div className="min-h-screen bg-rose-50/60 text-slate-800 p-4 sm:p-6 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* HEADER */}
        <header className="flex items-center justify-between bg-white p-4 sm:p-5 rounded-2xl border border-rose-100 shadow-md">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/inventory")}
              className="p-2 bg-rose-50 hover:bg-rose-100 text-[#C2005A] rounded-xl transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>

            <div>
              <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-[#C2005A]" />
                Gestión de Postes
              </h1>

              <p className="text-xs text-slate-500">
                Registro e inventario general de postes y ubicaciones
                geográficas
              </p>
            </div>
          </div>

          <button
            onClick={cargarPostes}
            className="p-2 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl transition-colors cursor-pointer"
            title="Recargar"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </header>

        {/* ERROR */}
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

        {/* SUCCESS */}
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

        {/* CONTENIDO PRINCIPAL */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* =================================================
              COLUMNA IZQUIERDA
          ================================================= */}

          <div className="space-y-4">
            {/* REGISTRAR */}
            <div className="bg-white p-6 rounded-2xl border border-rose-100 shadow-sm h-fit">
              <h2 className="text-base font-bold text-slate-800 mb-4 flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#C2005A]" />
                Registrar Nuevo Poste
              </h2>

              <form onSubmit={handleSubmit} className="space-y-3 text-xs">
                {/* NUMERO SERIE */}
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    Número de Serie *
                  </label>

                  <input
                    type="text"
                    value={numSerie}
                    onChange={(e) => setNumSerie(e.target.value)}
                    placeholder="Ej. SN-POSTE-001"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A]"
                    required
                  />
                </div>

                {/* DIRECCION */}
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    Dirección
                  </label>

                  <input
                    type="text"
                    value={direccion}
                    onChange={(e) => setDireccion(e.target.value)}
                    placeholder="Ej. Av. Principal #123"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A]"
                  />
                </div>

                {/* GPS */}
                <CoordinateInput
                  value={ubicacion}
                  onChange={(val) => setUbicacion(val)}
                  required={false}
                />

                {/* REGION / MUNICIPIO */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Región *
                    </label>

                    <select
                      value={regionSeleccionada}
                      onChange={(e) => {
                        setRegionSeleccionada(e.target.value);

                        setMunicipioSeleccionado("");
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-[#C2005A] cursor-pointer block"
                      required
                      disabled={loadingRegiones}
                    >
                      <option value="" disabled>
                        {loadingRegiones ? "Cargando..." : "Seleccionar"}
                      </option>

                      {regionesOaxaca.map((reg) => (
                        <option key={reg} value={reg}>
                          {reg}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Municipio *
                    </label>

                    <select
                      value={municipioSeleccionado}
                      onChange={(e) => setMunicipioSeleccionado(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-[#C2005A] cursor-pointer block disabled:bg-slate-100 disabled:cursor-not-allowed"
                      required
                      disabled={!regionSeleccionada}
                    >
                      <option value="" disabled>
                        {regionSeleccionada ? "Seleccionar" : "Elija región"}
                      </option>

                      {municipiosDisponibles.map((mun: string) => (
                        <option key={mun} value={mun}>
                          {mun}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* ADQUISICION / AÑO */}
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
                        Seleccionar opción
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
                      Año Adquisición *
                    </label>

                    <select
                      value={anioAdquisicion}
                      onChange={(e) =>
                        setAnioAdquisicion(Number(e.target.value))
                      }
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

                {/* GUARDAR */}
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-[#C2005A] hover:bg-[#A0004A] text-white font-bold py-2.5 rounded-xl transition-colors text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-2"
                >
                  {submitting ? "Guardando..." : "Guardar Poste"}
                </button>
              </form>
            </div>

            {/* ARCHIVOS */}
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
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-xl transition-colors text-xs flex items-center justify-center gap-2 cursor-pointer shadow-sm disabled:opacity-50"
              >
                <Upload className="w-4 h-4 text-emerald-200" />

                {submitting ? "Procesando..." : "Cargar Excel (.xlsx)"}
              </button>

              <button
                type="button"
                onClick={() => descargarExcel()}
                className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-bold py-2.5 rounded-xl transition-colors text-xs flex items-center justify-center gap-2 cursor-pointer shadow-sm"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-200" />
                Descargar Excel (.xlsx)
              </button>

              <button
                type="button"
                onClick={() => descargarPDF()}
                className="w-full bg-slate-800 hover:bg-slate-900 text-white font-bold py-2.5 rounded-xl transition-colors text-xs flex items-center justify-center gap-2 cursor-pointer shadow-sm"
              >
                <FileText className="w-4 h-4 text-rose-400" />
                Descargar PDF ({postesFiltrados.length} registros)
              </button>

              <button
                type="button"
                onClick={descargarTodosLosCodigosDeBarrasPDF}
                className="w-full bg-rose-100 hover:bg-rose-200 text-[#C2005A] font-bold py-2.5 rounded-xl transition-colors text-xs flex items-center justify-center gap-2 cursor-pointer shadow-sm"
              >
                <Barcode className="w-4 h-4 text-[#C2005A]" />
                Imprimir Códigos
              </button>

              <p className="text-[10px] text-slate-400 text-center mt-1">
                * Los campos opcionales vacíos en el Excel se omitirán o
                registrarán como "N/A".
              </p>
            </div>
          </div>

          {/* =================================================
              TABLA
          ================================================= */}

          <div className="lg:col-span-2 space-y-4">
            {/* BUSCADOR */}
            <div className="bg-white p-4 rounded-2xl border border-rose-100 shadow-sm space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />

                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar por S/N, Dirección, Región, Municipio, GPS o Adquisición..."
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#C2005A]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <div className="flex items-center gap-1 text-slate-500 font-semibold mr-1">
                  <Filter className="w-3.5 h-3.5" />
                  <span>Filtros:</span>
                </div>

                <select
                  value={selectedAdquisicionFilter}
                  onChange={(e) => setSelectedAdquisicionFilter(e.target.value)}
                  className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none cursor-pointer"
                >
                  <option value="TODAS">Toda Adquisición</option>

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
                  <option value="TODOS">Todos los Años</option>

                  {aniosOpciones.map((y) => (
                    <option key={y} value={String(y)}>
                      {y}
                    </option>
                  ))}
                </select>

                {/* Orden de la tabla por fecha */}
                <select
                  value={campoFecha}
                  onChange={(e) => setCampoFecha(e.target.value as "ninguno" | "updatedAt" | "createdAt")}
                  className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none cursor-pointer"
                  title="Ordena la tabla por esta fecha"
                >
                  <option value="ninguno">Sin ordenar</option>
                  <option value="updatedAt">Última modificación</option>
                  <option value="createdAt">Fecha de carga</option>
                </select>
              </div>
            </div>

            {/* =================================================
                CONTENEDOR TABLA
            ================================================= */}

            {/* Acciones sobre las filas marcadas con las casillas */}
            <BarraSeleccion
              total={itemsSeleccionados.length}
              onExportarExcel={() => descargarExcel(itemsSeleccionados)}
              onExportarPDF={() => descargarPDF(itemsSeleccionados)}
              onEliminar={() => setIsEliminarSeleccionOpen(true)}
              onLimpiar={() => setSeleccionados(new Set())}
            />

            <div className="bg-white rounded-2xl border border-rose-100 shadow-sm overflow-hidden flex flex-col justify-between">
              {/* SCROLL HORIZONTAL */}
              <div className="overflow-x-auto">
                {/* 
                  IMPORTANTE:
                  El min-w mantiene el tamaño de la tabla.
                  El contenido NO puede hacer crecer
                  las columnas.
                */}
                <table className="w-full min-w-[600px] table-fixed text-left text-xs">
                  <thead className="bg-rose-50/50 text-slate-600 font-bold border-b border-rose-100">
                    <tr>
                      {/* CASILLA DE SELECCIÓN */}
                      <th className="px-4 py-3 w-[4%]">
                        <input
                          type="checkbox"
                          checked={paginaCompletaSeleccionada}
                          onChange={alternarPaginaCompleta}
                          title="Seleccionar los registros de esta página"
                          className="w-4 h-4 accent-[#C2005A] cursor-pointer"
                        />
                      </th>

                      {/* NUMERO SERIE */}
                      <th className="px-4 py-3 w-[15%]">Núm. Serie</th>

                      {/* DIRECCION / GPS */}
                      <th className="px-4 py-3 w-[20%]">Dirección / GPS</th>

                      {/* REGION / MUNICIPIO */}
                      <th className="px-4 py-3 w-[17%]">Región / Municipio</th>

                      {/* ADQUISICION */}
                      <th className="px-4 py-3 w-[12%]">Adquisición</th>

                      {/* AÑO */}
                      <th className="px-4 py-3 w-[7%]">Año</th>

                      {/* ÚLTIMA MODIFICACIÓN */}
                      <th className="px-4 py-3 w-[13%]">Última modificación</th>

                      {/* ACCIONES */}
                      <th className="px-4 py-3 w-[12%] text-center">
                        Acciones
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {/* LOADING */}
                    {loading ? (
                      <tr>
                        <td
                          colSpan={8}
                          className="text-center py-8 text-slate-400"
                        >
                          Cargando inventario de postes...
                        </td>
                      </tr>
                    ) : postesPaginados.length === 0 ? (
                      /* SIN RESULTADOS */
                      <tr>
                        <td
                          colSpan={8}
                          className="text-center py-8 text-slate-400"
                        >
                          No se encontraron postes con los criterios de
                          búsqueda.
                        </td>
                      </tr>
                    ) : (
                      /* DATOS */
                      postesPaginados.map((item: any) => (
                        <tr
                          key={item._id}
                          className={`transition-colors ${
                            seleccionados.has(item._id)
                              ? "bg-rose-50/60"
                              : "hover:bg-rose-50/20"
                          }`}
                        >
                          <td className="px-4 py-3">
                            <input
                              type="checkbox"
                              checked={seleccionados.has(item._id)}
                              onChange={() => alternarSeleccion(item._id)}
                              className="w-4 h-4 accent-[#C2005A] cursor-pointer"
                            />
                          </td>
                          {/* =========================
                                NUMERO SERIE
                            ========================= */}
                          <td className="px-4 py-3 overflow-hidden">
                            <div
                              className="font-bold text-[#C2005A] truncate max-w-full"
                              title={item.num_serie}
                            >
                              {item.num_serie}
                            </div>
                          </td>

                          {/* =========================
                                DIRECCION / GPS
                            ========================= */}
                          <td className="px-4 py-3 overflow-hidden">
                            {/* DIRECCION */}
                            <div
                              className="font-semibold text-slate-700 truncate max-w-full overflow-hidden"
                              title={item.direccion || "N/A"}
                            >
                              {item.direccion || "N/A"}
                            </div>

                            {/* GPS */}
                            <div
                              className="text-[10px] text-slate-400 truncate max-w-full overflow-hidden"
                              title={item.ubicacion || "N/A"}
                            >
                              {item.ubicacion || "N/A"}
                            </div>
                          </td>

                          {/* =========================
                                REGION / MUNICIPIO
                            ========================= */}
                          <td className="px-4 py-3 overflow-hidden">
                            <div
                              className="font-semibold text-slate-700 truncate max-w-full overflow-hidden"
                              title={item.region || "N/A"}
                            >
                              {item.region || "N/A"}
                            </div>

                            <div
                              className="text-[10px] text-slate-500 truncate max-w-full overflow-hidden"
                              title={item.muni || item.municipio || "N/A"}
                            >
                              {item.muni || item.municipio || "N/A"}
                            </div>
                          </td>

                          {/* =========================
                                ADQUISICION
                            ========================= */}
                          <td className="px-4 py-3 overflow-hidden">
                            <span
                              className="inline-block max-w-full px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium text-[11px] truncate align-middle"
                              title={item.adquisicion || "N/A"}
                            >
                              {item.adquisicion || "N/A"}
                            </span>
                          </td>

                          {/* =========================
                                AÑO
                            ========================= */}
                          <td className="px-4 py-3 overflow-hidden whitespace-nowrap font-semibold text-slate-600">
                            {item.anio_adquisicion || "N/A"}
                          </td>

                          {/* =========================
                                ÚLTIMA MODIFICACIÓN
                            ========================= */}
                          <td className="px-4 py-3 overflow-hidden whitespace-nowrap text-[11px] text-slate-600">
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


                          {/* =========================
                                ACCIONES
                            ========================= */}
                          <td className="px-4 py-3 overflow-hidden">
                            <div className="flex items-center justify-center gap-1">
                              {/* BARCODE */}
                              <button
                                onClick={() => {
                                  setSelectedPoste(item);

                                  setIsBarcodeOpen(true);
                                }}
                                className="p-1.5 hover:bg-rose-50 text-[#C2005A] rounded-lg transition-colors cursor-pointer"
                                title="Código de barras"
                              >
                                <Barcode className="w-4 h-4" />
                              </button>

                              {/* EDITAR */}
                              <button
                                onClick={() => {
                                  setSelectedPoste(item);

                                  setIsEditOpen(true);
                                }}
                                className="p-1.5 hover:bg-rose-50 text-[#C2005A] rounded-lg transition-colors cursor-pointer"
                                title="Editar"
                              >
                                <Edit className="w-4 h-4" />
                              </button>

                              {/* ELIMINAR */}
                              <button
                                onClick={() => {
                                  setSelectedPoste(item);

                                  setIsDeleteOpen(true);
                                }}
                                className="p-1.5 hover:bg-red-50 text-red-500 rounded-lg transition-colors cursor-pointer"
                                title="Eliminar"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* =================================================
                  PAGINACION
              ================================================= */}

              {!loading && postesFiltrados.length > 0 && (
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
                        postesFiltrados.length,
                      )}
                    </span>{" "}
                    de{" "}
                    <span className="font-semibold">
                      {postesFiltrados.length}
                    </span>{" "}
                    resultados
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() =>
                        setCurrentPage((prev) => Math.max(prev - 1, 1))
                      }
                      disabled={currentPage === 1}
                      className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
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
                      className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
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

      {/* =====================================================
          MODAL CÓDIGO DE BARRAS
      ===================================================== */}

      {isBarcodeOpen && selectedPoste && (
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
                S/N:{" "}
                <span className="font-bold text-[#C2005A]">
                  {selectedPoste.num_serie}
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
                    ventanaImpresion.document.write(
                      `
                        <html>
                          <head>
                            <title>
                              Imprimir Código - ${selectedPoste.num_serie}
                            </title>
                          </head>

                          <body
                            style="
                              text-align:center;
                              font-family:sans-serif;
                              padding-top:30px;
                            "
                          >
                            <div
                              style="
                                display:inline-block;
                                border:1px dashed #bbb;
                                padding:8px 12px;
                                border-radius:6px;
                              "
                            >
                              <img
                                src="${dataUrl}"
                                style="max-height:55px;"
                              />
                            </div>

                            <script>
                              window.onload = function() {
                                window.print();
                                window.close();
                              }
                            </script>
                          </body>
                        </html>
                        `,
                    );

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

      {/* =====================================================
          MODAL EDITAR
      ===================================================== */}

      {isEliminarSeleccionOpen && (
        <EliminarSeleccionModal
          items={itemsSeleccionados}
          token={token}
          urlEliminar={(item) => `${API_URL}/poste/${item._id}`}
          onClose={() => setIsEliminarSeleccionOpen(false)}
          onTerminado={({ mensaje, conErrores }) => {
            setCurrentPage(1);
            // Primero recargar: la recarga limpia los mensajes anteriores
            cargarPostes();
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

      {isEditOpen && selectedPoste && (
        <EditPosteModal
          poste={selectedPoste}
          token={token}
          onClose={() => setIsEditOpen(false)}
          onSuccess={() => {
            setSuccess("Poste actualizado correctamente");

            cargarPostes();
          }}
          onError={(msg) => setError(msg)}
        />
      )}

      {/* =====================================================
          MODAL ELIMINAR
      ===================================================== */}

      {isDeleteOpen && selectedPoste && (
        <DeletePosteModal
          poste={selectedPoste}
          token={token}
          onClose={() => setIsDeleteOpen(false)}
          onSuccess={() => {
            setSuccess("Poste eliminado correctamente");

            cargarPostes();
          }}
          onError={(msg) => setError(msg)}
        />
      )}
    </div>
  );
};
