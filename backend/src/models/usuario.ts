import mongoose from "mongoose";

const usuarioSchema = new mongoose.Schema(
  {
    nombre: {
      type: String,
      required: true,
    },

    user_name: {
      type: String,
      required: true,
      unique: true,
    },

    password: {
      type: String,
      required: true,
    },

    rol: {
      type: String,
      default: "usuario",
    },
  },
  {
    timestamps: true,
  },
);

export default mongoose.model("Usuario", usuarioSchema);
