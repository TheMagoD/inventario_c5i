import mongoose from "mongoose";

const posteSchema = new mongoose.Schema(
  {
    num_serie: {
      type: String,
      required: true,
      unique: true,
    },

    direccion: {
      type: String,
      required: false,
    },

    ubicacion: {
      type: String,
      required: false,
    },
    region: {
      type: String,
      required: false,
    },
    muni: {
      type: String,
      required: false,
    },
    adquisicion: {
      type: String,
      required: false,
    },
    anio_adquisicion:{
        type: Number,
        required: false,
    },
    descripcion:{
        type: String,
        required: false
    },

  },
  {
    timestamps: true,
  },
);

export default mongoose.model("Poste", posteSchema);
