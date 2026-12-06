
import clientPromise from "./mongodb.js";

export default async function handler(req, res) {
  // Solo permitir solicitudes GET
  if (req.method !== "GET") {
    return res.status(405).json({
      ok: false,
      mensaje: "Método no permitido",
    });
  }

  // Verificar clave secreta
  const secreto = process.env.CRON_SECRET;

  if (
    !secreto ||
    req.headers.authorization !== `Bearer ${secreto}`
  ) {
    return res.status(401).json({
      ok: false,
      mensaje: "No autorizado",
    });
  }

  try {
    const clientMongo = await clientPromise;
    const db = clientMongo.db();

    const obras = db.collection("obras");
    const ahora = new Date();

    // Buscar y liberar directamente las obras vencidas
    const resultado = await obras.updateMany(
      {
        estado: "reservado",
        reservaHasta: {
          $exists: true,
          $lte: ahora,
        },
        reservaId: {
          $exists: true,
          $ne: null,
        },
      },
      {
        $set: {
          estado: "disponible",
        },
        $unset: {
          reservaId: "",
          reservaHasta: "",
        },
      }
    );

    return res.status(200).json({
      ok: true,
      mensaje: "Proceso de liberación finalizado",
      fechaProceso: ahora,
      obrasEncontradasYLiberadas: resultado.modifiedCount,
    });

  } catch (error) {
    console.error("ERROR LIBERANDO OBRAS:", error);

    return res.status(500).json({
      ok: false,
      mensaje: "Error procesando obras vencidas",
    });
  }
}
