import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Camera,
  Barcode,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  X,
  Tags,
  Layers,
  Pencil,
} from "lucide-react";
import { BrowserMultiFormatReader } from "@zxing/browser";
import { useAuth } from "../context/AuthContext";
import type {
  DispositivoData,
  EnlaceItem,
  CamaraItem,
  ComponentePcItem,
  CpuItem,
  LicenciaItem,
  SwitchItem,
  PosteItem,
} from "../types/inventario";
import type { DispositivoItem } from "./CategoriaDinamicaPage";

import { EditEnlaceModal } from "../components/inventory/EditEnlaceModal";
import { EditCamaraModal } from "../components/inventory/EditCamaraModal";
import { EditComponentePcModal } from "../components/inventory/EditComponentePcModal";
import { EditLicenciaModal } from "../components/inventory/EditLicenciaModal";
import { EditCpuModal } from "../components/inventory/EditCpuModal";
import { EditSwitchModal } from "../components/inventory/EditSwitchModal";
import { EditPosteModal } from "../components/inventory/EditPosteModal";
import { EditDispositivoCategoria } from "../components/inventory/EditDispositivoCategoria";

// Tipos de dispositivo soportados por el escáner global.
// "categorias" son resultados que vienen de dentro de una categoría
// personalizada; se editan con EditDispositivoCategoria (requiere categoriaId).
type TipoDispositivo =
  | "camaras"
  | "componentes"
  | "enlaces"
  | "licencias"
  | "cpu"
  | "switches"
  | "poste"
  | "categorias";

// Mapea cada tipo interno (usado para mostrar "Origen: ..." en la UI) al
// segmento real de la ruta del backend. Casi siempre son iguales; "licencias"
// es la excepción porque server.ts monta esa ruta en singular ("/api/licencia").
interface ColeccionConfig {
  tipo: TipoDispositivo;
  apiPath: string;
}

const COLECCIONES_CONFIG: ColeccionConfig[] = [
  { tipo: "camaras", apiPath: "camaras" },
  { tipo: "componentes", apiPath: "componentes" },
  { tipo: "enlaces", apiPath: "enlaces" },
  { tipo: "licencias", apiPath: "licencia" }, // ver nota arriba
  { tipo: "cpu", apiPath: "cpu" },
  { tipo: "switches", apiPath: "switches" },
  { tipo: "poste", apiPath: "poste" },
];

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

// ----------------------------------------------------------------------------
// Router de modales: decide qué modal de edición abrir según el tipo de
// dispositivo. Uso `any` en la prop de cada modal para no asumir nombres de
// tipos (EnlaceItem, CamaraItem, etc.) que no he visto en tu frontend.
// ----------------------------------------------------------------------------
interface EditDispositivoRouterProps {
  dispositivo: DispositivoData;
  token: string | null;
  onClose: () => void;
  onSuccess: (msg?: string) => void;
  onError: (msg: string) => void;
}

const EditDispositivoRouter: React.FC<EditDispositivoRouterProps> = ({
  dispositivo,
  token,
  onClose,
  onSuccess,
  onError,
}) => {
  switch (dispositivo._coleccion_origen as TipoDispositivo) {
    case "enlaces":
      return (
        <EditEnlaceModal
          enlace={dispositivo as unknown as EnlaceItem}
          token={token}
          onClose={onClose}
          onSuccess={onSuccess}
          onError={onError}
        />
      );
    case "camaras":
      return (
        <EditCamaraModal
          camara={dispositivo as unknown as CamaraItem}
          token={token}
          onClose={onClose}
          onSuccess={onSuccess}
          onError={onError}
        />
      );
    case "componentes":
      return (
        <EditComponentePcModal
          componente={dispositivo as unknown as ComponentePcItem}
          token={token}
          onClose={onClose}
          onSuccess={onSuccess}
          onError={onError}
        />
      );
    case "licencias":
      return (
        <EditLicenciaModal
          licencia={dispositivo as unknown as LicenciaItem}
          token={token}
          onClose={onClose}
          onSuccess={onSuccess}
          onError={onError}
        />
      );
    case "cpu":
      return (
        <EditCpuModal
          cpu={dispositivo as unknown as CpuItem}
          token={token}
          onClose={onClose}
          onSuccess={onSuccess}
          onError={onError}
        />
      );
    case "switches":
      return (
        <EditSwitchModal
          switc={dispositivo as unknown as SwitchItem}
          token={token}
          onClose={onClose}
          onSuccess={onSuccess}
          onError={onError}
        />
      );
    case "poste":
      return (
        <EditPosteModal
          poste={dispositivo as unknown as PosteItem}
          token={token}
          onClose={onClose}
          onSuccess={onSuccess}
          onError={onError}
        />
      );
    case "categorias":
      // Caso especial: el dispositivo vive embebido dentro de una Categoria,
      // así que además del dispositivo necesitamos el id de su categoría padre
      // (guardado como categoria_id al construir "encontrados" en la búsqueda).
      return (
        <EditDispositivoCategoria
          categoriaId={dispositivo.categoria_id ?? ""}
          dispositivo={dispositivo as unknown as DispositivoItem}
          token={token}
          onClose={onClose}
          onSuccess={onSuccess}
          onError={onError}
        />
      );
    default:
      return null;
  }
};

