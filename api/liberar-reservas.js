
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
    const reservas = db.collection("reservas");

    const ahora = new Date();

    // Buscar reservas pendientes vencidas
    const reservasVencidas = await reservas
      .find({
        estado: "pendiente",
        reservaHasta: { $lte: ahora },
      })
      .sort({ reservaHasta: 1 })
      .limit(50)
      .toArray();

    let reservasProcesadas = 0;
    let obrasLiberadas = 0;
    let obrasSinCoincidencia = 0;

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
        let procesada = false;
        let cantidadLiberada = 0;
        let cantidadSinCoincidencia = 0;

        await session.withTransaction(async () => {
          // Comprobar nuevamente el estado de la reserva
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

          // Liberar solamente las obras que todavía
          // pertenecen a esta reserva y siguen reservadas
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

          cantidadLiberada = resultadoObras.modifiedCount;

          // Las obras que ya fueron liberadas, vendidas
          // o reservadas por otra operación no se modifican
          cantidadSinCoincidencia =
            ids.length - cantidadLiberada;

          // Marcar la reserva antigua como vencida
          const resultadoReserva = await reservas.updateOne(
            {
              reservaId,
              estado: "reservado",
              reservaHasta: { $lte: ahora },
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
            throw new Error(
              "No se pudo actualizar el estado de la reserva"
            );
          }

          procesada = true;
        });

        if (procesada) {
          reservasProcesadas++;
          obrasLiberadas += cantidadLiberada;
          obrasSinCoincidencia += cantidadSinCoincidencia;
        }
      } catch (error) {
        console.error(
          "Error procesando reserva:",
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
      reservasProcesadas,
      obrasLiberadas,
      obrasSinCoincidencia,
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

