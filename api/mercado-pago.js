import express from "express";
import cors from "cors";
import "dotenv/config";
import verificarAdmin from "./verificar-admin.js";
import { randomUUID } from "node:crypto";

import {
  MercadoPagoConfig,
  Preference,
  WebhookSignatureValidator,
  InvalidWebhookSignatureError,
   Payment
} from "mercadopago";
import { get } from "@vercel/blob";
import clientPromise from "./mongodb.js";
const app = express();

const client = new MercadoPagoConfig({
  accessToken: process.env.MP_ACCESS_TOKEN,
});

const dominiosPermitidos = [
  "https://espacioarte.vercel.app",
  "https://lentes-mocha.vercel.app",
];

app.use(
  cors({
    origin: function (origin, callback) {
      // Permitir solicitudes sin Origin (por ejemplo, servidor a servidor)
      if (!origin) {
        return callback(null, true);
      }

      // Dominios de producción
      if (dominiosPermitidos.includes(origin)) {
        return callback(null, true);
      }

      // Deployments Preview de tu equipo de Vercel
      const esPreviewVercel =
        /^https:\/\/[a-z0-9-]+-matss91s-projects\.vercel\.app$/.test(origin);

      if (esPreviewVercel) {
        return callback(null, true);
      }

      return callback(new Error("Origen no permitido por CORS"));
    },
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json());


function calcularCostoEnvio({ peso, alto, ancho, largo }) {
  const volumen = alto * ancho * largo;

  let precio = 5000;

  if (peso > 1) {
    precio += (peso - 1) * 1500;
  }

  if (volumen > 10000) {
    precio += 2000;
  }

  return Math.round(precio);
}

app.get("/api/estado", (req, res) => {
  res.json({
    ok: true,
    mensaje: "Backend de Correo Argentino funcionando",
  });
});


app.get("/api/probar-blob", async (req, res) => {
  try {
    const archivo = await get("productos/productos.json", {
      access: "private",
    });

    if (!archivo || !archivo.stream) {
      return res.status(404).json({
        ok: false,
        mensaje: "No se encontró productos.json",
      });
    }

    const contenido = await new Response(archivo.stream).text();
    const productos = JSON.parse(contenido);

    if (!Array.isArray(productos)) {
      throw new Error("El archivo no contiene una lista de productos");
    }

    res.json({
      ok: true,
      mensaje: "Conexión con Blob correcta",
      cantidadProductos: productos.length,
    });
  } catch (error) {
    console.error("Error leyendo Blob:", error);

    res.status(500).json({
      ok: false,
      mensaje: "No se pudo leer productos.json",
      error: error.message,
    });
  }
});


// Prueba de funcionamiento del endpoint
app.get("/api/webhook-mercadopago", (req, res) => {
  res.json({
    ok: true,
    mensaje: "Endpoint de Mercado Pago funcionando",
  });
});

// Recepción y validación de notificaciones


// Recepción y procesamiento de notificaciones de Mercado Pago


app.post("/api/webhook-mercadopago", async (req, res) => {
  let session;

  try {
    const secret = process.env.MP_WEBHOOK_SECRET;
    const collectorId = process.env.MP_COLLECTOR_ID;

    if (!secret || !collectorId) {
      console.error("Falta configurar MP_WEBHOOK_SECRET o MP_COLLECTOR_ID");
      return res.status(500).json({
        ok: false,
        mensaje: "Configuración incompleta"
      });
    }

    const dataId = req.query["data.id"];

    if (!dataId || typeof dataId !== "string") {
      return res.status(400).json({
        ok: false,
        mensaje: "Falta el ID del pago"
      });
    }

    // 1. Verificar firma de Mercado Pago
    try {
      WebhookSignatureValidator.validate({
        xSignature: req.headers["x-signature"],
        xRequestId: req.headers["x-request-id"],
        dataId,
        secret
      });
    } catch (error) {
      if (error instanceof InvalidWebhookSignatureError) {
        return res.status(401).json({
          ok: false,
          mensaje: "Firma inválida"
        });
      }
      throw error;
    }

    const tipo = req.body?.type || req.query.type || req.query.topic;

    if (tipo && tipo !== "payment") {
      return res.status(200).json({
        ok: true,
        mensaje: "Notificación ignorada"
      });
    }

    // 2. Consultar el pago directamente en Mercado Pago
    const paymentApi = new Payment(client);

    const pago = await paymentApi.get({
      id: dataId
    });

    if (String(pago.id) !== String(dataId)) {
      return res.status(400).json({
        ok: false,
        mensaje: "Identificador de pago incorrecto"
      });
    }

    if (pago.status !== "approved") {
      return res.status(200).json({
        ok: true,
        mensaje: "El pago todavía no está aprobado",
        estado: pago.status
      });
    }

    // 3. Verificar cuenta receptora
    if (String(pago.collector_id) !== String(collectorId)) {
      console.error("Cuenta receptora incorrecta");

      return res.status(200).json({
        ok: false,
        mensaje: "Cuenta receptora incorrecta"
      });
    }

    // 4. Verificar moneda
    if (pago.currency_id !== "ARS") {
      console.error("Moneda incorrecta");

      return res.status(200).json({
        ok: false,
        mensaje: "Moneda incorrecta"
      });
    }

    const reservaId = pago.external_reference;

    if (!reservaId) {
      return res.status(200).json({
        ok: false,
        mensaje: "El pago no tiene reserva asociada"
      });
    }

    // 5. Conectar con MongoDB
    const clientMongo = await clientPromise;
    const db = clientMongo.db();

    const obras = db.collection("obras");
    const reservas = db.collection("reservas");

    // 6. Iniciar transacción
    session = clientMongo.startSession();

    let resultadoFinal = "sin_procesar";

    await session.withTransaction(async () => {

      const reserva = await reservas.findOne(
        { reservaId },
        { session }
      );

      if (!reserva) {
        resultadoFinal = "reserva_inexistente";
        return;
      }

      // Evitar procesar dos veces el mismo pago
      if (reserva.estado === "vendido") {
        resultadoFinal =
          String(reserva.pagoId) === String(pago.id)
            ? "ya_procesado"
            : "reserva_ya_pagada";
        return;
      }

      if (reserva.estado !== "pendiente") {
        resultadoFinal = "reserva_no_pendiente";
        return;
      }

      // Verificar importe
      const importeEsperado = Number(reserva.total);
      const importePagado = Number(pago.transaction_amount);

      if (
        !Number.isFinite(importeEsperado) ||
        !Number.isFinite(importePagado) ||
        Math.abs(importeEsperado - importePagado) > 0.001
      ) {
        await reservas.updateOne(
          {
            reservaId,
            estado: "pendiente"
          },
          {
            $set: {
              estado: "pago_inconsistente",
              pagoId: String(pago.id),
              fechaRevision: new Date()
            }
          },
          { session }
        );

        resultadoFinal = "importe_incorrecto";
        return;
      }

      // Verificar que la reserva no haya vencido
      const ahora = new Date();

      if (new Date(reserva.reservaHasta) <= ahora) {
        await reservas.updateOne(
          {
            reservaId,
            estado: "pendiente"
          },
          {
            $set: {
              estado: "pago_aprobado_revision",
              pagoId: String(pago.id),
              fechaRevision: ahora
            }
          },
          { session }
        );

        resultadoFinal = "reserva_vencida";
        return;
      }

      // Verificar estructura de la reserva
      if (
        !Array.isArray(reserva.obraIds) ||
        reserva.obraIds.length === 0 ||
        new Set(reserva.obraIds).size !== reserva.obraIds.length
      ) {
        resultadoFinal = "reserva_invalida";
        return;
      }

      // Verificar que todas las obras estén reservadas
      const obrasCoincidentes = await obras.countDocuments(
        {
          id: { $in: reserva.obraIds },
          reservaId,
          estado: "reservado",
          reservaHasta: { $gt: ahora }
        },
        { session }
      );

      if (obrasCoincidentes !== reserva.obraIds.length) {
        await reservas.updateOne(
          {
            reservaId,
            estado: "pendiente"
          },
          {
            $set: {
              estado: "pago_aprobado_revision",
              pagoId: String(pago.id),
              fechaRevision: ahora
            }
          },
          { session }
        );

        resultadoFinal = "obras_no_disponibles";
        return;
      }

      // 7. Actualizar todas las obras dentro de la transacción
      const actualizacionObras = await obras.updateMany(
        {
          id: { $in: reserva.obraIds },
          reservaId,
          estado: "reservado",
          reservaHasta: { $gt: ahora }
        },
        {
          $set: {
            estado: "vendido",
            fechaVenta: ahora,
            pagoId: String(pago.id)
          },
          $unset: {
            reservaHasta: ""
          }
        },
        { session }
      );

      if (actualizacionObras.modifiedCount !== reserva.obraIds.length) {
        // Provocar rollback de toda la transacción
        throw new Error("No se pudieron actualizar todas las obras");
      }

      // 8. Marcar reserva como vendida dentro de la misma transacción
      const actualizacionReserva = await reservas.updateOne(
        {
          reservaId,
          estado: "pendiente"
        },
        {
          $set: {
            estado: "vendido",
            pagoId: String(pago.id),
            fechaVenta: ahora
          }
        },
        { session }
      );

      if (actualizacionReserva.modifiedCount !== 1) {
        throw new Error("No se pudo confirmar la reserva");
      }

      resultadoFinal = "venta_completada";
    });

    // 9. Responder según el resultado
    if (resultadoFinal === "venta_completada") {
      console.log("Venta confirmada:", reservaId);

      return res.status(200).json({
        ok: true,
        mensaje: "Pago aprobado y todas las obras vendidas"
      });
    }

    if (resultadoFinal === "ya_procesado") {
      return res.status(200).json({
        ok: true,
        mensaje: "Este pago ya fue procesado"
      });
    }

    if (resultadoFinal === "importe_incorrecto") {
      return res.status(200).json({
        ok: false,
        mensaje: "Importe incorrecto. Requiere revisión"
      });
    }

    if (resultadoFinal === "reserva_vencida") {
      return res.status(200).json({
        ok: false,
        mensaje: "Reserva vencida. Requiere revisión"
      });
    }

    if (resultadoFinal === "obras_no_disponibles") {
      return res.status(200).json({
        ok: false,
        mensaje: "Obras no disponibles. Requiere revisión"
      });
    }

    if (resultadoFinal === "reserva_inexistente") {
      return res.status(200).json({
        ok: false,
        mensaje: "Reserva inexistente"
      });
    }

    return res.status(200).json({
      ok: false,
      mensaje: "No se pudo procesar la reserva",
      motivo: resultadoFinal
    });

  } catch (error) {
    console.error("ERROR EN WEBHOOK:", error);

    return res.status(500).json({
      ok: false,
      mensaje: "Error procesando notificación"
    });

  } finally {
    if (session) {
      await session.endSession();
    }
  }
});



app.post("/api/cotizar-envio", (req, res) => {
  const {
    codigoPostal,
    peso,
    alto,
    ancho,
    largo,
  } = req.body;

  if (!codigoPostal || !peso || !alto || !ancho || !largo) {
    return res.status(400).json({
      ok: false,
      mensaje: "Faltan datos del envío",
    });
  }

  const precio = calcularCostoEnvio({
    peso,
    alto,
    ancho,
    largo,
  });

  const volumen = alto * ancho * largo;

  res.json({
    ok: true,
    mensaje: "Cotización calculada correctamente",
    envio: {
      codigoPostal,
      peso,
      alto,
      ancho,
      largo,
      volumen,
      precio,
      moneda: "ARS",
      servicio: "PAQ.AR - TEST",
    },
  });
});




app.post("/api/crear-preferencia", async (req, res) => {
  let clientMongo;
  let reservaId;
  let reservaGuardada = false;

  try {
    const { productos, envio = 0 } = req.body;

    // 1. Validar carrito
    if (!Array.isArray(productos) || productos.length === 0) {
      return res.status(400).json({
        ok: false,
        mensaje: "No hay productos en el carrito"
      });
    }

    const ids = productos.map(p => Number(p.id));

    if (
      ids.some(id => !Number.isSafeInteger(id) || id <= 0) ||
      new Set(ids).size !== ids.length ||
      productos.some(p => Number(p.cantidad) !== 1)
    ) {
      return res.status(400).json({
        ok: false,
        mensaje: "Hay productos duplicados o cantidades inválidas"
      });
    }

    // 2. Validar envío
    const costoEnvio = Number(envio);

    if (
      !Number.isFinite(costoEnvio) ||
      costoEnvio < 0 ||
      !Number.isSafeInteger(costoEnvio)
    ) {
      return res.status(400).json({
        ok: false,
        mensaje: "Costo de envío inválido"
      });
    }

    // 3. Conectar con MongoDB
    clientMongo = await clientPromise;

    const db = clientMongo.db();
    const obras = db.collection("obras");
    const reservas = db.collection("reservas");

    reservaId = randomUUID();

    const ahora = new Date();

    const reservaHasta = new Date(
      ahora.getTime() + 20 * 60 * 1000
    );

    let items = [];
    let subtotal = 0;

    // 4. Iniciar transacción
    const session = clientMongo.startSession();

    try {
      await session.withTransaction(async () => {

        // Reiniciar datos si MongoDB reintenta la transacción
        items = [];
        subtotal = 0;

        // 5. Reservar todas las obras
        for (const id of ids) {

          const obra = await obras.findOne(
            { id },
            { session }
          );

          if (!obra) {
            throw new Error(`No existe la obra ${id}`);
          }

          const precio = Number(obra.precio);

          if (!Number.isFinite(precio) || precio <= 0) {
            throw new Error(`Precio inválido para la obra ${id}`);
          }

          const resultado = await obras.updateOne(
            {
              id,
              $or: [
                { estado: "disponible" },
                {
                  estado: "reservado",
                  reservaHasta: { $lte: ahora }
                }
              ]
            },
            {
              $set: {
                estado: "reservado",
                reservaId,
                reservaHasta
              }
            },
            { session }
          );

          if (resultado.modifiedCount !== 1) {
            throw new Error(
              `La obra "${obra.nombre}" ya no está disponible`
            );
          }

          subtotal += precio;

          items.push({
            title: obra.nombre,
            quantity: 1,
            unit_price: precio,
            currency_id: "ARS"
          });
        }

        // 6. Calcular total
        const total = subtotal + costoEnvio;

        if (!Number.isSafeInteger(total) || total <= 0) {
          throw new Error("Importe total inválido");
        }

        // 7. Agregar envío
        if (costoEnvio > 0) {
          items.push({
            title: "Envío",
            quantity: 1,
            unit_price: costoEnvio,
            currency_id: "ARS"
          });
        }

        // 8. Guardar reserva dentro de la transacción
        await reservas.insertOne(
          {
            reservaId,
            obraIds: ids,
            subtotal,
            envio: costoEnvio,
            total,
            moneda: "ARS",
            estado: "pendiente",
            fechaCreacion: ahora,
            reservaHasta
          },
          { session }
        );

      });

      // La transacción terminó correctamente
      reservaGuardada = true;

    } finally {
      await session.endSession();
    }

    // 9. Crear preferencia de Mercado Pago
    const preference = new Preference(client);

    const resultado = await preference.create({
      body: {
        items,

        external_reference: reservaId,

        metadata: {
          reserva_id: reservaId,
          obra_ids: ids
        },

        expires: true,
        expiration_date_from: ahora.toISOString(),
        expiration_date_to: reservaHasta.toISOString(),

        back_urls: {
          success: "https://espacioarte.vercel.app",
          failure: "https://espacioarte.vercel.app",
          pending: "https://espacioarte.vercel.app"
        },

        auto_return: "approved",

        notification_url:
          "https://espacioarte.vercel.app/api/webhook-mercadopago"
      }
    });

    // 10. Guardar identificador de preferencia
    await reservas.updateOne(
      { reservaId, estado: "pendiente" },
      {
        $set: {
          preferenciaId: String(resultado.id)
        }
      }
    );

    return res.json({
      ok: true,
      id: resultado.id,
      link: resultado.init_point,
      reservaId
    });

} catch (error) {

  console.error("ERROR CREANDO PREFERENCIA:", error);

  // No liberar inmediatamente las obras:
  // Mercado Pago podría haber creado el pago aunque
  // el servidor no haya recibido la respuesta.

  if (clientMongo && reservaId && reservaGuardada) {
    try {
      await clientMongo.db().collection("reservas").updateOne(
        {
          reservaId,
          estado: "pendiente"
        },
        {
          $set: {
            errorCreacionPreferencia: true,
            fechaErrorPreferencia: new Date()
          }
        }
      );

    } catch (errorRegistro) {
      console.error(
        "ERROR REGISTRANDO FALLA DE PREFERENCIA:",
        errorRegistro
      );
    }
  }

  return res.status(400).json({
    ok: false,
    mensaje: "No se pudo confirmar la creación del pago. La reserva quedará protegida temporalmente."
  });
}

});




app.get("/api/buscar-pago", async (req, res) => {
  // Verificar administrador
  const usuario = verificarAdmin(req, res);

  if (!usuario) return;

  try {
    const token = process.env.MP_ACCESS_TOKEN;

    if (!token) {
      return res.status(500).json({
        ok: false,
        mensaje: "Falta configurar MP_ACCESS_TOKEN",
      });
    }

    const respuesta = await fetch(
      "https://api.mercadopago.com/v1/payments/search?sort=date_created&criteria=desc&limit=30",
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const datos = await respuesta.json();

    if (!respuesta.ok) {
      console.error("Error Mercado Pago:", datos);

      return res.status(respuesta.status).json({
        ok: false,
        mensaje: "Error consultando Mercado Pago",
      });
    }

    const resultados = Array.isArray(datos.results)
      ? datos.results
      : [];

    const pagos = resultados.map((p) => ({
      id: p.id,
      estado: p.status,
      descripcion: p.description,
      fecha: p.date_created,
      monto: p.transaction_amount,
    }));

    return res.status(200).json({
      ok: true,
      total: pagos.length,
      pagos,
    });

  } catch (error) {
    console.error("ERROR BUSCANDO PAGOS:", error);

    return res.status(500).json({
      ok: false,
      mensaje: "Error interno consultando pagos",
    });
  }
});



app.get("/api/probar-mongodb", async (req, res) => {
  try {
    const client = await clientPromise;

    await client.db("admin").command({ ping: 1 });

    res.json({
      ok: true,
      mensaje: "Conexión con MongoDB correcta",
    });
  } catch (error) {
    console.error("Error MongoDB:", error);

    res.status(500).json({
      ok: false,
      mensaje: "Error conectando con MongoDB",
    });
  }
});

export default app;