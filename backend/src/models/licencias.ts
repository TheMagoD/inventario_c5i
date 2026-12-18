import mongoose from "mongoose";

const licenciaSchema = new mongoose.Schema(
  {
    num_serie: {
      type: String,
      required: true,
    },

    nombre: {
      type: String,
      required: false,
    },

    descripcion: {
      type: String,
      required: false,
    },
    cantidad: {
      type: Number,
      required: false,
    },
    estado: {
      type: String,
      enum: ["operativa", "falla", "extraviada"],
      default: "operativa",
      required: false,
    },
  },
  {
    timestamps: true,
  },
);

export default mongoose.model("Licencia", licenciaSchema);
