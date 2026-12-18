import type { Request, Response } from "express";
import Usuario from "../models/usuario.ts";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

// Registrar usuario
export const registrar = async (req: Request, res: Response) => {
  try {
    const { nombre, user_name, password, rol } = req.body;

    const existeUsuario = await Usuario.findOne({ user_name });

    if (existeUsuario) {
      return res.status(400).json({
        mensaje: "El nombre de usuario ya está registrado",
      });
    }

    const passwordEncriptada = await bcrypt.hash(password, 10);

    const usuario = new Usuario({
      nombre,
      user_name,
      password: passwordEncriptada,
      rol,
    });

    await usuario.save();

    res.status(201).json({
      mensaje: "Usuario registrado con éxito",
    });
  } catch (error) {
    console.error("Error en registrar:", error);
    res.status(500).json({
      mensaje: "Error al registrar el usuario",
    });
  }
};

// Login Real
export const login = async (req: Request, res: Response) => {
  try {
    const { username, password } = req.body;

    // Buscar al usuario por su user_name en MongoDB
    const usuario = await Usuario.findOne({ user_name: username });
    
    if (!usuario) {
      return res.status(400).json({
        mensaje: "Credenciales incorrectas",
      });
    }

    // Comparar contraseña plana con el hash guardado
    const passwordCorrecta = await bcrypt.compare(password, usuario.password);

    if (!passwordCorrecta) {
      return res.status(400).json({
        mensaje: "Credenciales incorrectas",
      });
    }

    // Generar Token JWT de 8 horas con id y rol
    const token = jwt.sign(
      {
        id: usuario._id,
        rol: usuario.rol,
      },
      process.env.JWT_SECRET || "c5i_secreto_jwt_key",
      {
        expiresIn: "8h",
      }
    );

    // Responder con el Token y la información del usuario
    res.json({
      token,
      usuario: {
        id: usuario._id,
        username: usuario.user_name,
        name: usuario.nombre,
        rol: usuario.rol,
      },
    });
  } catch (error) {
    console.error("Error en login:", error);
    res.status(500).json({
      mensaje: "Error al iniciar sesión",
    });
  }
};