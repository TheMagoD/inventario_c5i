import { useState, useEffect, useRef } from "react";
import { BrowserMultiFormatReader } from "@zxing/browser";
import {
  type DispositivoData,
  type SalidaData,
} from "../../types/inventario.ts";
import { useAuth } from "../../context/AuthContext.tsx";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const ITEMS_PER_PAGE = 4;
const BORRADOR_KEY = "salidas:borrador";
const EDICION_KEY = "salidas:edicion";

// Formularios que se guardan en localStorage para no perderlos si se recarga
// la página o el dispositivo se suspende.
interface BorradorSalida {
  nombreSalida: string;
  personalResponsable: string[];
  itemsEscaneados: DispositivoData[];
}

interface BorradorEdicion {
  salida: SalidaData;
  nombre: string;
  nombres: string[];
  dispositivos: DispositivoData[];
}

const leerLocal = (key: string): any => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const guardarLocal = (key: string, valor: unknown | null) => {
  try {
    if (valor) localStorage.setItem(key, JSON.stringify(valor));
    else localStorage.removeItem(key);
  } catch (err) {
    console.error("No se pudo guardar el borrador de la salida:", err);
  }
};

const leerBorrador = (): BorradorSalida | null => {
  const data = leerLocal(BORRADOR_KEY);
  if (!data) return null;
  return {
    nombreSalida: data.nombreSalida ?? "",
    personalResponsable: Array.isArray(data.personalResponsable)
      ? data.personalResponsable
      : [],
    itemsEscaneados: Array.isArray(data.itemsEscaneados)
      ? data.itemsEscaneados
      : [],
  };
};

const leerBorradorEdicion = (): BorradorEdicion | null => {
  const data = leerLocal(EDICION_KEY);
  if (!data?.salida?._id) return null;
  return {
    salida: data.salida,
    nombre: data.nombre ?? data.salida.nombre ?? "",
    nombres: Array.isArray(data.nombres) ? data.nombres : [],
    dispositivos: Array.isArray(data.dispositivos) ? data.dispositivos : [],
  };
};

const claveDispositivo = (d: DispositivoData) =>
  `${d._coleccion_origen || ""}|${d._id || String(d.num_serie || "").trim().toLowerCase()}`;

// Respeta los equipos que ya tienen retorno registrado en el servidor
const combinarConProcesados = (
  editados: DispositivoData[],
  servidor: DispositivoData[],
): DispositivoData[] => {
  const procesados = new Map(
    servidor.filter((d) => d.estadoRetorno).map((d) => [claveDispositivo(d), d]),
  );
  const resultado = editados.map((d) => procesados.get(claveDispositivo(d)) ?? d);
  const clavesResultado = new Set(resultado.map(claveDispositivo));
  procesados.forEach((d, clave) => {
    if (!clavesResultado.has(clave)) resultado.push(d);
  });
  return resultado;
};

const borradorTieneDatos = (b: BorradorSalida | null) =>
  !!b &&
  (b.nombreSalida.trim() !== "" ||
    b.personalResponsable.length > 0 ||
    b.itemsEscaneados.length > 0);

const mismasClaves = (a: string[], b: string[]) =>
  a.length === b.length && a.every((v, i) => v === b[i]);

