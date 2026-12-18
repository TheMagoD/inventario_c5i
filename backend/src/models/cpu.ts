import mongoose from "mongoose";

const cpuSchema = new mongoose.Schema(
  {
    no: {
      type: String,
      required: false
    },
    num_serie: {
      type: String,
      required: true,
      unique: true
    },

    marca: {
      type: String,
      required: false,
    },

    modelo: {
      type: String,
      required: false
    },

    sistema_operativo: {
      type: String,
      required: false
    },

    procesador: {
      type: String,
      required: false
    },

    adquisicion: {
      type: String,
      required: false
    },
    anio_adquisicion: {
      type: Number,
      required: false
    },
    area: {
      type: String,
      required: false
    },
    ubicacion: {
      type: String,
      required: false
    },
    estado: {
      type: String,
      enum: ["operativa", "falla", "extraviada"],
      default: "operativa",
      required: false,
    },
    observaciones: {
      type: String,
      required: false
    }
  },
  {
    timestamps: true,
  },
);

export default mongoose.model("Cpu", cpuSchema);