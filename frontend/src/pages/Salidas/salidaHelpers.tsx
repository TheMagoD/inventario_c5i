

export const obtenerNombreCategoria = (categoria: any): string => {
  if (!categoria) return "Dispositivo";
  if (typeof categoria === "string") return categoria;
  if (typeof categoria === "object") {
    return (
      categoria.nombre || categoria.name || categoria.titulo || "Categoría"
    );
  }
  return String(categoria);
};

export const formatearFechaBonita = (strFecha?: string) => {
  if (!strFecha) return 'Sin fecha';
  const f = new Date(strFecha);
  if (isNaN(f.getTime())) return strFecha;
  return f.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const renderBadgeEstadoRetorno = (estado?: string) => {
  switch (estado) {
    case 'instalado':
      return <span className="text-[10px] bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-md font-bold uppercase shadow-2xs">Instalado</span>;
    case 'devuelto':
      return <span className="text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded-md font-bold uppercase shadow-2xs">Devuelto</span>;
    case 'falla':
      return <span className="text-[10px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded-md font-bold uppercase shadow-2xs">Regresó con Falla</span>;
    case 'extraviado':
      return <span className="text-[10px] bg-rose-200 text-rose-800 px-2 py-0.5 rounded-md font-bold uppercase shadow-2xs">Extraviado</span>;
    default:
      return <span className="text-[10px] bg-rose-100 text-rose-600 px-2 py-0.5 rounded-md font-bold uppercase shadow-2xs">Pendiente</span>;
  }
};
