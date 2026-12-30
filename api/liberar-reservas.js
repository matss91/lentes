import clientPromise from "./mongodb.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({
      ok: false,
      mensaje: "Método no permitido"
    });
  }

  const secreto = process.env.CRON_SECRET;

  if (
    !secreto ||
    req.headers.authorization !== `Bearer ${secreto}`
  ) {
    return res.status(401).json({
      ok: false,
      mensaje: "No autorizado"
    });
  }

  let session;

  try {
    const clientMongo = await clientPromise;
    const db = clientMongo.db();

    const reservas = db.collection("reservas");
    const obras = db.collection("obras");

    const ahora = new Date();

    // 1. Buscar reservas pendientes vencidas
    const reservasVencidas = await reservas.find({
      estado: "pendiente",
      reservaHasta: {
        $lte: ahora
      }
    }).toArray();

    let reservasLiberadas = 0;
    let unidadesLiberadas = 0;
    let reservasConError = 0;

    session = clientMongo.startSession();

    // 2. Procesar cada reserva individualmente
    for (const reserva of reservasVencidas) {
      let liberada = false;
      let cantidadUnidades = 0;

      try {
        await session.withTransaction(async () => {
          liberada = false;
          cantidadUnidades = 0;

          // 3. Comprobar que siga pendiente y vencida
          const reservaActual = await reservas.findOne(
            {
              _id: reserva._id,
              estado: "pendiente",
              reservaHasta: {
                $lte: ahora
              }
            },
            { session }
          );

          if (!reservaActual) {
            return;
          }

          // 4. Validar productos
          if (
            !Array.isArray(reservaActual.items) ||
            reservaActual.items.length === 0
          ) {
            throw new Error(
              `Reserva sin productos: ${reservaActual.reservaId}`
            );
          }

          const itemsValidados = reservaActual.items.map(item => ({
            id: Number(item.id),
            cantidad: Number(item.cantidad)
          }));

          const ids = itemsValidados.map(item => item.id);

          if (
            itemsValidados.some(item =>
              !Number.isSafeInteger(item.id) ||
              item.id <= 0 ||
              !Number.isSafeInteger(item.cantidad) ||
              item.cantidad <= 0
            ) ||
            new Set(ids).size !== ids.length
          ) {
            throw new Error(
              `Productos o cantidades inválidas: ${reservaActual.reservaId}`
            );
          }

          // 5. Cambiar el estado de la reserva
          const actualizacionReserva = await reservas.updateOne(
            {
              _id: reservaActual._id,
              estado: "pendiente",
              reservaHasta: {
                $lte: ahora
              }
            },
            {
              $set: {
                estado: "vencida",
                fechaLiberacion: ahora
              }
            },
            { session }
          );

         if (actualizacionReserva.modifiedCount !== 1) {
  throw new Error(
    "No se pudo cambiar el estado de la reserva"
  );
}

          // 6. Liberar unidades reservadas
          // No se modifica el stock físico ni el estado de la obra.
          for (const item of itemsValidados) {
            const resultado = await obras.updateOne(
              {
                id: item.id,
                stock: {
                  $type: "number"
                },
                stockReservado: {
                  $type: "number"
                },
               $expr: {
  $and: [
    { $gte: ["$stock", 0] },
    { $lte: ["$stock", 1000000] },

    { $gte: ["$stockReservado", item.cantidad] },
    { $gte: ["$stockReservado", 0] },
    { $lte: ["$stockReservado", 1000000] },

    { $lte: ["$stockReservado", "$stock"] },

    {
      $eq: [
        "$stock",
        { $trunc: "$stock" }
      ]
    },
    {
      $eq: [
        "$stockReservado",
        { $trunc: "$stockReservado" }
      ]
    }
  ]
}
              },
              {
                $inc: {
                  stockReservado: -item.cantidad
                }
              },
              { session }
            );

            if (resultado.modifiedCount !== 1) {
              throw new Error(
                `No se pudo liberar stock de la obra ${item.id}`
              );
            }

            cantidadUnidades += item.cantidad;
          }

          liberada = true;
        });

        // 7. Contabilizar únicamente si se confirmó la transacción
        if (liberada) {
          reservasLiberadas++;
          unidadesLiberadas += cantidadUnidades;
        }

      } catch (errorReserva) {
        reservasConError++;

        console.error(
          `ERROR LIBERANDO RESERVA ${reserva.reservaId}:`,
          errorReserva
        );
      }
    }

    return res.status(
      reservasConError > 0 ? 207 : 200
    ).json({
      ok: reservasConError === 0,
      mensaje: "Proceso de liberación finalizado",
      fechaProceso: ahora,
      reservasEncontradas: reservasVencidas.length,
      reservasLiberadas,
      unidadesLiberadas,
      reservasConError
    });

  } catch (error) {
    console.error(
      "ERROR GENERAL LIBERANDO RESERVAS:",
      error
    );

    return res.status(500).json({
      ok: false,
      mensaje: "Error procesando reservas vencidas"
    });

  } finally {
    if (session) {
      await session.endSession();
    }
  }
}