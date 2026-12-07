
import jwt from "jsonwebtoken";

export default function verificarAdmin(req, res) {
  const autorizacion = req.headers.authorization;

  if (!autorizacion || !autorizacion.startsWith("Bearer ")) {
    res.status(401).json({
      ok: false,
      mensaje: "No autorizado",
    });
    return null;
  }

  const token = autorizacion.slice(7);
  const secreto = process.env.JWT_SECRET;

  if (!secreto) {
    res.status(500).json({
      ok: false,
      mensaje: "Error de configuración",
    });
    return null;
  }

  try {
    const usuario = jwt.verify(token, secreto, {
      algorithms: ["HS256"],
    });

    if (usuario.rol !== "admin" || !usuario.usuario) {
      res.status(403).json({
        ok: false,
        mensaje: "Acceso exclusivo para administradores",
      });
      return null;
    }

    return usuario;

  } catch (error) {
    res.status(401).json({
      ok: false,
      mensaje: "Sesión inválida o vencida",
    });
    return null;
  }
}
