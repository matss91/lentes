
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { get } from "@vercel/blob";

const DOMINIO_PERMITIDO = "https://espacioarte.vercel.app";

export default async function handler(req, res) {
  // CORS
  const origen = req.headers.origin;

  if (origen === DOMINIO_PERMITIDO || origen === "http://localhost:5173") {
    res.setHeader("Access-Control-Allow-Origin", origen);
  }

  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type"
  );

  if (req.method === "OPTIONS") {
    if (
      origen &&
      origen !== DOMINIO_PERMITIDO &&
      origen !== "http://localhost:5173"
    ) {
      return res.status(403).end();
    }

    return res.status(204).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({
      ok: false,
      mensaje: "Método no permitido",
    });
  }

  try {
    const { usuario, password } = req.body || {};

    // Validar datos
    if (
      typeof usuario !== "string" ||
      typeof password !== "string" ||
      !usuario.trim() ||
      !password ||
      usuario.length > 100 ||
      password.length > 200
    ) {
      return res.status(400).json({
        ok: false,
        mensaje: "Datos de acceso inválidos",
      });
    }

    const jwtSecret = process.env.JWT_SECRET;
    const blobToken = process.env.BLOB_READ_WRITE_TOKEN;

    if (!jwtSecret || !blobToken) {
      console.error("Falta configurar una variable de entorno");

      return res.status(500).json({
        ok: false,
        mensaje: "Error de configuración del servidor",
      });
    }

    // Leer administradores
    const resultado = await get("usuarios/usuarios.json", {
      access: "private",
      token: blobToken,
    });

    if (!resultado?.stream) {
      throw new Error("No se pudo leer el archivo de usuarios");
    }

    const texto = await new Response(resultado.stream).text();
    const administradores = JSON.parse(texto);

    if (!Array.isArray(administradores)) {
      throw new Error("Formato de usuarios inválido");
    }

    const administrador = administradores.find(
      (admin) =>
        admin &&
        typeof admin.usuario === "string" &&
        admin.usuario === usuario.trim()
    );

    if (
      !administrador ||
      typeof administrador.passwordHash !== "string"
    ) {
      return res.status(401).json({
        ok: false,
        mensaje: "Usuario o contraseña incorrectos",
      });
    }

    // Comprobar contraseña
    const passwordCorrecta = await bcrypt.compare(
      password,
      administrador.passwordHash
    );

    if (!passwordCorrecta) {
      return res.status(401).json({
        ok: false,
        mensaje: "Usuario o contraseña incorrectos",
      });
    }

    // Generar JWT
    const token = jwt.sign(
      {
        rol: "admin",
        usuario: administrador.usuario,
      },
      jwtSecret,
      {
        algorithm: "HS256",
        expiresIn: "2h",
      }
    );

    return res.status(200).json({
      ok: true,
      token,
    });

  } catch (error) {
    console.error("ERROR EN LOGIN:", error);

    return res.status(500).json({
      ok: false,
      mensaje: "No se pudo procesar el inicio de sesión",
    });
  }
}
