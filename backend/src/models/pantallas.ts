import mongoose from "mongoose";

const pantallaSchema = new mongoose.Schema(
  {
    num_serie: {
      type: String,
      required: false,
      unique: false,
    },

    marca: {
      type: String,
      required: false,
    },

    modelo: {
      type: String,
      required: false,
    },
    adquisicion: {
      type: String,
      required: false,
    },
     anio_adquisicion:{
        type: Number,
        required: false
    },
    area: {
      type: String,
      required: false,
    },
    ubicacion: {
      type: String,
      required: false,
    },
    estado: {
      type: String,
      enum: ["operativa", "falla", "extraviada"],
      default: "operativa",
      required: false,
    },
    observaciones:{
      type: String,
      required: false
    }
  },
  {
    timestamps: false,
  },
);

export default mongoose.model("Pantalla", pantallaSchema);
