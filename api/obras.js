
import clientPromise from "./mongodb.js";
import jwt from "jsonwebtoken";

// Verificar sesión de administrador
function verificarToken(req) {
  const auth = req.headers.authorization;

  if (!auth || !auth.startsWith("Bearer ")) {
    return null;
  }

  try {
    return jwt.verify(
      auth.split(" ")[1],
      process.env.JWT_SECRET
    );
  } catch {
    return null;
  }
}

export default async function handler(req, res) {
  const origen = req.headers.origin;

  if (
    origen &&
    /^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(origen)
  ) {
    res.setHeader("Access-Control-Allow-Origin", origen);
  }

  res.setHeader("Vary", "Origin");
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, DELETE, OPTIONS"
  );
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization"
  );

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  try {
    const client = await clientPromise;
    const db = client.db();
    const coleccion = db.collection("obras");

    // GET: CARGAR OBRAS
    if (req.method === "GET") {
      const obras = await coleccion
        .find({})
        .sort({ id: 1 })
        .toArray();

      return res.status(200).json({
        ok: true,
        total: obras.length,
        obras,
      });
    }

    // AUTENTICACIÓN PARA MODIFICACIONES
    const usuario = verificarToken(req);

    if (!usuario || usuario.rol !== "admin") {
      return res.status(401).json({
        ok: false,
        mensaje: "No autorizado",
      });
    }

    // POST: AGREGAR OBRA
    if (req.method === "POST") {
      const {
        nombre,
        precio,
        descripcion,
        imagenes,
      } = req.body;

      if (
        typeof nombre !== "string" ||
        !nombre.trim() ||
        typeof precio !== "number" ||
        !Number.isFinite(precio) ||
        precio < 0 ||
        typeof descripcion !== "string" ||
        !descripcion.trim() ||
        !Array.isArray(imagenes) ||
        imagenes.length === 0 ||
        imagenes.length > 4 ||
        !imagenes.every(
          (url) => typeof url === "string" && url.trim()
        )
      ) {
        return res.status(400).json({
          ok: false,
          mensaje: "Los datos de la obra no son válidos",
        });
      }

      const ultimaObra = await coleccion
        .find({})
        .sort({ id: -1 })
        .limit(1)
        .toArray();

      const nuevoId = ultimaObra.length
        ? Number(ultimaObra[0].id) + 1
        : 1;

      const nuevaObra = {
        id: nuevoId,
        nombre: nombre.trim(),
        precio,
        descripcion: descripcion.trim(),
        imagenes: imagenes.map((url) => url.trim()),
        estado: "disponible",
        fechaCreacion: new Date(),
      };

      await coleccion.insertOne(nuevaObra);

      return res.status(201).json({
        ok: true,
        mensaje: "Obra agregada correctamente",
        producto: nuevaObra,
      });
    }

    // PUT: EDITAR OBRA
    if (req.method === "PUT") {
      const {
        id,
        nombre,
        precio,
        descripcion,
        imagenes,
      } = req.body;

      if (
        id === undefined ||
        typeof nombre !== "string" ||
        !nombre.trim() ||
        !Number.isFinite(Number(precio)) ||
        Number(precio) < 0 ||
        typeof descripcion !== "string" ||
        !descripcion.trim() ||
        !Array.isArray(imagenes) ||
        imagenes.length > 4 ||
        !imagenes.every(
          (url) => typeof url === "string" && url.trim()
        )
      ) {
        return res.status(400).json({
          ok: false,
          mensaje: "Los datos de la obra no son válidos",
        });
      }

      const resultado = await coleccion.updateOne(
        { id: Number(id) },
        {
          $set: {
            nombre: nombre.trim(),
            precio: Number(precio),
            descripcion: descripcion.trim(),
            imagenes: imagenes.map((url) => url.trim()),
          },
        }
      );

      if (!resultado.matchedCount) {
        return res.status(404).json({
          ok: false,
          mensaje: "Obra no encontrada",
        });
      }

      const obraActualizada = await coleccion.findOne({
        id: Number(id),
      });

      return res.status(200).json({
        ok: true,
        mensaje: "Obra actualizada correctamente",
        producto: obraActualizada,
      });
    }

    // DELETE: ELIMINAR OBRA
    if (req.method === "DELETE") {
      const { id } = req.body;

      if (id === undefined || !Number.isFinite(Number(id))) {
        return res.status(400).json({
          ok: false,
          mensaje: "ID inválido",
        });
      }

      const resultado = await coleccion.deleteOne({
        id: Number(id),
      });

      if (!resultado.deletedCount) {
        return res.status(404).json({
          ok: false,
          mensaje: "Obra no encontrada",
        });
      }

      return res.status(200).json({
        ok: true,
        mensaje: "Obra eliminada correctamente",
      });
    }

    return res.status(405).json({
      ok: false,
      mensaje: "Método no permitido",
    });

  } catch (error) {
    console.error("ERROR EN API OBRAS:", error);

    return res.status(500).json({
      ok: false,
      mensaje: "Error trabajando con MongoDB",
      error: error.message,
    });
  }
}
