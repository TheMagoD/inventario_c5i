import React, { useState, useEffect, useMemo, useRef } from "react";
import { BarraSeleccion } from "../components/common/BarraSeleccion";
import { EliminarSeleccionModal } from "../components/common/EliminarSeleccionModal";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  ArrowLeft,
  Key,
  Plus,
  Search,
  Trash2,
  Edit,
  AlertCircle,
  CheckCircle,
  RefreshCw,
  Filter,
  Barcode,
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

import {
  ESTADO_OPCIONES,
  type LicenciaItem,
} from "../types/inventario";

import { EditLicenciaModal } from "../components/inventory/EditLicenciaModal";
import { DeleteLicenciaModal } from "../components/inventory/DeleteLicenciaModal";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export const LicenciasPage: React.FC = () => {
  const navigate = useNavigate();
  const { token } = useAuth();

  const [licencias, setLicencias] = useState<LicenciaItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [success, setSuccess] = useState<string>("");

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedEstadoFilter, setSelectedEstadoFilter] = useState("TODOS");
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
  const [selectedLicencia, setSelectedLicencia] = useState<LicenciaItem | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Campos strictly Mongoose Schema (Sin estado en interfaz)
  const [numSerie, setNumSerie] = useState("");
  const [nombre, setNombre] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [cantidad, setCantidad] = useState<number | "">(1);

  const resetForm = () => {
    setNumSerie("");
    setNombre("");
    setDescripcion("");
    setCantidad(1);
  };

  const cargarLicencias = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE_URL}/licencia`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.mensaje || "Error al obtener licencias");
      setLicencias(data);
    } catch (err: unknown) {
      if (err instanceof Error) setError(err.message);
      else setError("Error de conexión con el servidor");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarLicencias();
  }, [token]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedEstadoFilter]);

  useEffect(() => {
    if (isBarcodeOpen && selectedLicencia && canvasRef.current) {
      try {
        const textLength = selectedLicencia.num_serie.length;
        let dynamicWidth = 1.2;
        let fontSize = 10;

        if (textLength > 16) {
          dynamicWidth = 0.8;
          fontSize = 8;
        } else if (textLength > 11) {
          dynamicWidth = 1.0;
          fontSize = 9;
        }

        JsBarcode(canvasRef.current, selectedLicencia.num_serie, {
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
  }, [isBarcodeOpen, selectedLicencia]);

  // Formulario manual
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!numSerie.trim()) {
      setError("El número de serie es requerido.");
      return;
    }

    setSubmitting(true);
    setError("");
    setSuccess("");

    // Payload asignando 'operativa' por defecto sin pedirlo en UI
    const payload = {
      num_serie: numSerie.trim(),
      nombre: nombre.trim() || undefined,
      descripcion: descripcion.trim() || undefined,
      cantidad: cantidad !== "" ? Number(cantidad) : undefined,
      estado: "operativa", // 'operativa' obligatoria por defecto
    };

    try {
      const res = await fetch(`${API_BASE_URL}/licencia`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.mensaje || "Error al registrar licencia");

      setSuccess("Licencia registrada correctamente");
      resetForm();
      cargarLicencias();
    } catch (err: unknown) {
      if (err instanceof Error) setError(err.message);
      else setError("Error al guardar la licencia");
    } finally {
      setSubmitting(false);
    }
  };

  // Carga Masiva desde Excel siguiendo strictly el Mongoose Model
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const bstr = evt.target?.result;
        const workbook = XLSX.read(bstr, { type: "binary" });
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
          const num_serie_raw =
            row["Nº Serie"] || row["num_serie"] || row["Num Serie"] || row["N° Serie"] || row["Serie"];
          
          if (!num_serie_raw) {
            countFallidos++;
            continue;
          }

          const nombreVal = row["Nombre"] || row["nombre"] || row["Licencia"] || row["licencia"];
          const descVal = row["Descripción"] || row["descripcion"] || row["Descripcion"] || row["Detalles"];
          const cantidadVal = row["Cantidad"] || row["cantidad"] || row["Cant"];
          const estadoVal = row["Estado"] || row["estado"];

          let estadoFinal: "operativa" | "falla" | "extraviada" = "operativa";
          if (estadoVal) {
            const estNormalizado = String(estadoVal).trim().toLowerCase();
            if (estNormalizado === "falla" || estNormalizado === "extraviada") {
              estadoFinal = estNormalizado;
            }
          }

          const payload = {
            num_serie: String(num_serie_raw).trim(),
            nombre: nombreVal ? String(nombreVal).trim() : undefined,
            descripcion: descVal ? String(descVal).trim() : undefined,
            cantidad: !isNaN(Number(cantidadVal)) ? Number(cantidadVal) : undefined,
            estado: estadoFinal, // Operativa por defecto
          };

          try {
            const res = await fetch(`${API_BASE_URL}/licencia`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify(payload),
            });
            if (res.ok) countExitosos++;
            else countFallidos++;
          } catch (err) {
            countFallidos++;
          }
        }

        setSuccess(`Proceso de importación finalizado. Exitosos: ${countExitosos}, Errores/Omitidos: ${countFallidos}`);
        cargarLicencias();
      } catch (err) {
        setError("Error al procesar el archivo Excel. Revisa el formato de tus columnas.");
      } finally {
        setSubmitting(false);
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    };
    reader.readAsBinaryString(file);
  };

  const licenciasFiltradas = useMemo(() => {
    return licencias.filter((item) => {
      const itemEstado = item.estado || "operativa";
      const matchSearch =
        item.num_serie.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.nombre && item.nombre.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (item.descripcion && item.descripcion.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (item.cantidad && String(item.cantidad).includes(searchTerm));

      const matchEstado =
        selectedEstadoFilter === "TODOS" ||
        itemEstado.toLowerCase() === selectedEstadoFilter.toLowerCase();

      return matchSearch && matchEstado;
    });
  }, [licencias, searchTerm, selectedEstadoFilter]);

  const totalPages = Math.ceil(licenciasFiltradas.length / ITEMS_PER_PAGE) || 1;

  // Se acomodan por la fecha elegida: lo más reciente primero.
  // Sin fecha elegida se respeta el orden original.
  const licenciasOrdenadas = useMemo(() => {
    if (campoFecha === "ninguno") return licenciasFiltradas;
    return [...licenciasFiltradas].sort(
      (a, b) =>
        new Date(fechaDelItem(b) || 0).getTime() -
        new Date(fechaDelItem(a) || 0).getTime(),
    );
  }, [licenciasFiltradas, campoFecha]);

  const licenciasPaginadas = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return licenciasOrdenadas.slice(start, start + ITEMS_PER_PAGE);
  }, [licenciasOrdenadas, currentPage]);

  // La selección se busca sobre la lista completa, no solo la página visible
  const itemsSeleccionados = useMemo(
    () => licencias.filter((item) => seleccionados.has(item._id)),
    [licencias, seleccionados],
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
    licenciasPaginadas.length > 0 &&
    licenciasPaginadas.every((item) => seleccionados.has(item._id));

  const alternarPaginaCompleta = () => {
    setSeleccionados((prev) => {
      const copia = new Set(prev);
      if (paginaCompletaSeleccionada) {
        licenciasPaginadas.forEach((item) => copia.delete(item._id));
      } else {
        licenciasPaginadas.forEach((item) => copia.add(item._id));
      }
      return copia;
    });
  };

  const handleOpenEdit = (item: LicenciaItem) => {
    setSelectedLicencia(item);
    setIsEditOpen(true);
  };

  const handleOpenDelete = (item: LicenciaItem) => {
    setSelectedLicencia(item);
    setIsDeleteOpen(true);
  };

  const handleOpenBarcode = (item: LicenciaItem) => {
    setSelectedLicencia(item);
    setIsBarcodeOpen(true);
  };

  const downloadBarcode = () => {
    if (!canvasRef.current || !selectedLicencia) return;
    const canvas = canvasRef.current;
    const imageURL = canvas.toDataURL("image/png");
    const downloadLink = document.createElement("a");
    downloadLink.href = imageURL;
    downloadLink.download = `${selectedLicencia.num_serie}.png`;
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
  };

  const descargarExcel = (lista: LicenciaItem[] = licenciasOrdenadas) => {
    if (lista.length === 0) {
      setError("No hay registros para exportar.");
      return;
    }

    const dataFormatted = lista.map((item) => ({
      "Nº Serie": item.num_serie,
      Nombre: item.nombre || "",
      Descripción: item.descripcion || "",
      Cantidad: item.cantidad ?? 1,
      Estado: item.estado || "operativa",
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataFormatted);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Licencias");

    XLSX.writeFile(
      workbook,
      `inventario-licencias-${new Date().toISOString().slice(0, 10)}.xlsx`
    );
  };

  const descargarPDF = (lista: LicenciaItem[] = licenciasOrdenadas) => {
    if (lista.length === 0) {
      setError("No hay licencias para exportar.");
      return;
    }

    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.setTextColor(194, 0, 90);
    doc.text("Reporte de Inventario de Licencias", 14, 20);

    const tableColumn = ["Núm. Serie", "Nombre", "Descripción", "Cantidad", "Estado"];
    const tableRows = lista.map((item) => [
      item.num_serie,
      item.nombre || "N/A",
      item.descripcion || "N/A",
      item.cantidad ?? 1,
      item.estado || "operativa",
    ]);

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 30,
      theme: "grid",
      headStyles: { fillColor: [194, 0, 90] },
      styles: { fontSize: 8, cellPadding: 3 },
    });

    doc.save(`reporte-licencias-${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  const renderEstadoBadge = (estado?: string) => {
    const est = estado?.toLowerCase() || "operativa";
    switch (est) {
      case "falla":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800 border border-amber-200">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
            Falla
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

  return (
    <div className="min-h-screen bg-rose-50/60 text-slate-800 p-3 sm:p-4 md:p-6">
      <div className="max-w-[98%] xl:max-w-[1800px] mx-auto space-y-5">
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
                <Key className="w-5 h-5 text-[#C2005A]" />
                Gestión de Licencias
              </h1>
              <p className="text-xs text-slate-500">
                Registro e inventario general de licencias de software y accesos
              </p>
            </div>
          </div>
          <button
            onClick={cargarLicencias}
            className="p-2 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl transition-colors cursor-pointer"
            title="Recargar"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </header>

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
          <div className="lg:col-span-1 space-y-4">
            <div className="bg-white p-5 rounded-2xl border border-rose-100 shadow-sm h-fit">
              <h2 className="text-base font-bold text-slate-800 mb-4 flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#C2005A]" />
                Registrar Licencia
              </h2>

              <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    Número de Serie *
                  </label>
                  <input
                    type="text"
                    value={numSerie}
                    onChange={(e) => setNumSerie(e.target.value)}
                    placeholder="Ej. LIC-2024-001"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A]"
                    required
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    Nombre
                  </label>
                  <input
                    type="text"
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    placeholder="Ej. Office 365 / Antivirus"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    Descripción
                  </label>
                  <textarea
                    value={descripcion}
                    onChange={(e) => setDescripcion(e.target.value)}
                    placeholder="Detalles adicionales..."
                    rows={2}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A] resize-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    Cantidad
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={cantidad}
                    onChange={(e) => setCantidad(e.target.value === "" ? "" : Number(e.target.value))}
                    placeholder="1"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-[#C2005A] hover:bg-[#A0004A] text-white font-bold py-2.5 rounded-xl transition-colors text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-2"
                >
                  {submitting ? "Guardando..." : "Guardar Licencia"}
                </button>
              </form>
            </div>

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
                Descargar PDF ({licenciasFiltradas.length})
              </button>
            </div>
          </div>

          <div className="lg:col-span-3 space-y-4">
            <div className="bg-white p-4 rounded-2xl border border-rose-100 shadow-sm space-y-3">
              <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
                <div className="relative w-full md:w-96">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Buscar por S/N, Nombre, Descripción..."
                    className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#C2005A]"
                  />
                </div>

                <div className="flex items-center gap-2 text-xs w-full md:w-auto justify-end">
                  <Filter className="w-3.5 h-3.5 text-slate-500" />
                  <span className="text-slate-500 font-semibold">Estado:</span>
                  <select
                    value={selectedEstadoFilter}
                    onChange={(e) => setSelectedEstadoFilter(e.target.value)}
                    className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-medium focus:outline-none cursor-pointer capitalize"
                  >
                    <option value="TODOS">Todos</option>
                    {ESTADO_OPCIONES.map((est) => (
                      <option key={est} value={est}>
                        {est.charAt(0).toUpperCase() + est.slice(1)}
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
            </div>

            {/* Acciones sobre las filas marcadas con las casillas */}
            <BarraSeleccion
              total={itemsSeleccionados.length}
              onExportarExcel={() => descargarExcel(itemsSeleccionados)}
              onExportarPDF={() => descargarPDF(itemsSeleccionados)}
              onEliminar={() => setIsEliminarSeleccionOpen(true)}
              onLimpiar={() => setSeleccionados(new Set())}
            />

            <div className="bg-white rounded-2xl border border-rose-100 shadow-sm overflow-hidden flex flex-col justify-between">
              <div className="w-full overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[600px]">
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
                      <th className="px-3 py-3 whitespace-nowrap">Nº Serie</th>
                      <th className="px-3 py-3 whitespace-nowrap">Nombre</th>
                      <th className="px-3 py-3 whitespace-nowrap">Descripción</th>
                      <th className="px-3 py-3 whitespace-nowrap text-center">Cantidad</th>
                      <th className="px-3 py-3 text-center whitespace-nowrap">Estado</th>
                      <th className="px-3 py-3 whitespace-nowrap">Última modificación</th>
                      <th className="px-3 py-3 text-center whitespace-nowrap">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {loading ? (
                      <tr>
                        <td colSpan={8} className="text-center py-8 text-slate-400">
                          Cargando inventario de licencias...
                        </td>
                      </tr>
                    ) : licenciasPaginadas.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="text-center py-8 text-slate-400">
                          No se encontraron licencias.
                        </td>
                      </tr>
                    ) : (
                      licenciasPaginadas.map((item) => (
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
                            {item.num_serie}
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap font-semibold text-slate-800">
                            {item.nombre || "N/A"}
                          </td>
                          <td className="px-3 py-3 text-slate-600 max-w-[200px] truncate" title={item.descripcion}>
                            {item.descripcion || "N/A"}
                          </td>
                          <td className="px-3 py-3 text-slate-700 font-bold text-center whitespace-nowrap">
                            {item.cantidad ?? 1}
                          </td>
                          <td className="px-3 py-3 text-center whitespace-nowrap">
                            {renderEstadoBadge(item.estado)}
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
                              onClick={() => handleOpenBarcode(item)}
                              className="p-1.5 hover:bg-rose-50 text-[#C2005A] rounded-lg transition-colors cursor-pointer inline-block"
                              title="Generar código de barras"
                            >
                              <Barcode className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleOpenEdit(item)}
                              className="p-1.5 hover:bg-rose-50 text-[#C2005A] rounded-lg transition-colors cursor-pointer inline-block"
                              title="Editar licencia"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleOpenDelete(item)}
                              className="p-1.5 hover:bg-red-50 text-red-500 rounded-lg transition-colors cursor-pointer inline-block"
                              title="Eliminar licencia"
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

              {!loading && licenciasFiltradas.length > 0 && (
                <div className="px-4 py-3 border-t border-rose-100 bg-rose-50/20 flex items-center justify-between text-xs text-slate-600">
                  <div>
                    Mostrando{" "}
                    <span className="font-semibold">
                      {(currentPage - 1) * ITEMS_PER_PAGE + 1}
                    </span>{" "}
                    a{" "}
                    <span className="font-semibold">
                      {Math.min(currentPage * ITEMS_PER_PAGE, licenciasFiltradas.length)}
                    </span>{" "}
                    de <span className="font-semibold">{licenciasFiltradas.length}</span> resultados
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
                      disabled={currentPage === 1}
                      className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="px-3 font-medium text-slate-700">
                      Página {currentPage} de {totalPages}
                    </span>
                    <button
                      onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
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

      {isBarcodeOpen && selectedLicencia && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-xs w-full shadow-2xl border border-rose-100 space-y-4 text-center relative">
            <button
              onClick={() => setIsBarcodeOpen(false)}
              className="absolute top-4 right-4 p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-full cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div>
              <h3 className="text-sm font-bold text-slate-800 flex items-center justify-center gap-2">
                <Barcode className="w-4 h-4 text-[#C2005A]" />
                Código de Barras
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Serie: <span className="font-bold text-[#C2005A]">{selectedLicencia.num_serie}</span>
              </p>
            </div>

            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 flex justify-center items-center">
              <canvas ref={canvasRef} className="bg-white p-2 rounded-lg shadow-sm" />
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsBarcodeOpen(false)}
                className="w-1/2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold py-2 rounded-xl cursor-pointer"
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={downloadBarcode}
                className="w-1/2 bg-[#C2005A] hover:bg-[#A0004A] text-white text-[11px] font-bold py-2 rounded-xl shadow-md cursor-pointer"
              >
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}

      {isEliminarSeleccionOpen && (
        <EliminarSeleccionModal
          items={itemsSeleccionados}
          token={token}
          urlEliminar={(item) => `${API_BASE_URL}/licencia/${item._id}`}
          onClose={() => setIsEliminarSeleccionOpen(false)}
          onTerminado={({ mensaje, conErrores }) => {
            setCurrentPage(1);
            // Primero recargar: la recarga limpia los mensajes anteriores
            cargarLicencias();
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

      {isEditOpen && selectedLicencia && (
        <EditLicenciaModal
          licencia={selectedLicencia}
          token={token}
          onClose={() => setIsEditOpen(false)}
          onSuccess={(msg) => {
            setSuccess(msg || "Licencia actualizada correctamente");
            cargarLicencias();
          }}
        />
      )}

      {isDeleteOpen && selectedLicencia && (
        <DeleteLicenciaModal
          licencia={selectedLicencia}
          token={token}
          onClose={() => setIsDeleteOpen(false)}
          onSuccess={(msg) => {
            setSuccess(msg || "Licencia eliminada correctamente");
            cargarLicencias();
          }}
          onError={(msg) => setError(msg)}
        />
      )}
    </div>
  );
};