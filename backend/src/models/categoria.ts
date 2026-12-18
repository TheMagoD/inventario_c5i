import mongoose from "mongoose";

// Sub-schema independiente para cada dispositivo dentro de la categoría.
// Al tener su propio `timestamps: true`, cada dispositivo obtiene
// automáticamente su propio createdAt / updatedAt.
const dispositivoSchema = new mongoose.Schema(
  {
    no: {
      type: String,
      required: false,
    },
    num_serie: {
      type: String,
      required: true,
    },
    marca: {
      type: String,
      required: false,
    },
    modelo: {
      type: String,
      required: false,
    },
    tipo: {
      type: String,
      required: false,
    },
    adquisicion: {
      type: String,
      required: false,
    },
    anio: {
      type: Number,
      required: false,
    },
    area: {
      type: String,
      required: false,
    },
    ubicacion: {
      type: String,
    },
    estado: {
      type: String,
      enum: ["operativa", "falla", "extraviada"],
      default: "operativa",
      required: false,
    },
    observaciones: {
      type: String,
      required: false,
    },
  },
  {
    timestamps: true,
  }
);

const categoriaSchema = new mongoose.Schema(
  {
    nombre: {
      type: String,
      required: true,
    },
    descripcion: {
      type: String,
      required: false,
    },

    dispositivos: {
      type: [dispositivoSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model("Categoria", categoriaSchema);