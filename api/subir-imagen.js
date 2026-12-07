
import { put } from "@vercel/blob";
import verificarAdmin from "./verificar-admin.js";
import { randomUUID } from "node:crypto";

const DOMINIOS_PERMITIDOS = [
  "https://espacioarte.vercel.app",
  "http://localhost:5173",
];

export default async function handler(req, res) {
  // CORS
  const origen = req.headers.origin;

  if (origen && DOMINIOS_PERMITIDOS.includes(origen)) {
    res.setHeader("Access-Control-Allow-Origin", origen);
  }

  res.setHeader("Vary", "Origin");

  res.setHeader(
    "Access-Control-Allow-Methods",
    "POST, OPTIONS"
  );

  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization"
  );

  if (req.method === "OPTIONS") {
    if (origen && !DOMINIOS_PERMITIDOS.includes(origen)) {
      return res.status(403).end();
    }

    return res.status(204).end();
  }

  if (origen && !DOMINIOS_PERMITIDOS.includes(origen)) {
    return res.status(403).json({
      ok: false,
      mensaje: "Origen no autorizado",
    });
  }

  if (req.method !== "POST") {
    return res.status(405).json({
      ok: false,
      mensaje: "Método no permitido",
    });
  }

  try {
    // AUTENTICACIÓN CENTRALIZADA
    const usuario = verificarAdmin(req, res);

    if (!usuario) return;

    // DATOS
    const { imagen, nombreArchivo } = req.body || {};

    if (
      typeof imagen !== "string" ||
      typeof nombreArchivo !== "string" ||
      !nombreArchivo.trim()
    ) {
      return res.status(400).json({
        ok: false,
        mensaje: "Datos de imagen inválidos",
      });
    }

    // VALIDAR FORMATO Y TAMAÑO
    if (imagen.length > 7 * 1024 * 1024) {
      return res.status(413).json({
        ok: false,
        mensaje: "La imagen supera el tamaño permitido",
      });
    }

    const coincidencia = imagen.match(
      /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/
    );

    if (!coincidencia) {
      return res.status(400).json({
        ok: false,
        mensaje: "Formato de imagen inválido",
      });
    }

    const tipoImagen = coincidencia[1];
    const contenidoBase64 = coincidencia[2];

    const extensiones = {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
    };

    const buffer = Buffer.from(
      contenidoBase64,
      "base64"
    );

    if (
      buffer.length === 0 ||
      buffer.length > 5 * 1024 * 1024
    ) {
      return res.status(413).json({
        ok: false,
        mensaje: "La imagen debe pesar como máximo 5 MB",
      });
    }

    // COMPROBAR TOKEN DE VERCEL BLOB
    const blobToken = process.env.BLOB_READ_WRITE_TOKEN;

    if (!blobToken) {
      return res.status(500).json({
        ok: false,
        mensaje: "Falta configurar Vercel Blob",
      });
    }

    // NOMBRE ÚNICO
    const nombreUnico =
      `productos/imagenes/${randomUUID()}.${extensiones[tipoImagen]}`;

    // SUBIR IMAGEN PRIVADA
    const blob = await put(
      nombreUnico,
      buffer,
      {
        access: "private",
        contentType: tipoImagen,
        token: blobToken,
      }
    );

    return res.status(200).json({
      ok: true,
      mensaje: "Imagen subida correctamente",
      url: blob.url,
    });

  } catch (error) {
    console.error("ERROR SUBIENDO IMAGEN:", error);

    return res.status(500).json({
      ok: false,
      mensaje: "Error al subir la imagen",
    });
  }
}
