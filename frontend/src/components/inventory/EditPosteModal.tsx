import React, { useState, useEffect, useMemo } from 'react';
import { Edit2, X, Loader2 } from 'lucide-react';
import type { PosteItem } from '../../types/inventario';
import { ADQUISICION_OPCIONES } from '../../types/inventario';
import { opcionesConValorActual } from '../../utils/catalogos';
import { CoordinateInput } from '../common/CoordinateInput';

interface RegionData {
  _id: string;
  nombre: string;
  municipios: string[];
}

interface EditPosteModalProps {
  poste: PosteItem;
  token: string | null;
  onClose: () => void;
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
}

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export const EditPosteModal: React.FC<EditPosteModalProps> = ({
  poste,
  token,
  onClose,
  onSuccess,
  onError,
}) => {
  const [numSerie, setNumSerie] = useState(poste.num_serie || '');
  const [region, setRegion] = useState<string>((poste as any).region || '');
  const [municipio, setMunicipio] = useState<string>((poste as any).municipio || '');
  const [direccion, setDireccion] = useState(
    poste.direccion && poste.direccion !== 'N/A' ? poste.direccion : ''
  );
  const [ubicacion, setUbicacion] = useState(
    poste.ubicacion && poste.ubicacion !== 'N/A' ? poste.ubicacion : ''
  );
  // Se conserva el valor guardado aunque no esté en el catálogo (p. ej. "FASP")
  const [adquisicion, setAdquisicion] = useState<string>(poste.adquisicion || '');
  const [anio, setAnio] = useState<number>(poste.anio_adquisicion || new Date().getFullYear());
  const [descripcion, setDescripcion] = useState(
    poste.descripcion && poste.descripcion !== 'N/A' ? poste.descripcion : ''
  );
  const [loading, setLoading] = useState(false);

  // Estados para cargar regiones dinámicamente desde la BD
  const [regionesLista, setRegionesLista] = useState<RegionData[]>([]);
  const [loadingRegiones, setLoadingRegiones] = useState(true);

  // Cargar regiones desde el backend usando la función del controlador 'obtenerRegionesOaxaca'
  useEffect(() => {
    const fetchRegiones = async () => {
      try {
        const res = await fetch(`${API_URL}/region`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setRegionesLista(data);
        }
      } catch (error) {
        console.error("Error al obtener las regiones de Oaxaca:", error);
      } finally {
        setLoadingRegiones(false);
      }
    };

    fetchRegiones();
  }, [token]);

  // Lista de municipios según la región seleccionada
  const municipiosDisponibles = useMemo(() => {
    if (!region) return [];
    const regionEncontrada = regionesLista.find((r) => r.nombre === region);
    return regionEncontrada ? regionEncontrada.municipios : [];
  }, [region, regionesLista]);

  const handleRegionChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setRegion(e.target.value);
    setMunicipio(''); // Reinicia el municipio al cambiar de región
  };

  const aniosOpciones = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let y = currentYear; y >= currentYear - 20; y--) {
      years.push(y);
    }
    return years;
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!adquisicion) {
      onError('Por favor, selecciona una opción de adquisición.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/poste/${poste._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          num_serie: numSerie.trim(),
          region,
          municipio,
          direccion: direccion.trim() ? direccion.trim() : 'N/A',
          ubicacion: ubicacion.trim() ? ubicacion.trim() : 'N/A',
          adquisicion,
          anio_adquisicion: Number(anio),
          descripcion: descripcion.trim() ? descripcion.trim() : 'N/A',
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.mensaje || 'Error al actualizar el poste');

      onSuccess(`Poste S/N: ${numSerie} actualizado correctamente.`);
      onClose();
    } catch (err: unknown) {
      if (err instanceof Error) onError(err.message);
      else onError('Error de servidor al actualizar el poste');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-rose-100 space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center border-b border-rose-100 pb-3">
          <h3 className="text-lg font-bold text-[#C2005A] flex items-center gap-2">
            <Edit2 className="w-5 h-5" />
            Editar Poste
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Número de Serie *</label>
            <input
              type="text"
              value={numSerie}
              onChange={(e) => setNumSerie(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A]"
              required
            />
          </div>

          {/* Selector Dinámico de Región y Municipio */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Región *</label>
              <select
                value={region}
                onChange={handleRegionChange}
                disabled={loadingRegiones}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A] font-medium disabled:opacity-50"
                required
              >
                <option value="" disabled>
                  {loadingRegiones ? "Cargando..." : "Seleccionar Región"}
                </option>
                {regionesLista.map((reg) => (
                  <option key={reg._id} value={reg.nombre}>
                    {reg.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-600 mb-1">Municipio *</label>
              <select
                value={municipio}
                onChange={(e) => setMunicipio(e.target.value)}
                disabled={!region || municipiosDisponibles.length === 0}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A] font-medium disabled:opacity-50"
                required
              >
                <option value="" disabled>
                  {!region ? "Primero elija región" : "Seleccionar Municipio"}
                </option>
                {municipiosDisponibles.map((muni) => (
                  <option key={muni} value={muni}>
                    {muni}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-600 mb-1">Dirección</label>
            <input
              type="text"
              value={direccion}
              onChange={(e) => setDireccion(e.target.value)}
              placeholder="Ej. Av. Principal #123"
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A]"
            />
          </div>

          <CoordinateInput
            value={ubicacion}
            onChange={(val) => setUbicacion(val)}
            required={false}
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Adquisición *</label>
              <select
                value={adquisicion}
                onChange={(e) => setAdquisicion(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A] font-medium"
                required
              >
                <option value="" disabled>Seleccionar opción</option>
                {opcionesConValorActual(ADQUISICION_OPCIONES, adquisicion).map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Año Adquisición *</label>
              <select
                value={anio}
                onChange={(e) => setAnio(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A] font-medium"
                required
              >
                {aniosOpciones.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-600 mb-1">Descripción</label>
            <input
              type="text"
              value={descripcion}
              onChange={(e) => setDescripcion(e.target.value)}
              placeholder="Ej. Poste de concreto armado"
              className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A]"
            />
          </div>

          <div className="flex gap-3 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="w-1/2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2.5 rounded-xl cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="w-1/2 bg-gradient-to-r from-[#C2005A] to-[#8A003E] text-white font-bold py-2.5 rounded-xl shadow-md cursor-pointer flex justify-center items-center gap-2 disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Guardar Cambios'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};