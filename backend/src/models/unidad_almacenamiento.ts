import mongoose from "mongoose";

const unidadAlmacenamientoSchema = new mongoose.Schema(
  {
    tipo: {
      type: String,
      required: true,
    },

    capacidad: {
      type: String,
      required: true,
    },

    // Marca y modelo son opcionales ("" cuando no se capturan)
    marca: {
      type: String,
      required: false,
      default: "",
      trim: true,
    },

    modelo: {
      type: String,
      required: false,
      default: "",
      trim: true,
    },

    cantidad: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },

    area: {
      type: String,
      required: false,
      default: "Oficina",
    },

    adquisicion: {
      type: String,
      required: false,
    },

    anio_adquisicion: {
      type: Number,
      required: false,
    },

    ubicacion: {
      type: String,
      required: false,
    },

    observaciones: {
      type: String,
      required: false,
    },
  },
  {
    timestamps: true,
  },
);

// Un mismo tipo + capacidad + marca + modelo + área + adquisición + año es
// un solo "stack": no se duplica, la cantidad se suma sobre el registro
// existente. Si cambia cualquiera de esos datos (p. ej. otra marca o
// modelo), se considera un lote distinto y por lo tanto un registro nuevo.
unidadAlmacenamientoSchema.index(
  {
    tipo: 1,
    capacidad: 1,
    marca: 1,
    modelo: 1,
    area: 1,
    adquisicion: 1,
    anio_adquisicion: 1,
  },
  { unique: true },
);

export default mongoose.model(
  "UnidadAlmacenamiento",
  unidadAlmacenamientoSchema,
);