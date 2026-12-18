import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import usuarioRoutes from "./routes/usuario.routes.ts";
import authRoutes from "./routes/auth.routes.ts";
import camaraRoutes from "./routes/camara.routes.ts";
import enlaceRoutes from "./routes/enlaces.routes.ts";
import componenteRoutes from "./routes/componentes_pc.routes.ts";
import licenciaRoutes from "./routes/licencias.routes.ts";
import unidadAlmacenamientoRoutes from "./routes/unidad_almacenamiento.routes.ts";
import servidorRoutes from "./routes/servidores.routes.ts";
import categoriaRoutes from "./routes/categoria.routes.ts";
import switchRoutes from "./routes/switch.routes.ts";
import posteRoutes from "./routes/poste.routes.ts";
import salidaRoutes from './routes/salida.routes.ts';
import regionesRoutes from './routes/regiones.routes.ts';
import cpuRoutes from './routes/cpu.routes.ts';
import { connectDB } from "./config/database.ts";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

connectDB();

app.use("/api/usuarios", usuarioRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/camaras", camaraRoutes);
app.use("/api/componentes", componenteRoutes);
app.use("/api/enlaces", enlaceRoutes);
app.use("/api/licencia", licenciaRoutes);
app.use("/api/unidades-almacenamiento", unidadAlmacenamientoRoutes);
app.use("/api/servidors", servidorRoutes);
app.use("/api/cpu", cpuRoutes);
app.use("/api/categorias", categoriaRoutes);
app.use("/api/switches", switchRoutes);
app.use("/api/poste", posteRoutes);
app.use('/api/salidas', salidaRoutes);
app.use("/api/region", regionesRoutes);

app.get("/", (req, res) => {
  res.json({
    mensaje: "API Inventario funcionando",
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Servidor ejecutándose en puerto ${PORT}`);
});