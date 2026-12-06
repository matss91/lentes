
import clientPromise from "./mongodb.js";

export default async function handler(req, res) {
  // Solo permitir solicitudes GET
  if (req.method !== "GET") {
    return res.status(405).json({
      ok: false,
      mensaje: "Método no permitido",
    });
  }

  // Proteger el endpoint con una clave secreta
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
    const reservas = db.collection("reservas");

    const ahora = new Date();

    // Buscar reservas pendientes cuyo plazo ya venció
    const reservasVencidas = await reservas
      .find({
        estado: "pendiente",
        reservaHasta: { $lte: ahora },
      })
      .sort({ reservaHasta: 1 })
      .limit(50)
      .toArray();

    let liberadas = 0;
    const errores = [];

    for (const reservaEncontrada of reservasVencidas) {
      const reservaId = reservaEncontrada.reservaId;

      if (
        !reservaId ||
        !Array.isArray(reservaEncontrada.obraIds) ||
        reservaEncontrada.obraIds.length === 0 ||
        new Set(reservaEncontrada.obraIds).size !==
          reservaEncontrada.obraIds.length
      ) {
        errores.push({
          reservaId: reservaId || "sin identificador",
          motivo: "Reserva con datos inválidos",
        });
        continue;
      }

      const session = clientMongo.startSession();

      try {
        let reservaLiberada = false;

        await session.withTransaction(async () => {
          // Volver a comprobar que la reserva siga pendiente
          const reservaActual = await reservas.findOne(
            {
              reservaId,
              estado: "pendiente",
              reservaHasta: { $lte: ahora },
            },
            { session }
          );

          // Si el webhook ya la procesó, no hacer nada
          if (!reservaActual) {
            return;
          }

          const ids = reservaActual.obraIds;

          if (
            !Array.isArray(ids) ||
            ids.length === 0 ||
            new Set(ids).size !== ids.length
          ) {
            throw new Error("Lista de obras inválida");
          }

          // Liberar únicamente las obras de ESTA reserva
          const resultadoObras = await obras.updateMany(
            {
              id: { $in: ids },
              reservaId,
              estado: "reservado",
              reservaHasta: { $lte: ahora },
            },
            {
              $set: {
                estado: "disponible",
              },
              $unset: {
                reservaId: "",
                reservaHasta: "",
              },
            },
            { session }
          );

          // No marcar la reserva como vencida si falta alguna obra
          if (resultadoObras.modifiedCount !== ids.length) {
            throw new Error(
              "No coinciden todas las obras reservadas. Requiere revisión."
            );
          }

          // Marcar la reserva como vencida
          const resultadoReserva = await reservas.updateOne(
            {
              reservaId,
              estado: "pendiente",
            },
            {
              $set: {
                estado: "vencida",
                fechaVencimiento: ahora,
              },
            },
            { session }
          );

          if (resultadoReserva.modifiedCount !== 1) {
            throw new Error("No se pudo actualizar la reserva");
          }

          reservaLiberada = true;
        });

        if (reservaLiberada) {
          liberadas++;
        }
      } catch (error) {
        console.error(
          "Error liberando reserva:",
          reservaId,
          error
        );

        errores.push({
          reservaId,
          motivo: error.message,
        });
      } finally {
        await session.endSession();
      }
    }

    return res.status(200).json({
      ok: true,
      mensaje: "Proceso de liberación finalizado",
      reservasEncontradas: reservasVencidas.length,
      reservasLiberadas: liberadas,
      errores,
    });
  } catch (error) {
    console.error("ERROR LIBERANDO RESERVAS:", error);

    return res.status(500).json({
      ok: false,
      mensaje: "Error procesando reservas vencidas",
    });
  }
}