export const ScanPage: React.FC = () => {
  const navigate = useNavigate();
  const { token } = useAuth();
  // Estados para control de dispositivos y cámara
  const [hasCameraPermission, setHasCameraPermission] = useState<
    boolean | null
  >(null);
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("");
  const [scanning, setScanning] = useState<boolean>(false);

  // Estados para la búsqueda y resultados (Modal / Lista múltiple)
  const [barcodeInput, setBarcodeInput] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);

  // Almacena múltiples resultados si existen duplicados globales
  const [resultadosMultiples, setResultadosMultiples] = useState<
    DispositivoData[]
  >([]);
  // Almacena el dispositivo individual seleccionado
  const [dispositivoData, setDispositivoData] =
    useState<DispositivoData | null>(null);

  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [isSelectorModalOpen, setIsSelectorModalOpen] =
    useState<boolean>(false);

  // Dispositivo que se está editando actualmente (null = modal de edición cerrado)
  const [dispositivoEditando, setDispositivoEditando] =
    useState<DispositivoData | null>(null);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Oculta el mensaje de éxito automáticamente después de unos segundos
  useEffect(() => {
    if (!successMsg) return;
    const timer = setTimeout(() => setSuccessMsg(null), 4000);
    return () => clearTimeout(timer);
  }, [successMsg]);

  // Referencias para video, ZXing y auto-focus del Input
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const codeReaderRef = useRef<BrowserMultiFormatReader | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const barcodeBufferRef = useRef<string>("");

  // Auto-enfocar el input al montar el componente
  useEffect(() => {
    if (searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, []);

  // Volver a enfocar el input cuando se cierren los modales
  useEffect(() => {
    if (
      !isModalOpen &&
      !isSelectorModalOpen &&
      !dispositivoEditando &&
      searchInputRef.current
    ) {
      searchInputRef.current.focus();
    }
  }, [isModalOpen, isSelectorModalOpen, dispositivoEditando]);

  // Capturador Global de Teclado para Lectores USB sin necesidad de hacer clic en el input
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (isModalOpen || isSelectorModalOpen || dispositivoEditando) return;

      const activeElement = document.activeElement;
      const isInputFocused = activeElement === searchInputRef.current;

      if (!isInputFocused) {
        if (e.key === "Enter") {
          if (barcodeBufferRef.current.trim() !== "") {
            const codigoLeido = barcodeBufferRef.current.trim();
            setBarcodeInput(codigoLeido);
            barcodeBufferRef.current = "";
            buscarDispositivoGlobal(codigoLeido);
          }
        } else if (e.key.length === 1) {
          barcodeBufferRef.current += e.key;
        }
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => {
      window.removeEventListener("keydown", handleGlobalKeyDown);
    };
  }, [isModalOpen, isSelectorModalOpen, dispositivoEditando]);

  // Inicializar la instancia de ZXing y comprobar cámaras
  useEffect(() => {
    codeReaderRef.current = new BrowserMultiFormatReader();
    checkDevices();

    return () => {
      stopCameraStream();
    };
  }, []);

  useEffect(() => {
    let controls: any = null;

    const initScanner = async () => {
      if (
        scanning &&
        videoRef.current &&
        selectedDeviceId &&
        codeReaderRef.current
      ) {
        try {
          controls = await codeReaderRef.current.decodeFromVideoDevice(
            selectedDeviceId,
            videoRef.current,
            (result) => {
              if (result) {
                const codigoLeido = result.getText();
                setBarcodeInput(codigoLeido);
                stopCameraStream();
                buscarDispositivoGlobal(codigoLeido);
              }
            },
          );
        } catch (err) {
          console.error("Error iniciando el escáner de cámara:", err);
          setErrorMsg(
            "No se pudo iniciar el escáner con la cámara seleccionada.",
          );
          setScanning(false);
        }
      }
    };

    initScanner();

    return () => {
      if (controls && typeof controls.stop === "function") {
        controls.stop();
      }
    };
  }, [scanning, selectedDeviceId]);

  // --- COMPROBACIÓN Y FILTRADO EXCLUSIVO PARA CÁMARA TRASERA EN MÓVILES ---
  const checkDevices = async () => {
    try {
      // Intentar pedir permiso forzando preferiblemente la cámara trasera ('environment')
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
      });
      stream.getTracks().forEach((track) => track.stop());
      setHasCameraPermission(true);

      const devices = await navigator.mediaDevices.enumerateDevices();
      const cameras = devices.filter((device) => device.kind === "videoinput");

      // Buscar cámaras traseras por etiqueta
      const backCameras = cameras.filter((cam) => {
        const label = cam.label.toLowerCase();
        return (
          label.includes("back") ||
          label.includes("rear") ||
          label.includes("trasera") ||
          label.includes("posterior") ||
          label.includes("environment") ||
          label.includes("0") // En varios Android la trasera principal es 'camera2 0'
        );
      });

      // Si encuentra cámaras traseras identificadas, usa solo esas; de lo contrario, deja las detectadas
      const targetCameras = backCameras.length > 0 ? backCameras : cameras;

      setVideoDevices(targetCameras);

      if (targetCameras.length > 0) {
        // Seleccionar por defecto la primera cámara trasera encontrada
        setSelectedDeviceId(targetCameras[0].deviceId);
      }
    } catch (error) {
      console.error("Error al acceder a la cámara:", error);
      setHasCameraPermission(false);
      setErrorMsg(
        "No se detectó una cámara o se denegaron los permisos de video.",
      );
    }
  };

  const stopCameraStream = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
    }
    BrowserMultiFormatReader.releaseAllStreams();
    setScanning(false);
  };

  const startCameraStream = () => {
    if (!selectedDeviceId) return;
    setErrorMsg(null);
    setScanning(true);
  };

  // Función de búsqueda múltiple global
  const buscarDispositivoGlobal = async (codigoSerie: string) => {
    const serieLimpia = codigoSerie.trim();
    if (!serieLimpia) return;

    setLoading(true);
    setErrorMsg(null);
    setDispositivoData(null);
    setResultadosMultiples([]);

    const encontrados: DispositivoData[] = [];

    try {
      // 1. Recorrer colecciones independientes buscando coincidencias múltiples
      for (const { tipo, apiPath } of COLECCIONES_CONFIG) {
        try {
          const response = await fetch(
            `${API_URL}/${apiPath}/buscar/${serieLimpia}`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            },
          );

          if (response.ok) {
            const data = await response.json();
            encontrados.push({
              ...data,
              categoria: tipo,
              _coleccion_origen: tipo,
            });
          }
        } catch (err) {
          continue;
        }
      }

      // 2. Buscar también dentro de la colección general de categorías
      try {
        const resTodasCats = await fetch(`${API_URL}/categorias`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (resTodasCats.ok) {
          const listaCategorias = await resTodasCats.json();

          // Recorrer cada categoría existente de forma independiente
          for (const cat of listaCategorias) {
            if (Array.isArray(cat.dispositivos)) {
              // Revisar cada dispositivo dentro de la categoría actual
              for (const disp of cat.dispositivos) {
                const numSerieDisp = disp?.num_serie
                  ? String(disp.num_serie).trim().toLowerCase()
                  : "";

                if (numSerieDisp === serieLimpia.toLowerCase()) {
                  const yaExiste = encontrados.some((d) => d._id === disp._id);

                  if (!yaExiste) {
                    encontrados.push({
                      ...disp,
                      categoria: cat.nombre || "Categoría",
                      categoria_id: cat._id,
                      _coleccion_origen: "categorias",
                    });
                  }
                }
              }
            }
          }
        }
      } catch (e) {
        console.error("Error al buscar en todas las categorías:", e);
      }

      if (encontrados.length > 0) {
        setResultadosMultiples(encontrados);
        setBarcodeInput("");

        if (encontrados.length === 1) {
          setDispositivoData(encontrados[0]);
          setIsModalOpen(true);
        } else {
          // Si hay varios repetidos, abrimos el modal selector de coincidencias
          setIsSelectorModalOpen(true);
        }
      } else {
        throw new Error(
          "No se encontró ningún registro con ese número de serie en ninguna colección ni categoría.",
        );
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Error al buscar el dispositivo.");
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      buscarDispositivoGlobal(barcodeInput);
    }
  };

  // Se ejecuta cuando el modal de edición guarda cambios correctamente:
  // muestra un mensaje de confirmación, cierra el modal de edición y vuelve
  // a buscar el mismo N/S para refrescar los datos mostrados con lo recién
  // guardado. La mayoría de los modales mandan su propio mensaje (ej. "CPU
  // S/N: 123 actualizado correctamente."); EditEnlaceModal y EditCamaraModal
  // llaman onSuccess() sin texto, así que ahí usamos uno genérico.
  const handleEditSuccess = (msg?: string) => {
    const serie = dispositivoEditando?.num_serie;
    setDispositivoEditando(null);
    setSuccessMsg(msg || "Dispositivo actualizado correctamente.");
    if (serie) {
      buscarDispositivoGlobal(serie);
    }
  };

  const handleEditError = (msg: string) => {
    setErrorMsg(msg);
  };

  const obtenerNombreCategoria = (categoria: any): string => {
    if (!categoria) return "Dispositivo";
    if (typeof categoria === "string") return categoria;
    if (typeof categoria === "object") {
      return (
        categoria.nombre || categoria.name || categoria.titulo || "Dispositivo"
      );
    }
    return String(categoria);
  };

  return (
    <div className="min-h-screen bg-rose-50/60 text-slate-800 p-4 sm:p-6 md:p-8">
      {/* Toast de éxito: z-[60] para quedar por encima de los modales (z-40/z-50),
          así se ve incluso si el modal de detalle se reabre al refrescar */}
      {successMsg && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center gap-2 bg-emerald-600 text-white text-sm font-semibold px-4 py-2.5 rounded-xl shadow-lg">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {successMsg}
          </div>
        </div>
      )}

      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header de Navegación */}
        <div className="flex items-center gap-4 bg-white p-4 sm:p-5 rounded-2xl border border-rose-100 shadow-md">
          <button
            onClick={() => {
              stopCameraStream();
              navigate("/dashboard");
            }}
            className="flex items-center gap-2 text-[#C2005A] font-semibold bg-rose-50 hover:bg-rose-100 px-4 py-2 rounded-xl text-sm transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <h1 className="text-base sm:text-lg font-black text-slate-800 flex items-center gap-2">
            <Barcode className="w-5 h-5 text-[#C2005A]" />
            Módulo de Escáner Global
          </h1>
        </div>

        {/* Paso 1: Verificación de Hardware */}
        <div className="bg-white p-6 rounded-2xl border border-rose-100 shadow-sm space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
            <Camera className="w-4 h-4 text-[#C2005A]" />
            1. Estado del Dispositivo Capturador
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
            <div>
              <p className="text-sm text-slate-600 mb-2">
                Estado de permisos de cámara web:{" "}
                <span
                  className={`font-bold ${hasCameraPermission ? "text-emerald-600" : "text-rose-600"
                    }`}
                >
                  {hasCameraPermission === null
                    ? "Verificando..."
                    : hasCameraPermission
                      ? "Concedido"
                      : "No disponible"}
                </span>
              </p>

              {hasCameraPermission && videoDevices.length > 0 && (
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-700 block">
                    Cámara detectada (Trasera):
                  </label>
                  <select
                    className="w-full text-xs bg-slate-50 border border-rose-200 rounded-xl p-2.5 text-slate-700 outline-none focus:border-[#C2005A]"
                    value={selectedDeviceId}
                    onChange={(e) => {
                      setSelectedDeviceId(e.target.value);
                      if (scanning) {
                        stopCameraStream();
                      }
                    }}
                  >
                    {videoDevices.map((device) => (
                      <option key={device.deviceId} value={device.deviceId}>
                        {device.label ||
                          `Cámara Trasera (${device.deviceId.slice(0, 5)}...)`}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <p className="text-xs text-slate-500">
                * Puedes usar la cámara trasera o un{" "}
                <strong>lector de código de barras USB/Bluetooth</strong>. Los
                códigos escaneados se procesarán automáticamente sin necesidad
                de seleccionar la casilla.
              </p>
              {hasCameraPermission && (
                <div className="flex gap-2 mt-2">
                  {!scanning ? (
                    <button
                      onClick={startCameraStream}
                      className="flex-1 bg-[#C2005A] hover:bg-[#A3004C] text-white font-semibold text-xs py-2.5 px-4 rounded-xl transition-all cursor-pointer shadow-sm"
                    >
                      Escanear con Cámara
                    </button>
                  ) : (
                    <button
                      onClick={stopCameraStream}
                      className="flex-1 bg-rose-100 text-[#C2005A] hover:bg-rose-200 font-semibold text-xs py-2.5 px-4 rounded-xl transition-all cursor-pointer"
                    >
                      Apagar Cámara
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {scanning && (
            <div className="relative w-full h-64 bg-black rounded-xl overflow-hidden flex items-center justify-center border border-rose-200">
              <video
                ref={videoRef}
                playsInline
                muted
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 border-2 border-dashed border-rose-400 m-6 pointer-events-none rounded-lg flex items-center justify-center">
                <span className="bg-black/70 text-white text-[10px] px-3 py-1 rounded-full uppercase tracking-widest">
                  Apunta el código de barras aquí
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Paso 2: Entrada del código de barras */}
        <div className="bg-white p-6 rounded-2xl border border-rose-100 shadow-sm space-y-6">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
            <Barcode className="w-4 h-4 text-[#C2005A]" />
            2. Ingresar o Escanear Número de Serie (Búsqueda Múltiple Global)
          </h2>

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Escanea el código de barras o escribe el número de serie y presiona Enter..."
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              onKeyDown={handleKeyDown}
              autoFocus
              className="flex-1 bg-slate-50 border border-rose-200 rounded-xl px-4 py-3 text-sm text-slate-800 outline-none focus:border-[#C2005A] transition-all"
            />
            <button
              onClick={() => buscarDispositivoGlobal(barcodeInput)}
              disabled={loading}
              className="bg-gradient-to-br from-[#C2005A] to-[#8A003E] text-white font-semibold px-6 py-3 rounded-xl text-sm shadow-md hover:opacity-95 transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Barcode className="w-4 h-4" />
              )}
              Consultar
            </button>
          </div>

          {errorMsg && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-3 text-rose-700 text-sm">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>
      </div>

      {/* MODAL SELECTOR: SE MUESTRA SI HAY MÚLTIPLES REGISTROS REPETIDOS */}
      {isSelectorModalOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-rose-100 shadow-xl max-w-lg w-full max-h-[80vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between px-6 py-4 border-b border-rose-100 bg-rose-50/40">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-[#C2005A]" />
                <h3 className="font-bold text-slate-800 text-base">
                  Se encontraron {resultadosMultiples.length} registros
                  repetidos
                </h3>
              </div>
              <button
                onClick={() => setIsSelectorModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-rose-100/50 transition-all cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-3">
              <p className="text-xs text-slate-500 mb-2">
                El número de serie ingresado coincide con múltiples dispositivos
                en diferentes áreas o colecciones. Selecciona uno para ver sus
                detalles
              </p>

              {resultadosMultiples.map((disp, index) => (
                <div
                  key={disp._id || index}
                  onClick={() => {
                    setDispositivoData(disp);
                    setIsSelectorModalOpen(false);
                    setIsModalOpen(true);
                  }}
                  className="p-4 bg-rose-50/40 hover:bg-rose-100/60 border border-rose-200 rounded-xl cursor-pointer transition-all flex items-center justify-between shadow-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#C2005A] uppercase bg-rose-100 px-2 py-0.5 rounded-md">
                        Origen: {disp._coleccion_origen}
                      </span>
                      <span className="text-xs font-semibold text-slate-700">
                        Categoría: {obtenerNombreCategoria(disp.categoria)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">
                      <strong className="text-slate-400">Modelo/Marca:</strong>{" "}
                      {disp.modelo || disp.marca || "No especificado"} |{" "}
                      <strong className="text-slate-400">Área:</strong>{" "}
                      {disp.area || "No asignada"}
                    </p>
                  </div>
                  <span className="text-xs font-bold text-[#C2005A] bg-white px-3 py-1.5 rounded-lg border border-rose-200 shadow-2xs">
                    Seleccionar &rarr;
                  </span>
                </div>
              ))}
            </div>

            <div className="px-6 py-4 border-t border-rose-100 bg-rose-50/40 flex justify-end">
              <button
                onClick={() => setIsSelectorModalOpen(false)}
                className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold px-4 py-2.5 rounded-xl text-xs transition-all cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE RESULTADOS DETALLADOS */}
      {isModalOpen && dispositivoData && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-rose-100 shadow-xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Header del Modal */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-rose-100 bg-rose-50/40">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <h3 className="font-bold text-slate-800 text-base">
                  Detalle del Dispositivo
                </h3>
              </div>
              <button
                onClick={() => {
                  setIsModalOpen(false);
                  if (resultadosMultiples.length > 1) {
                    setIsSelectorModalOpen(true);
                  }
                }}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-rose-100/50 transition-all cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Badge de Categoría */}
            <div className="px-6 pt-5 pb-2 bg-rose-50/20 flex items-center justify-between">
              <div className="flex items-center gap-2 bg-rose-100/70 border border-rose-200 text-[#C2005A] px-3.5 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wide">
                <Tags className="w-4 h-4" />
                Categoría: {obtenerNombreCategoria(dispositivoData.categoria)} (
                {dispositivoData._coleccion_origen})
              </div>
            </div>

            {/* Contenido Dinámico */}
            <div className="p-6 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                {Object.entries(dispositivoData).map(([key, value]) => {
                  if (
                    key === "_id" ||
                    key === "__v" ||
                    key === "createdAt" ||
                    key === "updatedAt" ||
                    key === "_coleccion_origen" ||
                    key === "categoria_id" ||
                    key === "categoria"
                  )
                    return null;

                  return (
                    <div
                      key={key}
                      className="bg-slate-50/60 p-3.5 rounded-xl border border-rose-100 shadow-xs"
                    >
                      <span className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                        {key.replace(/_/g, " ")}
                      </span>
                      <span
                        className={`font-semibold text-slate-700 break-all ${key === "num_serie"
                          ? "font-mono text-[#C2005A] text-base"
                          : ""
                          }`}
                      >
                        {typeof value === "object" && value !== null
                          ? JSON.stringify(value)
                          : String(value ?? "No especificado")}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Footer del Modal */}
            <div className="px-6 py-4 border-t border-rose-100 bg-rose-50/40 flex justify-end gap-2">
              {resultadosMultiples.length > 1 && (
                <button
                  onClick={() => {
                    setIsModalOpen(false);
                    setIsSelectorModalOpen(true);
                  }}
                  className="bg-rose-100 text-[#C2005A] hover:bg-rose-200 font-semibold px-4 py-2.5 rounded-xl text-xs transition-all cursor-pointer mr-auto"
                >
                  &larr; Volver a lista de repetidos
                </button>
              )}

              <button
                onClick={() => {
                  setIsModalOpen(false);
                  setDispositivoEditando(dispositivoData);
                }}
                className="bg-white border border-[#C2005A] text-[#C2005A] hover:bg-rose-50 font-semibold px-5 py-2.5 rounded-xl text-xs transition-all cursor-pointer flex items-center gap-2"
              >
                <Pencil className="w-3.5 h-3.5" />
                Editar
              </button>

              <button
                onClick={() => {
                  setIsModalOpen(false);
                }}
                className="bg-[#C2005A] hover:bg-[#A3004C] text-white font-semibold px-5 py-2.5 rounded-xl text-xs transition-all cursor-pointer shadow-sm"
              >
                Cerrar Ventana
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE EDICIÓN: se abre el modal correcto según el tipo de dispositivo */}
      {dispositivoEditando && (
        <EditDispositivoRouter
          dispositivo={dispositivoEditando}
          token={token}
          onClose={() => setDispositivoEditando(null)}
          onSuccess={handleEditSuccess}
          onError={handleEditError}
        />
      )}
    </div>
  );
};