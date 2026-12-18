import mongoose from "mongoose";
import UnidadAlmacenamiento from "../models/unidad_almacenamiento.ts";

export const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI!);
        console.log("MongoDB conectado");
    } catch (error) {
        console.error("Error conectando MongoDB:", error);
        process.exit(1);
    }

    // El índice único de los stacks de almacenamiento ahora incluye marca y
    // modelo: syncIndexes crea el nuevo y elimina el anterior (que impediría
    // registrar dos marcas distintas con el mismo tipo/capacidad/área/etc.).
    try {
        await UnidadAlmacenamiento.syncIndexes();
    } catch (error) {
        console.error("Error sincronizando índices de unidades de almacenamiento:", error);
    }
};