export const useSalidas = () => {
  const [borradorInicial] = useState(() => {
    const b = leerBorrador();
    return borradorTieneDatos(b) ? b : null;
  });
  const [edicionInicial] = useState(leerBorradorEdicion);

  // Tab activa (si se recupera una edición, se muestra sobre "Activas")
  const [activeTab, setActiveTab] = useState<"activas" | "nueva" | "historial">(
    borradorInicial && !edicionInicial ? "nueva" : "activas",
  );

  const { token } = useAuth();
  // Listado de Salidas Activas
  const [salidasActivas, setSalidasActivas] = useState<SalidaData[]>([]);
  const [loadingSalidas, setLoadingSalidas] = useState<boolean>(false);
  const [searchActivas, setSearchActivas] = useState<string>("");
  const [paginaActivas, setPaginaActivas] = useState<number>(1);

  // Historial y Filtros por Fecha
  const [historialSalidas, setHistorialSalidas] = useState<SalidaData[]>([]);
  const [loadingHistorial, setLoadingHistorial] = useState<boolean>(false);
  const [searchHistorial, setSearchHistorial] = useState<string>("");
  const [fechaInicioHistorial, setFechaInicioHistorial] = useState<string>("");
  const [fechaFinHistorial, setFechaFinHistorial] = useState<string>("");
  const [expandedHistorialId, setExpandedHistorialId] = useState<string | null>(
    null,
  );
  const [paginaHistorial, setPaginaHistorial] = useState<number>(1);

  // Modal de Detalle de Salida (ver dispositivos + agregar/quitar personal)
  const [salidaDetalleModal, setSalidaDetalleModal] =
    useState<SalidaData | null>(null);
  const [nombreAAgregar, setNombreAAgregar] = useState<string>("");
  const [loadingAgregarPersonal, setLoadingAgregarPersonal] =
    useState<boolean>(false);

  // Ventana de Edición de una salida activa
  const [salidaEditando, setSalidaEditando] = useState<SalidaData | null>(
    edicionInicial?.salida ?? null,
  );
  const [edicionRecuperada, setEdicionRecuperada] = useState<boolean>(
    !!edicionInicial,
  );
  const [edicionNombre, setEdicionNombre] = useState<string>(
    edicionInicial?.nombre ?? "",
  );
  const [edicionPersonal, setEdicionPersonal] = useState<string[]>(
    edicionInicial?.nombres ?? [],
  );
  const [edicionPersonaSeleccionada, setEdicionPersonaSeleccionada] =
    useState<string>("");
  const [edicionItems, setEdicionItems] = useState<DispositivoData[]>(
    edicionInicial?.dispositivos ?? [],
  );
  const [edicionBarcode, setEdicionBarcode] = useState<string>("");
  const [edicionError, setEdicionError] = useState<string | null>(null);
  const [loadingEdicion, setLoadingEdicion] = useState<boolean>(false);

  // Crear Nueva Salida
  const [borradorRecuperado, setBorradorRecuperado] = useState<boolean>(
    !!borradorInicial,
  );
  const [nombreSalida, setNombreSalida] = useState<string>(
    borradorInicial?.nombreSalida ?? "",
  );
  const [personalResponsable, setPersonalResponsable] = useState<string[]>(
    borradorInicial?.personalResponsable ?? [],
  );
  const [personaSeleccionadaNueva, setPersonaSeleccionadaNueva] =
    useState<string>("");
  const [itemsEscaneados, setItemsEscaneados] = useState<DispositivoData[]>(
    borradorInicial?.itemsEscaneados ?? [],
  );
  const [barcodeInput, setBarcodeInput] = useState<string>("");
  const [loadingScan, setLoadingScan] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Duplicados
  const [coincidenciasDuplicadas, setCoincidenciasDuplicadas] = useState<
    DispositivoData[]
  >([]);

  // Retorno / Devolución
  const [salidaEnDevolucion, setSalidaEnDevolucion] =
    useState<SalidaData | null>(null);
  const [dispositivosRestantes, setDispositivosRestantes] = useState<
    DispositivoData[]
  >([]);
  const [barcodeReturnInput, setBarcodeReturnInput] = useState<string>("");
  const [isReturnModalOpen, setIsReturnModalOpen] = useState<boolean>(false);
  const [returnFeedbackMsg, setReturnFeedbackMsg] = useState<{
    text: string;
    type: "success" | "error";
  } | null>(null);

  // Decisiones de Retorno
  const [equipoAProcesar, setEquipoAProcesar] =
    useState<DispositivoData | null>(null);
  const [pasoDecision, setPasoDecision] = useState<
    'pregunta' | 'instalado' | 'almacen' | 'incidencia' | 'falla-area'
  >('pregunta');
  const [nuevaUbicacionGps, setNuevaUbicacionGps] = useState<string>("");
  const [areaAlmacenSeleccionada, setAreaAlmacenSeleccionada] =
    useState<string>("");
  const [tipoIncidencia, setTipoIncidencia] = useState<"extraviada" | "falla">(
    "extraviada",
  );
  const [observacionesIncidencia, setObservacionesIncidencia] =
    useState<string>("");
  const [loadingProcesar, setLoadingProcesar] = useState<boolean>(false);

  // Cámara
  const [hasCameraPermission, setHasCameraPermission] = useState<
    boolean | null
  >(null);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("");
  const [scanning, setScanning] = useState<boolean>(false);

  // Refs
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const codeReaderRef = useRef<BrowserMultiFormatReader | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const returnInputRef = useRef<HTMLInputElement | null>(null);
  const edicionInputRef = useRef<HTMLInputElement | null>(null);
  const barcodeBufferRef = useRef<string>("");
  // Listas actuales, para que el lector de códigos (listener global) no use
  // una versión vieja al revisar duplicados
  const itemsEscaneadosRef = useRef<DispositivoData[]>(itemsEscaneados);
  const edicionItemsRef = useRef<DispositivoData[]>(edicionItems);

  useEffect(() => {
    fetchSalidasActivas();
  }, []);

  useEffect(() => {
    itemsEscaneadosRef.current = itemsEscaneados;
    edicionItemsRef.current = edicionItems;
  }, [itemsEscaneados, edicionItems]);

  // Guarda los borradores en cada cambio para sobrevivir recargas / suspensión
  useEffect(() => {
    const borrador: BorradorSalida = {
      nombreSalida,
      personalResponsable,
      itemsEscaneados,
    };
    guardarLocal(BORRADOR_KEY, borradorTieneDatos(borrador) ? borrador : null);
  }, [nombreSalida, personalResponsable, itemsEscaneados]);

  useEffect(() => {
    const borrador: BorradorEdicion | null = salidaEditando
      ? {
          salida: salidaEditando,
          nombre: edicionNombre,
          nombres: edicionPersonal,
          dispositivos: edicionItems,
        }
      : null;
    guardarLocal(EDICION_KEY, borrador);
  }, [salidaEditando, edicionNombre, edicionPersonal, edicionItems]);

  useEffect(() => {
    if (activeTab === "historial") {
      fetchHistorial();
    }
  }, [activeTab]);

  useEffect(() => {
    setPaginaActivas(1);
  }, [searchActivas]);

  useEffect(() => {
    setPaginaHistorial(1);
  }, [searchHistorial, fechaInicioHistorial, fechaFinHistorial]);

  const fetchSalidasActivas = async () => {
    setLoadingSalidas(true);
    try {
      const response = await fetch(`${API_URL}/salidas`, {
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }
      }

      );
      if (response.ok) {
        const data = await response.json();
        setSalidasActivas(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error("Error al cargar salidas activas:", err);
    } finally {
      setLoadingSalidas(false);
    }
  };

  const fetchHistorial = async () => {
    setLoadingHistorial(true);
    try {
      const response = await fetch(`${API_URL}/salidas/historial`, {
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }
      }

      );
      if (response.ok) {
        const data = await response.json();
        setHistorialSalidas(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error("Error al cargar el historial:", err);
    } finally {
      setLoadingHistorial(false);
    }
  };

  useEffect(() => {
    codeReaderRef.current = new BrowserMultiFormatReader();
    checkDevices();

    return () => {
      stopCameraStream();
    };
  }, []);

  useEffect(() => {
    if (isReturnModalOpen && returnInputRef.current && !equipoAProcesar) {
      returnInputRef.current.focus();
    } else if (salidaEditando) {
      if (edicionInputRef.current && coincidenciasDuplicadas.length === 0) {
        edicionInputRef.current.focus();
      }
    } else if (
      activeTab === "nueva" &&
      searchInputRef.current &&
      coincidenciasDuplicadas.length === 0
    ) {
      searchInputRef.current.focus();
    }
  }, [activeTab, isReturnModalOpen, equipoAProcesar, coincidenciasDuplicadas, salidaEditando?._id]);

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      const activeElement = document.activeElement;

      if (coincidenciasDuplicadas.length > 0) return;

      if (isReturnModalOpen && !equipoAProcesar) {
        const isReturnInputFocused = activeElement === returnInputRef.current;
        if (!isReturnInputFocused) {
          if (e.key === "Enter") {
            if (barcodeBufferRef.current.trim() !== "") {
              const codigoLeido = barcodeBufferRef.current.trim();
              setBarcodeReturnInput(codigoLeido);
              barcodeBufferRef.current = "";
              procesarEscaneoRetorno(codigoLeido);
            }
          } else if (e.key.length === 1) {
            barcodeBufferRef.current += e.key;
          }
        }
        return;
      }

      if (salidaEditando) {
        const isEdicionInputFocused = activeElement === edicionInputRef.current;
        const isOtroCampo =
          activeElement instanceof HTMLInputElement ||
          activeElement instanceof HTMLTextAreaElement ||
          activeElement instanceof HTMLSelectElement;
        if (!isEdicionInputFocused && !isOtroCampo) {
          if (e.key === "Enter") {
            if (barcodeBufferRef.current.trim() !== "") {
              const codigoLeido = barcodeBufferRef.current.trim();
              setEdicionBarcode(codigoLeido);
              barcodeBufferRef.current = "";
              buscarYAgregarDispositivo(codigoLeido, "edicion");
            }
          } else if (e.key.length === 1) {
            barcodeBufferRef.current += e.key;
          }
        }
        return;
      }

      if (activeTab === "nueva") {
        const isInputFocused = activeElement === searchInputRef.current;
        if (!isInputFocused) {
          if (e.key === "Enter") {
            if (barcodeBufferRef.current.trim() !== "") {
              const codigoLeido = barcodeBufferRef.current.trim();
              setBarcodeInput(codigoLeido);
              barcodeBufferRef.current = "";
              buscarYAgregarDispositivo(codigoLeido);
            }
          } else if (e.key.length === 1) {
            barcodeBufferRef.current += e.key;
          }
        }
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [
    activeTab,
    isReturnModalOpen,
    dispositivosRestantes,
    equipoAProcesar,
    coincidenciasDuplicadas,
    salidaEditando?._id,
  ]);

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
                stopCameraStream();

                if (isReturnModalOpen) {
                  setBarcodeReturnInput(codigoLeido);
                  procesarEscaneoRetorno(codigoLeido);
                } else if (salidaEditando) {
                  setEdicionBarcode(codigoLeido);
                  buscarYAgregarDispositivo(codigoLeido, "edicion");
                } else {
                  setBarcodeInput(codigoLeido);
                  buscarYAgregarDispositivo(codigoLeido);
                }
              }
            },
          );
        } catch (err) {
          console.error("Error en cámara:", err);
          setErrorMsg("No se pudo iniciar el escáner de cámara.");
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
  }, [scanning, selectedDeviceId, isReturnModalOpen, salidaEditando?._id]);

  const checkDevices = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      stream.getTracks().forEach((track) => track.stop());
      setHasCameraPermission(true);

      const devices = await navigator.mediaDevices.enumerateDevices();
      const cameras = devices.filter((device) => device.kind === "videoinput");

      if (cameras.length > 0) {
        setSelectedDeviceId(cameras[0].deviceId);
      }
    } catch {
      setHasCameraPermission(false);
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

  // ---- Personal responsable (Nueva Salida) ----
  // Selección vía lista desplegable: se agrega uno a la vez y se pueden ir
  // sumando varios antes de confirmar la salida.
  const agregarPersonaNuevaSalida = () => {
    if (!personaSeleccionadaNueva) return;
    setPersonalResponsable((prev) =>
      prev.includes(personaSeleccionadaNueva)
        ? prev
        : [...prev, personaSeleccionadaNueva],
    );
    setPersonaSeleccionadaNueva("");
  };

  const quitarPersonaNuevaSalida = (nombre: string) => {
    setPersonalResponsable((prev) => prev.filter((n) => n !== nombre));
  };

  // "nueva" agrega a la pestaña Nueva Salida; "edicion" a la ventana de edición
  const buscarYAgregarDispositivo = async (
    codigoSerie: string,
    destino: "nueva" | "edicion" = "nueva",
  ) => {
    const serieLimpia = codigoSerie.trim();
    if (!serieLimpia) return;

    const setError = destino === "edicion" ? setEdicionError : setErrorMsg;
    const setBarcode = destino === "edicion" ? setEdicionBarcode : setBarcodeInput;

    setLoadingScan(true);
    setError(null);

    const colecciones = [
      "camaras",
      "componentes",
      "enlaces",
      "licencias",
      "laptops",
      "servidors",
      "switches",
      "poste"
    ];

    const resultadosEncontrados: DispositivoData[] = [];

    try {
      for (const coleccion of colecciones) {
        try {
          const res = await fetch(`${API_URL}/${coleccion}/buscar/${serieLimpia}`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
          );
          if (res.ok) {
            const data = await res.json();
            const items = Array.isArray(data) ? data : [data];

            items.forEach((item) => {
              if (
                item.num_serie &&
                item.num_serie.trim().toLowerCase() ===
                serieLimpia.toLowerCase()
              ) {
                resultadosEncontrados.push({
                  ...item,
                  categoria: item.categoria || coleccion,
                  _coleccion_origen: coleccion,
                });
              }
            });
          }
        } catch {
          continue;
        }
      }

      try {
        const resTodasCats = await fetch(`${API_URL}/categorias`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );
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
                  const yaExiste = resultadosEncontrados.some(
                    (d) => d._id === disp._id,
                  );

                  if (!yaExiste) {
                    resultadosEncontrados.push({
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
      if (resultadosEncontrados.length === 0) {
        setError(
          `No se encontró ningún equipo con el número de serie exacto "${serieLimpia}".`,
        );
      } else if (resultadosEncontrados.length === 1) {
        seleccionarYAgregarEquipo(resultadosEncontrados[0], destino);
        setBarcode("");
      } else {
        setCoincidenciasDuplicadas(resultadosEncontrados);
        setBarcode("");
      }
    } catch (err: any) {
      setError(err.message || "Error al buscar el dispositivo.");
    } finally {
      setLoadingScan(false);
    }
  };

  const seleccionarYAgregarEquipo = (
    dispositivo: DispositivoData,
    destino: "nueva" | "edicion" = "nueva",
  ) => {
    const esEdicion = destino === "edicion";
    const setError = esEdicion ? setEdicionError : setErrorMsg;
    const listaActual = esEdicion
      ? edicionItemsRef.current
      : itemsEscaneadosRef.current;

    const yaExiste = listaActual.some(
      (item) =>
        item._id === dispositivo._id ||
        (item.num_serie.toLowerCase() === dispositivo.num_serie.toLowerCase() &&
          item._coleccion_origen === dispositivo._coleccion_origen),
    );

    if (yaExiste) {
      setError(`El dispositivo seleccionado ya está agregado a la lista.`);
      setCoincidenciasDuplicadas([]);
      return;
    }

    (esEdicion ? setEdicionItems : setItemsEscaneados)((prev) => [
      dispositivo,
      ...prev,
    ]);
    setCoincidenciasDuplicadas([]);
    setError(null);
  };

  const handleRemoveItem = (idOrNumSerie: string) => {
    setItemsEscaneados((prev) =>
      prev.filter(
        (item) => item._id !== idOrNumSerie && item.num_serie !== idOrNumSerie,
      ),
    );
  };

  const limpiarFormularioSalida = () => {
    setBorradorRecuperado(false);
    setNombreSalida("");
    setPersonalResponsable([]);
    setPersonaSeleccionadaNueva("");
    setItemsEscaneados([]);
    setBarcodeInput("");
    setErrorMsg(null);
  };

  const descartarBorrador = () => {
    if (!window.confirm("¿Descartar la salida que no se ha guardado?")) return;
    limpiarFormularioSalida();
  };

  // PATCH /salidas/:id/datos → modifica nombre y/o personal responsable
  const actualizarDatosSalida = async (
    id: string,
    datos: { nombre?: string; nombres?: string[] },
  ): Promise<SalidaData> => {
    const res = await fetch(`${API_URL}/salidas/${id}/datos`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(datos),
    });
    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(
        errorData.message ||
          (res.status === 404
            ? "El servidor no reconoce la modificación de datos. Reinicia el backend."
            : "No se pudieron guardar el nombre o el personal de la salida."),
      );
    }
    return res.json();
  };

  // ---- Ventana de edición de una salida activa ----
  const abrirEdicionSalida = (salida: SalidaData) => {
    stopCameraStream();
    setSalidaEditando(salida);
    setEdicionRecuperada(false);
    setEdicionNombre(salida.nombre || "");
    setEdicionPersonal(salida.nombres || []);
    setEdicionPersonaSeleccionada("");
    setEdicionItems(salida.dispositivos || []);
    setEdicionBarcode("");
    setEdicionError(null);
  };

  const edicionTieneCambios = () => {
    if (!salidaEditando) return false;
    return (
      edicionNombre.trim() !== (salidaEditando.nombre || "").trim() ||
      !mismasClaves(edicionPersonal, salidaEditando.nombres || []) ||
      !mismasClaves(
        edicionItems.map(claveDispositivo),
        (salidaEditando.dispositivos || []).map(claveDispositivo),
      )
    );
  };

  const limpiarEdicion = () => {
    stopCameraStream();
    setSalidaEditando(null);
    setEdicionRecuperada(false);
    setEdicionNombre("");
    setEdicionPersonal([]);
    setEdicionPersonaSeleccionada("");
    setEdicionItems([]);
    setEdicionBarcode("");
    setEdicionError(null);
  };

  const cerrarEdicion = () => {
    if (
      edicionTieneCambios() &&
      !window.confirm("Hay cambios sin guardar en esta salida. ¿Deseas descartarlos?")
    ) {
      return;
    }
    limpiarEdicion();
  };

  const agregarPersonaEdicion = () => {
    if (!edicionPersonaSeleccionada) return;
    setEdicionPersonal((prev) =>
      prev.includes(edicionPersonaSeleccionada)
        ? prev
        : [...prev, edicionPersonaSeleccionada],
    );
    setEdicionPersonaSeleccionada("");
  };

  const quitarPersonaEdicion = (nombre: string) => {
    setEdicionPersonal((prev) => prev.filter((n) => n !== nombre));
  };

  // Los equipos que ya tienen retorno procesado no se pueden quitar de la salida
  const quitarItemEdicion = (dispositivo: DispositivoData) => {
    if (dispositivo.estadoRetorno) return;
    const clave = claveDispositivo(dispositivo);
    setEdicionItems((prev) => prev.filter((d) => claveDispositivo(d) !== clave));
  };

  const handleGuardarEdicion = async () => {
    if (!salidaEditando) return;

    if (!edicionNombre.trim()) {
      setEdicionError("Debes ingresar un nombre o motivo para la salida.");
      return;
    }
    if (edicionItems.length === 0) {
      setEdicionError("La salida debe tener al menos un dispositivo.");
      return;
    }

    const datosCambiaron =
      edicionNombre.trim() !== (salidaEditando.nombre || "").trim() ||
      !mismasClaves(edicionPersonal, salidaEditando.nombres || []);
    const dispositivosCambiaron = !mismasClaves(
      edicionItems.map(claveDispositivo),
      (salidaEditando.dispositivos || []).map(claveDispositivo),
    );

    if (!datosCambiaron && !dispositivosCambiaron) {
      limpiarEdicion();
      return;
    }

    try {
      setLoadingEdicion(true);
      setEdicionError(null);

      // Nombre y personal responsable (va primero para que los equipos
      // agregados queden con el nombre nuevo)
      if (datosCambiaron) {
        await actualizarDatosSalida(salidaEditando._id, {
          nombre: edicionNombre.trim(),
          nombres: edicionPersonal,
        });
        // Si falla lo siguiente, que el reintento no vuelva a enviar los datos
        setSalidaEditando((prev) =>
          prev
            ? { ...prev, nombre: edicionNombre.trim(), nombres: edicionPersonal }
            : prev,
        );
      }

      if (dispositivosCambiaron) {
        // Se toma la versión más reciente para no pisar retornos procesados
        // mientras la edición estaba abierta (o guardada como borrador).
        let dispositivosAGuardar = edicionItems;
        const resActual = await fetch(`${API_URL}/salidas`, {
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        });
        if (resActual.ok) {
          const activas: SalidaData[] = await resActual.json();
          const actual = activas.find((s) => s._id === salidaEditando._id);
          if (!actual) {
            throw new Error(
              "Esta salida ya no está activa (pudo haberse finalizado o eliminado). Cierra la ventana y descarta los cambios.",
            );
          }
          dispositivosAGuardar = combinarConProcesados(
            edicionItems,
            actual.dispositivos || [],
          );
        }

        const response = await fetch(`${API_URL}/salidas/${salidaEditando._id}`, {
          method: "PUT",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          body: JSON.stringify({ dispositivos: dispositivosAGuardar }),
        });

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(
            errorData.message || "Error al guardar los dispositivos de la salida.",
          );
        }
      }

      limpiarEdicion();
      fetchSalidasActivas();
    } catch (err: any) {
      setEdicionError(
        err.message || "No se pudieron guardar los cambios de la salida.",
      );
    } finally {
      setLoadingEdicion(false);
    }
  };

  const handleConfirmarSalida = async () => {
    if (!nombreSalida.trim()) {
      setErrorMsg("Debes ingresar un nombre o motivo para la salida.");
      return;
    }

    if (itemsEscaneados.length === 0) {
      setErrorMsg("Debes agregar al menos un dispositivo escaneado.");
      return;
    }

    try {
      setLoadingScan(true);
      setErrorMsg(null);

      const payload = {
        nombre: nombreSalida.trim(),
        nombres: personalResponsable,
        estado: "activa",
        dispositivos: itemsEscaneados,
        fecha: new Date().toISOString(),
      };

      const response = await fetch(`${API_URL}/salidas`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.message || "Error al guardar el registro de salida.",
        );
      }

      setSuccessMsg("¡Salida registrada con éxito!");
      limpiarFormularioSalida();
      fetchSalidasActivas();

      setTimeout(() => {
        setSuccessMsg(null);
        setActiveTab("activas");
      }, 1500);
    } catch (err: any) {
      setErrorMsg(
        err.message || "No se pudo completar el registro de la salida.",
      );
    } finally {
      setLoadingScan(false);
    }
  };

  const abrirModalRetorno = (salida: SalidaData) => {
    setSalidaEnDevolucion(salida);
    const pendientes = salida.dispositivos.filter((d) => !d.estadoRetorno);
    setDispositivosRestantes(pendientes);
    setBarcodeReturnInput("");
    setReturnFeedbackMsg(null);
    setEquipoAProcesar(null);
    setPasoDecision("pregunta");
    setNuevaUbicacionGps("");
    setAreaAlmacenSeleccionada("");
    setObservacionesIncidencia("");
    setIsReturnModalOpen(true);
  };

  const cerrarModalRetorno = () => {
    setIsReturnModalOpen(false);
    stopCameraStream();
  };

  const procesarEscaneoRetorno = (codigoSerie: string) => {
    const serieLimpia = codigoSerie.trim();
    if (!serieLimpia) return;

    const coincidentes = dispositivosRestantes.filter(
      (item) =>
        item.num_serie.trim().toLowerCase() === serieLimpia.toLowerCase(),
    );

    if (coincidentes.length === 0) {
      setBarcodeReturnInput("");
      setReturnFeedbackMsg({
        text: `El NS "${serieLimpia}" no está pendiente en esta salida.`,
        type: "error",
      });
    } else if (coincidentes.length === 1) {
      setBarcodeReturnInput("");
      abrirModalDecision(coincidentes[0]);
    } else {
      setBarcodeReturnInput("");
      setCoincidenciasDuplicadas(coincidentes);
    }
  };

  const abrirModalDecision = (disp: DispositivoData) => {
    setEquipoAProcesar(disp);
    setPasoDecision("pregunta");
    setNuevaUbicacionGps("");
    setAreaAlmacenSeleccionada("");
    setObservacionesIncidencia("");
  };

  const handleProcesarProcesamiento = async (
    estadoRetornoFinal: "instalado" | "devuelto" | "extraviada" | "falla",
    ubicacionOArea: string,
    esInstalado: boolean,
    observaciones?: string,
  ) => {
    if (!equipoAProcesar || !salidaEnDevolucion) return;

    try {
      setLoadingProcesar(true);

      const payload = {
        num_serie: equipoAProcesar.num_serie,
        nuevaUbicacion: ubicacionOArea,
        coleccion: equipoAProcesar._coleccion_origen,
        esInstalado,
        tipoIncidencia:
          estadoRetornoFinal === "extraviada" || estadoRetornoFinal === "falla"
            ? estadoRetornoFinal
            : undefined,
        observaciones,
      };

      const response = await fetch(`${API_URL}/salidas/ubicacion-equipo`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.message || "No se pudo actualizar el estado del equipo.",
        );
      }

      const listaActualizada = salidaEnDevolucion.dispositivos.map(
        (item, index) => {
          // Usar el índice exacto o el _id único si existe, evitando afectar a otros con el mismo número de serie
          const esElMismo =
            (item._id &&
              equipoAProcesar._id &&
              item._id === equipoAProcesar._id) ||
            index === equipoAProcesar._index; // O asegúrate de pasar el índice único si no hay _id

          if (esElMismo) {
            return {
              ...item,
              retornado: true,
              estadoRetorno: estadoRetornoFinal,
              ubicacionFinal: ubicacionOArea,
              observaciones,
            };
          }
          return item;
        },
      );

      const salidaConRetorno = {
        ...salidaEnDevolucion,
        dispositivos: listaActualizada,
      };
      setSalidaEnDevolucion(salidaConRetorno);
      setSalidasActivas((prev) =>
        prev.map((s) => (s._id === salidaConRetorno._id ? salidaConRetorno : s)),
      );
      if (salidaEditando?._id === salidaConRetorno._id) {
        setEdicionItems((prev) => combinarConProcesados(prev, listaActualizada));
      }

      const pendientes = listaActualizada.filter((d) => !d.estadoRetorno);
      setDispositivosRestantes(pendientes);

      // El inventario ya se actualizó: se guarda el avance de la salida de
      // inmediato para que no se pierda si se cierra o suspende el dispositivo.
      const resAvance = await fetch(`${API_URL}/salidas/${salidaEnDevolucion._id}`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ dispositivos: listaActualizada }),
      });
      if (!resAvance.ok) {
        throw new Error(
          `El equipo ${equipoAProcesar.num_serie} se actualizó, pero no se pudo guardar el avance de la salida. Usa "Guardar Avances".`,
        );
      }

      let txtMsj = `El equipo ${equipoAProcesar.num_serie} fue actualizado.`;
      if (estadoRetornoFinal === "instalado")
        txtMsj = `El equipo ${equipoAProcesar.num_serie} quedó INSTALADO.`;
      if (estadoRetornoFinal === "devuelto")
        txtMsj = `El equipo ${equipoAProcesar.num_serie} reingresó a ${ubicacionOArea}.`;
      if (estadoRetornoFinal === "extraviada")
        txtMsj = `El equipo ${equipoAProcesar.num_serie} fue marcado como EXTRAVIADO (Área: Exterior).`;
      if (estadoRetornoFinal === "falla")
        txtMsj = `El equipo ${equipoAProcesar.num_serie} fue marcado CON FALLA (Área: ${ubicacionOArea}).`;

      setReturnFeedbackMsg({ text: txtMsj, type: "success" });
      setEquipoAProcesar(null);
    } catch (err: any) {
      setReturnFeedbackMsg({
        text: err.message || "Error al procesar el dispositivo.",
        type: "error",
      });
    } finally {
      setLoadingProcesar(false);
    }
  };

  const handleGuardarORemoverSalida = async () => {
    if (!salidaEnDevolucion) return;

    try {
      setLoadingScan(true);

      const esCompletada = dispositivosRestantes.length === 0;

      const res = await fetch(`${API_URL}/salidas/${salidaEnDevolucion._id}`, {
        method: "PUT",
        headers: {Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          dispositivos: salidaEnDevolucion.dispositivos,
          estado: esCompletada ? "completada" : "activa",
        }),
      });

      if (!res.ok)
        throw new Error("Error al actualizar el registro de la salida.");

      setIsReturnModalOpen(false);
      stopCameraStream();
      fetchSalidasActivas();
    } catch (err: any) {
      setReturnFeedbackMsg({
        text: err.message || "Ocurrió un error al procesar el cambio.",
        type: "error",
      });
    } finally {
      setLoadingScan(false);
    }
  };

  // ---- Modal de Detalle de Salida (dispositivos + personal, en la pestaña Activas) ----
  const abrirDetalleModal = (salida: SalidaData) => {
    setSalidaDetalleModal(salida);
    setNombreAAgregar("");
  };

  const cerrarDetalleModal = () => {
    setSalidaDetalleModal(null);
    setNombreAAgregar("");
  };

  const handleAgregarPersonalASalida = async () => {
    if (!salidaDetalleModal || !nombreAAgregar) return;

    if (salidaDetalleModal.nombres?.includes(nombreAAgregar)) {
      setNombreAAgregar("");
      return;
    }

    const nombresActualizados = [
      ...(salidaDetalleModal.nombres || []),
      nombreAAgregar,
    ];

    try {
      setLoadingAgregarPersonal(true);

      const salidaActualizada = await actualizarDatosSalida(
        salidaDetalleModal._id,
        { nombres: nombresActualizados },
      );
      setSalidaDetalleModal(salidaActualizada);
      setNombreAAgregar("");

      setSalidasActivas((prev) =>
        prev.map((s) =>
          s._id === salidaActualizada._id ? salidaActualizada : s,
        ),
      );
    } catch (err) {
      console.error("Error al agregar personal:", err);
      setErrorMsg("No se pudo agregar el personal a la salida.");
    } finally {
      setLoadingAgregarPersonal(false);
    }
  };

  const handleQuitarPersonalDeSalida = async (nombre: string) => {
    if (!salidaDetalleModal) return;

    const nombresActualizados = (salidaDetalleModal.nombres || []).filter(
      (n) => n !== nombre,
    );

    try {
      setLoadingAgregarPersonal(true);

      const salidaActualizada = await actualizarDatosSalida(
        salidaDetalleModal._id,
        { nombres: nombresActualizados },
      );
      setSalidaDetalleModal(salidaActualizada);

      setSalidasActivas((prev) =>
        prev.map((s) =>
          s._id === salidaActualizada._id ? salidaActualizada : s,
        ),
      );
    } catch (err) {
      console.error("Error al quitar personal:", err);
      setErrorMsg("No se pudo quitar el personal de la salida.");
    } finally {
      setLoadingAgregarPersonal(false);
    }
  };

  // Filtrado y paginación Activas
  const salidasFiltradas = salidasActivas.filter(
    (s) =>
      s.nombre.toLowerCase().includes(searchActivas.toLowerCase()) ||
      s.nombres?.some((n) =>
        n.toLowerCase().includes(searchActivas.toLowerCase()),
      ) ||
      s.dispositivos?.some((d) =>
        d.num_serie.toLowerCase().includes(searchActivas.toLowerCase()),
      ),
  );
  const totalPaginasActivas =
    Math.ceil(salidasFiltradas.length / ITEMS_PER_PAGE) || 1;
  const salidasPaginadas = salidasFiltradas.slice(
    (paginaActivas - 1) * ITEMS_PER_PAGE,
    paginaActivas * ITEMS_PER_PAGE,
  );

  // Filtrado y paginación Historial
  const historialFiltrado = historialSalidas.filter((s) => {
    const coincideTexto =
      s.nombre.toLowerCase().includes(searchHistorial.toLowerCase()) ||
      s.nombres?.some((n) =>
        n.toLowerCase().includes(searchHistorial.toLowerCase()),
      ) ||
      s.dispositivos?.some((d) =>
        d.num_serie.toLowerCase().includes(searchHistorial.toLowerCase()),
      );

    if (!coincideTexto) return false;

    if (fechaInicioHistorial || fechaFinHistorial) {
      if (!s.fecha) return false;
      const fechaSalida = new Date(s.fecha).setHours(0, 0, 0, 0);

      if (fechaInicioHistorial) {
        const fechaInicio = new Date(fechaInicioHistorial).setHours(0, 0, 0, 0);
        if (fechaSalida < fechaInicio) return false;
      }

      if (fechaFinHistorial) {
        const fechaFin = new Date(fechaFinHistorial).setHours(23, 59, 59, 999);
        if (fechaSalida > fechaFin) return false;
      }
    }

    return true;
  });

  const totalPaginasHistorial =
    Math.ceil(historialFiltrado.length / ITEMS_PER_PAGE) || 1;
  const historialPaginado = historialFiltrado.slice(
    (paginaHistorial - 1) * ITEMS_PER_PAGE,
    paginaHistorial * ITEMS_PER_PAGE,
  );

  return {
    // tabs
    activeTab,
    setActiveTab,
    // activas
    salidasActivas,
    loadingSalidas,
    searchActivas,
    setSearchActivas,
    paginaActivas,
    setPaginaActivas,
    fetchSalidasActivas,
    salidasFiltradas,
    totalPaginasActivas,
    salidasPaginadas,
    // historial
    historialSalidas,
    loadingHistorial,
    searchHistorial,
    setSearchHistorial,
    fechaInicioHistorial,
    setFechaInicioHistorial,
    fechaFinHistorial,
    setFechaFinHistorial,
    expandedHistorialId,
    setExpandedHistorialId,
    paginaHistorial,
    setPaginaHistorial,
    fetchHistorial,
    historialFiltrado,
    totalPaginasHistorial,
    historialPaginado,
    // detalle modal
    salidaDetalleModal,
    nombreAAgregar,
    setNombreAAgregar,
    loadingAgregarPersonal,
    abrirDetalleModal,
    cerrarDetalleModal,
    handleAgregarPersonalASalida,
    handleQuitarPersonalDeSalida,
    // ventana de edición
    salidaEditando,
    edicionRecuperada,
    setEdicionRecuperada,
    edicionNombre,
    setEdicionNombre,
    edicionPersonal,
    edicionPersonaSeleccionada,
    setEdicionPersonaSeleccionada,
    agregarPersonaEdicion,
    quitarPersonaEdicion,
    edicionItems,
    quitarItemEdicion,
    edicionBarcode,
    setEdicionBarcode,
    edicionError,
    setEdicionError,
    loadingEdicion,
    abrirEdicionSalida,
    cerrarEdicion,
    handleGuardarEdicion,
    edicionInputRef,
    // nueva salida
    borradorRecuperado,
    setBorradorRecuperado,
    descartarBorrador,
    nombreSalida,
    setNombreSalida,
    personalResponsable,
    personaSeleccionadaNueva,
    setPersonaSeleccionadaNueva,
    agregarPersonaNuevaSalida,
    quitarPersonaNuevaSalida,
    itemsEscaneados,
    setItemsEscaneados,
    barcodeInput,
    setBarcodeInput,
    loadingScan,
    errorMsg,
    setErrorMsg,
    successMsg,
    buscarYAgregarDispositivo,
    handleRemoveItem,
    handleConfirmarSalida,
    // duplicados
    coincidenciasDuplicadas,
    setCoincidenciasDuplicadas,
    seleccionarYAgregarEquipo,
    // retorno
    salidaEnDevolucion,
    dispositivosRestantes,
    barcodeReturnInput,
    setBarcodeReturnInput,
    isReturnModalOpen,
    returnFeedbackMsg,
    abrirModalRetorno,
    cerrarModalRetorno,
    procesarEscaneoRetorno,
    handleGuardarORemoverSalida,
    // decisión de retorno
    equipoAProcesar,
    setEquipoAProcesar,
    pasoDecision,
    setPasoDecision,
    nuevaUbicacionGps,
    setNuevaUbicacionGps,
    areaAlmacenSeleccionada,
    setAreaAlmacenSeleccionada,
    tipoIncidencia,
    setTipoIncidencia,
    observacionesIncidencia,
    setObservacionesIncidencia,
    loadingProcesar,
    abrirModalDecision,
    handleProcesarProcesamiento,
    // cámara
    hasCameraPermission,
    scanning,
    startCameraStream,
    stopCameraStream,
    // refs
    videoRef,
    searchInputRef,
    returnInputRef,
  };
};