import mongoose from "mongoose";

const regionOaxacaSchema = new mongoose.Schema(
  {
    nombre: {
      type: String,
      required: true,
      unique: true,
    },
    municipios: {
      type: [String],
      required: true,
    },
  },
  {
    timestamps: true,
    collection: "regiones_oaxaca", // Opcional: define el nombre exacto de tu colección en MongoDB
  }
);

export default mongoose.model("RegionOaxaca", regionOaxacaSchema);