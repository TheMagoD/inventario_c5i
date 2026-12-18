export interface CamaraItem {
  _id: string;
  no: string;
  num_serie: string;
  codigoBarras?: string | null;
  marca: string;
  modelo: string;
  color?: string; // Blanco | Negro | Gris (opcional)
  tipo: string;
  adquisicion: string;
  area: string;
  ubicacion?: string;
  anio_adquisicion: number;
  estado?: string;
  observaciones?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ComponentePcItem {
  _id: string;
  no: string;
  num_serie: string;
  componente: string; // Ej: CPU, Monitor, Teclado, Mouse
  marca: string;
  modelo: string;
  adquisicion: string;
  anio_adquisicion: number;
  area?: string;
  ubicacion?: string;
  estado?: string;
  observaciones?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface EnlaceItem {
  _id: string;
  no: string;
  num_serie: string;
  marca: string;
  modelo: string;
  tipo: string;
  adquisicion: string;
  anio_adquisicion: number;
  area: string;
  ubicacion?: string;
  estado?: string;
  observaciones?: string;
  createdAt?: string;
  updatedAt?: string;
}

// Unidades de Almacenamiento (HDD, SSD, USB, M.2, etc.)
// No llevan número de serie individual: se manejan como "stacks" por
// tipo + capacidad + área, con una cantidad que sube o baja.
export interface UnidadAlmacenamientoItem {
  _id: string;
  tipo: string;
  capacidad: string;
  marca?: string;
  modelo?: string;
  cantidad: number;
  adquisicion?: string;
  anio_adquisicion?: number;
  area?: string;
  ubicacion?: string;
  observaciones?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface SwitchItem {
  _id: string;
  no: string;
  num_serie: string;
  marca: string;
  modelo: string;
  tipo: string;
  adquisicion: string;
  anio_adquisicion: number;
  area: string;
  ubicacion?: string;
  estado?: string;
  observaciones?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CategoriaItem {
  id: string;
  nombre: string;
  descripcion: string;
  icono: string;
  ruta: string;
}

export interface PosteItem {
  _id: string;
  num_serie: string;
  direccion?: string;
  ubicacion?: string;
  adquisicion: string;
  anio_adquisicion: number;
  descripcion?: string;
  observaciones?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ServidorItem {
  _id: string;
  no: string;
  num_serie: string;
  marca: string;
  modelo: string;
  adquisicion: string;
  anio_adquisicion: number;
  area: string;
  ubicacion?: string;
  estado?: string;
  observaciones?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface LicenciaItem {
  _id: string;
  num_serie: string;
  nombre?: string;
  descripcion?: string;
  cantidad?: number;
  estado?: string;
  createdAt?: string;
  updatedAt?: string;
}

// Interfaces traslasdadas desde la página de salidas
export interface DispositivoData {
  _id: string;
  num_serie: string;
  categoria?: string | { name?: string; nombre?: string;[key: string]: any };
  modelo?: string;
  marca?: string;
  area?: string;
  ubicacion?: string;
  gps?: string;
  estado?: string;
  estadoRetorno?: 'instalado' | 'devuelto' | 'extraviada' | 'falla';
  ubicacionFinal?: string;
  observaciones?: string;
  createdAt?: string;
  updatedAt?: string;
  _coleccion_origen?: string;
  [key: string]: any;
}

export interface SalidaData {
  _id: string;
  nombre: string;
  fecha?: string;
  estado: string;
  dispositivos: DispositivoData[];
  nombres?: string[]; // Nombres del personal responsable asignado
  createdAt?: string;
  updatedAt?: string;
}

export interface CpuItem {
  _id: string;
  no?: string;
  num_serie: string;
  marca: string;
  modelo: string;
  sistema_operativo?: string;
  procesador?: string;
  adquisicion: string;
  anio_adquisicion: number;
  area?: string;
  ubicacion?: string;
  estado?: string;
  observaciones?: string;
  createdAt?: string;
  updatedAt?: string;
}

export const AREAS_OPCIONES = ['Oficina', 'Trasplasma', 'Almacén', 'Bodega de Cristal', 'Bodega Electrica', 'C5i', 'Exterior','Bodega Lic. Diana', 'Grúa','Centro Estatal', '911',
  'SVV','N/A'] as const;
export const ESTADO_OPCIONES = ["operativa", "falla", "extraviada"] as const;
export const AREAS_OPCIONES_FILTRO = ['Oficina', 'Trasplasma', 'Almacén', 'Bodega de Cristal', 'Bodega Electrica', 'Exterior','Bodega Lic. Diana','Grúa','Centro Estatal','SVV','911'] as const;
export const TIPOS_CAMARA_OPCIONES = ['Fija', 'PTZ', 'Domo', 'LPR'] as const;
export const COLORES_CAMARA_OPCIONES = ['Blanco', 'Negro', 'Gris'] as const;
// Color CSS con el que se pinta el circulito de cada color de cámara
export const COLORES_CAMARA_CSS: Record<string, string> = {
  Blanco: '#ffffff',
  Negro: '#1e1e1e',
  Gris: '#9ca3af',
};
export const TIPOS_COMPONENTE_PC_OPCIONES = ['Monitor', 'Teclado', 'Mouse','Disco Duro' ,'Joystick','Kit teclado y mouse inalambrico'] as const;
export const TIPOS_ENLACE_OPCIONES = ['Normal', 'Radios AP', 'EPMP MU-MIMO'] as const;
export const TIPOS_SWITCH_OPCIONES = ['4 con 2', '8 con 1', '8 con 2', '8 con 4', '16 puertos', '24 puertos', '48 puertos'] as const;
export const ADQUISICION_OPCIONES = ['POA', 'FASP-Mantenimiento', 'FASP-Servicio Integral', 'Ninguno'] as const;

export const TIPOS_UNIDAD_ALMACENAMIENTO_OPCIONES = [
  'HDD',
  'SSD',
  'USB',
  'M.2 NVMe',
  'M.2 SATA',
  'M.2 2230',
  'M.2 2280',
  'microSD',
  'SD',
  'CD/DVD',
] as const;
export const CAPACIDADES_ALMACENAMIENTO_OPCIONES = [
  '8GB',
  '16GB',
  '32GB',
  '64GB',
  '128GB',
  '256GB',
  '480GB',
  '512GB',
  '1TB',
  '2TB',
  '4TB',
  '6TB',
  '8TB',
  '10TB',
] as const;


// Catálogo de personal disponible para responsables de salida
export const NOMBRES = [
  'Joshua',
  'Fatima',
  'Pepe',
  'Joami',
  'Miguel',
  'Luis',
  'Samuel',
  'Kevin',
  'Quintana',
  'Lalo',
  'Lucio',
  'Joel',
  'Caye',
  'Ruben',
  'Christian',
  'Leonel',
  'Jorge',
  'Gustavo',
  'Emanuel'
] as const;