
import clientPromise from "./mongodb.js";
import jwt from "jsonwebtoken";

// DOMINIOS AUTORIZADOS
const DOMINIOS_PERMITIDOS = [
  "https://espacioarte.vercel.app",
  "http://localhost:5173",
];

// VERIFICAR TOKEN DE ADMINISTRADOR
function verificarToken(req) {
  const auth = req.headers.authorization;

  if (!auth || !auth.startsWith("Bearer ")) {
    return null;
  }

  try {
    if (!process.env.JWT_SECRET) return null;

    const usuario = jwt.verify(
      auth.slice(7),
      process.env.JWT_SECRET,
      { algorithms: ["HS256"] }
    );

    return usuario;
  } catch {
    return null;
  }
}

// VALIDAR ID
function validarId(id) {
  return (
    (typeof id === "number" || typeof id === "string") &&
    String(id).trim() !== "" &&
    Number.isSafeInteger(Number(id)) &&
    Number(id) > 0
  );
}

// VALIDAR PRECIO
function validarPrecio(precio) {
  return (
    typeof precio === "number" &&
    Number.isFinite(precio) &&
    precio >= 0 &&
    precio <= 1000000000
  );
}

// VALIDAR IMÁGENES
function validarImagenes(imagenes, permitirVacio = false) {
  if (!Array.isArray(imagenes)) return false;

  if (!permitirVacio && imagenes.length === 0) {
    return false;
  }

  if (imagenes.length > 4) return false;

  return imagenes.every((url) => {
    if (typeof url !== "string" || !url.trim()) {
      return false;
    }

    try {
      const direccion = new URL(url.trim());

      return (
        direccion.protocol === "https:" &&
        (
          direccion.hostname === "vercel-storage.com" ||
          direccion.hostname.endsWith(
            ".blob.vercel-storage.com"
          )
        )
      );
    } catch {
      return false;
    }
  });
}

// OBTENER NUEVO ID SEGURO

async function obtenerNuevoId(coleccion, contadores) {
  const ultimaObra = await coleccion
    .find({})
    .sort({ id: -1 })
    .limit(1)
    .toArray();

  const ultimoId = ultimaObra.length
    ? Number(ultimaObra[0].id)
    : 0;

  try {
    await contadores.updateOne(
      { _id: "contador_obras" },
      {
        $setOnInsert: {
          secuencia: 7,
        },
      },
      { upsert: true }
    );
  } catch (error) {
    if (error.code !== 11000) throw error;
  }

  await contadores.updateOne(
    { _id: "contador_obras" },
    {
      $max: {
        secuencia: Math.max(7, ultimoId),
      },
    }
  );

  const resultado = await contadores.findOneAndUpdate(
    { _id: "contador_obras" },
    {
      $inc: {
        secuencia: 1,
      },
    },
    {
      returnDocument: "after",
    }
  );

  if (
    !resultado ||
    !Number.isSafeInteger(resultado.secuencia)
  ) {
    throw new Error("No se pudo generar el ID");
  }

  return resultado.secuencia;
}


export default async function handler(req, res) {
  const origen = req.headers.origin;

  // CORS
  if (origen && DOMINIOS_PERMITIDOS.includes(origen)) {
    res.setHeader(
      "Access-Control-Allow-Origin",
      origen
    );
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
    if (origen && !DOMINIOS_PERMITIDOS.includes(origen)) {
      return res.status(403).end();
    }

    return res.status(204).end();
  }

  if (!["GET", "POST", "PUT", "DELETE"].includes(req.method)) {
    return res.status(405).json({
      ok: false,
      mensaje: "Método no permitido",
    });
  }

  try {
    const client = await clientPromise;
    const db = client.db();

    const coleccion = db.collection("obras");
    const contadores = db.collection("contadores");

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
      } = req.body || {};

      if (
        typeof nombre !== "string" ||
        !nombre.trim() ||
        nombre.trim().length > 150 ||
        !validarPrecio(precio) ||
        typeof descripcion !== "string" ||
        !descripcion.trim() ||
        descripcion.length > 5000 ||
        !validarImagenes(imagenes)
      ) {
        return res.status(400).json({
          ok: false,
          mensaje: "Los datos de la obra no son válidos",
        });
      }

      const nuevoId = await obtenerNuevoId(
        coleccion,
        contadores
      );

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
 
    // PUT: EDITAR OBRA
    if (req.method === "PUT") {
      const {
        id,
        nombre,
        precio,
        descripcion,
        imagenes,
      } = req.body || {};

      if (
        !validarId(id) ||
        typeof nombre !== "string" ||
        !nombre.trim() ||
        nombre.trim().length > 150 ||
        !validarPrecio(precio) ||
        typeof descripcion !== "string" ||
        !descripcion.trim() ||
        descripcion.length > 5000 ||
        !validarImagenes(imagenes, true)
      ) {
        return res.status(400).json({
          ok: false,
          mensaje: "Los datos de la obra no son válidos",
        });
      }

      const obraId = Number(id);

      // 1. Intentar editar una obra disponible
      const resultadoDisponible = await coleccion.updateOne(
        {
          id: obraId,
          estado: "disponible",
        },
        {
          $set: {
            nombre: nombre.trim(),
            precio,
            descripcion: descripcion.trim(),
            imagenes: imagenes.map((url) => url.trim()),
          },
        }
      );

      // 2. Si no está disponible, permitir solo datos descriptivos
      if (!resultadoDisponible.matchedCount) {
        const resultadoProtegido = await coleccion.updateOne(
          {
            id: obraId,
            estado: {
              $in: ["reservado", "vendido"],
            },
          },
          {
            $set: {
              nombre: nombre.trim(),
              descripcion: descripcion.trim(),
              imagenes: imagenes.map((url) => url.trim()),
            },
          }
        );

        if (!resultadoProtegido.matchedCount) {
          const existe = await coleccion.findOne({
            id: obraId,
          });

          if (!existe) {
            return res.status(404).json({
              ok: false,
              mensaje: "Obra no encontrada",
            });
          }

          return res.status(409).json({
            ok: false,
            mensaje: "No se puede modificar esta obra por su estado actual",
          });
        }
      }

      const obraActualizada = await coleccion.findOne({
        id: obraId,
      });

      return res.status(200).json({
        ok: true,
        mensaje: "Obra actualizada correctamente",
        producto: obraActualizada,
      });
    }


    // DELETE: ELIMINAR OBRA
    if (req.method === "DELETE") {
      const { id } = req.body || {};

      if (!validarId(id)) {
        return res.status(400).json({
          ok: false,
          mensaje: "ID inválido",
        });
      }

      // Eliminar únicamente si no está reservada ni vendida
      const resultado = await coleccion.deleteOne({
        id: Number(id),
        estado: {
          $nin: ["reservado", "vendido"],
        },
      });

      if (!resultado.deletedCount) {
        const existe = await coleccion.findOne({
          id: Number(id),
        });

        if (!existe) {
          return res.status(404).json({
            ok: false,
            mensaje: "Obra no encontrada",
          });
        }

        return res.status(409).json({
          ok: false,
          mensaje: "No se puede eliminar una obra reservada o vendida",
        });
      }

      return res.status(200).json({
        ok: true,
        mensaje: "Obra eliminada correctamente",
      });
    }

  } catch (error) {
    console.error("ERROR EN API OBRAS:", error);

    return res.status(500).json({
      ok: false,
      mensaje: "Error trabajando con MongoDB",
    });
  }
}
