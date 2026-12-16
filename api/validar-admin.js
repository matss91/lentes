
import verificarAdmin from "./verificar-admin.js";

const DOMINIOS_PERMITIDOS = [
  "https://espacioarte.vercel.app",
  "http://localhost:5173",
];

export default function handler(req, res) {
  const origen = req.headers.origin;

  if (origen && DOMINIOS_PERMITIDOS.includes(origen)) {
    res.setHeader("Access-Control-Allow-Origin", origen);
  }

  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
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

  if (req.method !== "GET") {
    return res.status(405).json({
      ok: false,
      mensaje: "Método no permitido",
    });
  }

  const usuario = verificarAdmin(req, res);

  if (!usuario) return;

  return res.status(200).json({
    ok: true,
    usuario: usuario.usuario,
  });
}
