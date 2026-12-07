

import clientPromise from "./mongodb.js";
import verificarAdmin from "./verificar-admin.js";

const DOMINIO_PERMITIDO = "https://espacioarte.vercel.app";

export default async function handler(req, res) {
  // CORS
  const origen = req.headers.origin;

  if (origen === DOMINIO_PERMITIDO || origen === "http://localhost:5173") {
    res.setHeader("Access-Control-Allow-Origin", origen);
  }

  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  try {
    const client = await clientPromise;
    const db = client.db();

    const coleccion = db.collection("obras");
    const contadores = db.collection("contadores");

    // GET: consultar obras públicamente
    if (req.method === "GET") {
      const obras = await coleccion.find({}).sort({ id: 1 }).toArray();

      return res.status(200).json({
        ok: true,
        obras
      });
    }

    // A partir de acá, todas las modificaciones requieren administrador
    const usuario = verificarAdmin(req, res);

    if (!usuario) return;

    // CREAR OBRA
    if (req.method === "POST") {
      const { nombre, precio, descripcion, imagenes } = req.body || {};

      if (
        typeof nombre !== "string" ||
        !nombre.trim() ||
        !Number.isFinite(Number(precio)) ||
        Number(precio) <= 0 ||
        typeof descripcion !== "string" ||
        !Array.isArray(imagenes)
      ) {
        return res.status(400).json({
          ok: false,
          mensaje: "Datos de la obra inválidos"
        });
      }

      const ultimo = await contadores.findOneAndUpdate(
        { _id: "obras" },
        { $inc: { valor: 1 } },
        { upsert: true, returnDocument: "after" }
      );

      const nuevoId = ultimo.value?.valor ?? ultimo.valor;

      const nuevaObra = {
        id: nuevoId,
        nombre: nombre.trim(),
        precio: Number(precio),
        descripcion: descripcion.trim(),
        imagenes,
        estado: "disponible",
        fechaCreacion: new Date()
      };

      await coleccion.insertOne(nuevaObra);

      return res.status(201).json({
        ok: true,
        mensaje: "Obra creada correctamente",
        obra: nuevaObra
      });
    }

    // EDITAR OBRA
    if (req.method === "PUT") {
      const { id, nombre, precio, descripcion, imagenes } = req.body || {};

      if (
        !Number.isInteger(Number(id)) ||
        typeof nombre !== "string" ||
        !nombre.trim() ||
        !Number.isFinite(Number(precio)) ||
        Number(precio) <= 0 ||
        typeof descripcion !== "string" ||
        !Array.isArray(imagenes)
      ) {
        return res.status(400).json({
          ok: false,
          mensaje: "Datos de la obra inválidos"
        });
      }

      const obra = await coleccion.findOne({ id: Number(id) });

      if (!obra) {
        return res.status(404).json({
          ok: false,
          mensaje: "Obra no encontrada"
        });
      }

      const resultado = await coleccion.updateOne(
        { id: Number(id) },
        {
          $set: {
            nombre: nombre.trim(),
            precio: Number(precio),
            descripcion: descripcion.trim(),
            imagenes
          }
        }
      );

      return res.status(200).json({
        ok: true,
        mensaje: "Obra actualizada correctamente",
        modificadas: resultado.modifiedCount
      });
    }

    // ELIMINAR OBRA
    if (req.method === "DELETE") {
      const id = Number(req.query?.id ?? req.body?.id);

      if (!Number.isInteger(id)) {
        return res.status(400).json({
          ok: false,
          mensaje: "ID inválido"
        });
      }

      const obra = await coleccion.findOne({ id });

      if (!obra) {
        return res.status(404).json({
          ok: false,
          mensaje: "Obra no encontrada"
        });
      }

      if (obra.estado === "reservado" || obra.estado === "vendido") {
        return res.status(400).json({
          ok: false,
          mensaje: "No se puede eliminar una obra reservada o vendida"
        });
      }

      await coleccion.deleteOne({ id });

      return res.status(200).json({
        ok: true,
        mensaje: "Obra eliminada correctamente"
      });
    }

    return res.status(405).json({
      ok: false,
      mensaje: "Método no permitido"
    });

  } catch (error) {
    console.error("Error en eliminar-obra:", error);

    return res.status(500).json({
      ok: false,
      mensaje: "Error interno del servidor"
    });
  }
}
