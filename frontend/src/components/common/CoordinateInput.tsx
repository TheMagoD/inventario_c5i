import React, { useState } from 'react';
import { MapPin, Copy, Check, Navigation, Loader2 } from 'lucide-react';

interface CoordinateInputProps {
  value: string;
  onChange: (val: string) => void;
  required?: boolean;
}

export const CoordinateInput: React.FC<CoordinateInputProps> = ({
  value,
  onChange,
  required = false,
}) => {
  const [copied, setCopied] = useState(false);
  const [gettingLocation, setGettingLocation] = useState(false);

  // Copiar coordenadas al portapapeles
  const handleCopy = () => {
    if (!value) return;
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Obtener ubicación GPS actual mediante el navegador
  const handleGetGPS = () => {
    if (!navigator.geolocation) {
      alert('La geolocalización no está soportada por tu navegador');
      return;
    }

    setGettingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords = `${position.coords.latitude.toFixed(6)}, ${position.coords.longitude.toFixed(6)}`;
        onChange(coords);
        setGettingLocation(false);
      },
      (error) => {
        console.error(error);
        alert('No se pudo obtener la ubicación GPS. Verifica los permisos de tu navegador.');
        setGettingLocation(false);
      },
      { enableHighAccuracy: true }
    );
  };

  return (
    <div className="space-y-1">
      <label className="block font-semibold text-slate-600 text-xs flex items-center gap-1">
        <MapPin className="w-3.5 h-3.5 text-[#C2005A]" />
        Coordenadas GPS/Ubicacion  {required && '*'}
      </label>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Ej. 17.0654, -96.7236/ Videowall"
            required={required}
            className="w-full pl-3 pr-8 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#C2005A] text-xs font-mono"
          />
          {value && (
            <button
              type="button"
              onClick={handleCopy}
              title="Copiar coordenadas"
              className="absolute right-2 top-2 text-slate-400 hover:text-[#C2005A] transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={handleGetGPS}
          disabled={gettingLocation}
          title="Obtener ubicación GPS actual"
          className="p-2 bg-rose-50 hover:bg-rose-100 text-[#C2005A] border border-rose-200 rounded-xl transition-colors cursor-pointer flex items-center justify-center disabled:opacity-50"
        >
          {gettingLocation ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Navigation className="w-4 h-4" />
          )}
        </button>
      </div>

      <p className="text-[10px] text-slate-400">
        Latitud, Longitud (puedes ingresarlas manualmente o usar el botón GPS).
      </p>
    </div>
  );
};