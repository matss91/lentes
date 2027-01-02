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
      // Permitir solicitudes sin Origin (por ejemplo, servidor a servidor).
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


// Prueba de funcionamiento del endpoint//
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
      console.error("Falta configurar las credenciales del webhook");

      return res.status(500).json({
        ok: false,
        mensaje: "Configuración incompleta"
      });
    }

    // 1. Obtener ID del pago
    const dataId = req.query["data.id"];

    if (!dataId || typeof dataId !== "string") {
      return res.status(400).json({
        ok: false,
        mensaje: "Falta el ID del pago"
      });
    }

    // 2. Validar firma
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

    // 3. Verificar tipo de notificación
    const tipo =
      req.body?.type ||
      req.query.type ||
      req.query.topic;

    if (tipo && tipo !== "payment") {
      return res.status(200).json({
        ok: true,
        mensaje: "Notificación ignorada"
      });
    }

    // 4. Consultar pago directamente en Mercado Pago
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

    // 5. Esperar aprobación
    if (pago.status !== "approved") {
      return res.status(200).json({
        ok: true,
        mensaje: "El pago todavía no está aprobado",
        estado: pago.status
      });
    }

    // 6. Verificar cuenta receptora
    if (String(pago.collector_id) !== String(collectorId)) {
      console.error("Cuenta receptora incorrecta");

      return res.status(200).json({
        ok: false,
        mensaje: "Cuenta receptora incorrecta"
      });
    }

    // 7. Verificar moneda
    if (pago.currency_id !== "ARS") {
      return res.status(200).json({
        ok: false,
        mensaje: "Moneda incorrecta"
      });
    }

    // 8. Obtener reserva
    const reservaId = pago.external_reference;

    if (!reservaId) {
      return res.status(200).json({
        ok: false,
        mensaje: "El pago no tiene reserva asociada"
      });
    }
console.log("PAGO APROBADO RECIBIDO:", {
  pagoId: String(pago.id),
  estado: pago.status,
  reservaId: pago.external_reference,
  preferenciaId: pago.preference_id,
  importe: pago.transaction_amount
});
    // 9. Conectar MongoDB
    const clientMongo = await clientPromise;
    const db = clientMongo.db();

    const obras = db.collection("obras");
    const reservas = db.collection("reservas");

    session = clientMongo.startSession();

    let resultadoFinal = "sin_procesar";

    const ahora = new Date();

    // 10. Procesar todo dentro de una transacción
    await session.withTransaction(async () => {
      resultadoFinal = "sin_procesar";
const reserva = await reservas.findOne(
  { reservaId },
  { session }
);

console.log("DATOS DE RESERVA:", {
  reservaId,
  existe: !!reserva,
  estado: reserva?.estado,
  preferenciaId: reserva?.preferenciaId,
  reservaHasta: reserva?.reservaHasta,
  pagoId: reserva?.pagoId
});

if (!reserva) {
  resultadoFinal = "reserva_inexistente";
  return;
}
// Verificar que el pago corresponda a la preferencia

// Verificar que el pago corresponda a la preferencia

// Si todavía no se guardó el ID, puede ser una
// notificación que llegó antes de terminar crear-preferencia.
if (!reserva.preferenciaId) {
  resultadoFinal = "preferencia_pendiente";
  return;
}

// Si el ID existe, verificar que coincida.
if (
  !pago.preference_id ||
  String(reserva.preferenciaId) !== String(pago.preference_id)
) {
  resultadoFinal = "preferencia_incorrecta";
  return;
}

      // 11. Evitar descuentos duplicados
      // 11. Evitar descuentos duplicados
  
if (reserva.estado === "vendido") {

  // Si es el mismo pago que confirmó la venta,
  // no volver a procesarlo.
  if (String(reserva.pagoId) === String(pago.id)) {
    resultadoFinal = "ya_procesado";
    return;
  }

  // Si ya fue registrado como pago adicional,
  // tampoco volver a registrarlo.
  if (
    (reserva.pagosAdicionalesIds || []).includes(String(pago.id))
  ) {
    resultadoFinal = "ya_procesado";
    return;
  }

  // Es otro pago aprobado para la misma reserva.
  const actualizacionPago = await reservas.updateOne(
    {
      reservaId,
      estado: "vendido",
      pagoId: { $ne: String(pago.id) },
      pagosAdicionalesIds: { $ne: String(pago.id) }
    },
    {
      $addToSet: {
        pagosAdicionalesIds: String(pago.id)
      },
      $set: {
        fechaSegundoPago: ahora,
        motivoRevision: "segundo_pago_aprobado"
      }
    },
    { session }
  );

  if (actualizacionPago.modifiedCount !== 1) {
    throw new Error("No se pudo registrar el pago adicional");
  }

  resultadoFinal = "segundo_pago_revision";
  return;
}
// 12. Si ya requiere revisión

// Si la reserva ya requiere revisión

if (reserva.estado === "pago_aprobado_revision") {

  // El pago principal ya está registrado.
  if (String(reserva.pagoId) === String(pago.id)) {
    resultadoFinal = "pago_en_revision";
    return;
  }

  // Evitar registrar dos veces un pago adicional.
  if (
    (reserva.pagosAdicionalesIds || []).includes(String(pago.id))
  ) {
    resultadoFinal = "pago_en_revision";
    return;
  }

  const actualizacionPago = await reservas.updateOne(
    {
      reservaId,
      estado: "pago_aprobado_revision",
      pagoId: { $ne: String(pago.id) },
      pagosAdicionalesIds: { $ne: String(pago.id) }
    },
    {
      $addToSet: {
        pagosAdicionalesIds: String(pago.id)
      },
      $set: {
        fechaSegundoPago: ahora,
        motivoRevision: "pago_adicional_aprobado"
      }
    },
    { session }
  );

  if (actualizacionPago.modifiedCount !== 1) {
    throw new Error(
      "No se pudo registrar el pago adicional para revisión"
    );
  }

  resultadoFinal = "segundo_pago_revision";
  return;
}


      // Si el cron ya liberó esta reserva
// Si el cron ya liberó esta reserva

// Si el cron ya liberó esta reserva
if (reserva.estado === "vencida") {

  // Si el pago ya estaba registrado, no duplicarlo.
  if (
    String(reserva.pagoId) === String(pago.id) ||
    (reserva.pagosAdicionalesIds || []).includes(String(pago.id))
  ) {
    resultadoFinal = "pago_en_revision";
    return;
  }

  const actualizacionRevision = await reservas.updateOne(
    {
      reservaId,
      estado: "vencida",
      pagosAdicionalesIds: { $ne: String(pago.id) }
    },
    {
      $set: {
        estado: "pago_aprobado_revision",
        pagoId: String(pago.id),
        fechaRevision: ahora,
        motivoRevision: "reserva_vencida",
        importePagado: Number(pago.transaction_amount)
      }
    },
    { session }
  );

  if (actualizacionRevision.modifiedCount !== 1) {
    throw new Error(
      "No se pudo registrar el pago de una reserva vencida"
    );
  }

  resultadoFinal = "reserva_vencida";
  return;
}

if (reserva.estado === "pago_inconsistente") {

  if (
    String(reserva.pagoId) === String(pago.id) ||
    (reserva.pagosAdicionalesIds || []).includes(String(pago.id))
  ) {
    resultadoFinal = "pago_inconsistente";
    return;
  }

  const actualizacionPago = await reservas.updateOne(
    {
      reservaId,
      estado: "pago_inconsistente",
      pagosAdicionalesIds: { $ne: String(pago.id) }
    },
    {
      $addToSet: {
        pagosAdicionalesIds: String(pago.id)
      },
      $set: {
        fechaSegundoPago: ahora,
        motivoRevision: "pago_adicional_con_importe_incorrecto"
      }
    },
    { session }
  );

  if (actualizacionPago.matchedCount !== 1) {
    throw new Error(
      "No se pudo registrar el pago adicional"
    );
  }

  resultadoFinal = "segundo_pago_revision";
  return;
}
      if (reserva.estado !== "pendiente") {
        resultadoFinal = "reserva_no_pendiente";
        return;
      }


      // 12. Verificar estructura de la reserva
      if (
        !Array.isArray(reserva.items) ||
        reserva.items.length === 0
      ) {
        throw new Error("La reserva no contiene productos válidos");
      }

      const idsProcesados = new Set();

      for (const item of reserva.items) {
        const id = Number(item.id);
        const cantidad = Number(item.cantidad);
        const precio = Number(item.precio);

        if (
          !Number.isSafeInteger(id) ||
          id <= 0 ||
          !Number.isSafeInteger(cantidad) ||
          cantidad <= 0 ||
          !Number.isFinite(precio) ||
          precio <= 0 ||
          idsProcesados.has(id)
        ) {
          throw new Error(
            "La reserva contiene productos o cantidades inválidas"
          );
        }

        idsProcesados.add(id);
      }

      // 13. Verificar vencimiento
      const fechaVencimiento = new Date(reserva.reservaHasta);

      if (
        !Number.isFinite(fechaVencimiento.getTime()) ||
        fechaVencimiento <= ahora
      ) {
        // Liberar unidades reservadas sin descontar stock físico
       // Liberar unidades reservadas sin descontar stock físico

for (const item of reserva.items) {
  const id = Number(item.id);
  const cantidad = Number(item.cantidad);

  const liberacion = await obras.updateOne(
    {
      id,
      stock: { $type: "number" },
      stockReservado: { $type: "number" },

$expr: {
  $and: [
    { $gte: ["$stock", 0] },
    { $lte: ["$stock", 1000000] },
    { $gte: ["$stockReservado", cantidad] },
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
        stockReservado: -cantidad
      }
    },
    { session }
  );

  if (liberacion.modifiedCount !== 1) {
    throw new Error(
      `No se pudo liberar el stock reservado de la obra ${id}`
    );
  }
}


        const actualizacionRevision = await reservas.updateOne(
          {
            reservaId,
            estado: "pendiente"
          },
          {
            $set: {
              estado: "pago_aprobado_revision",
              pagoId: String(pago.id),
              fechaRevision: ahora,
              motivoRevision: "reserva_vencida"
            }
          },
          { session }
        );

        if (actualizacionRevision.modifiedCount !== 1) {
          throw new Error(
            "No se pudo marcar el pago para revisión"
          );
        }

        resultadoFinal = "reserva_vencida";
        return;
      }

      // 14. Verificar importe
      const importeEsperado = Number(reserva.total);
      const importePagado = Number(pago.transaction_amount);

  
if (
  !Number.isFinite(importeEsperado) ||
  !Number.isFinite(importePagado) ||
  Math.abs(importeEsperado - importePagado) > 0.001
) {

  // Liberar stock reservado sin descontar stock físico
  for (const item of reserva.items) {
    const id = Number(item.id);
    const cantidad = Number(item.cantidad);

    const liberacion = await obras.updateOne(
      {
        id,
        stock: { $type: "number" },
        stockReservado: { $type: "number" },
        
$expr: {
  $and: [
    { $gte: ["$stock", 0] },
    { $lte: ["$stock", 1000000] },
    { $gte: ["$stockReservado", cantidad] },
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
          stockReservado: -cantidad
        }
      },
      { session }
    );

    if (liberacion.modifiedCount !== 1) {
      throw new Error(
        `No se pudo liberar stock de la obra ${id}`
      );
    }
  }

  // Marcar reserva para revisión manual
  const actualizacionInconsistente = await reservas.updateOne(
    {
      reservaId,
      estado: "pendiente"
    },
    {
      $set: {
        estado: "pago_inconsistente",
        pagoId: String(pago.id),
        fechaRevision: ahora,
        motivoRevision: "importe_incorrecto",
        importeEsperado,
        importePagado
      }
    },
    { session }
  );

  if (actualizacionInconsistente.modifiedCount !== 1) {
    throw new Error(
      "No se pudo registrar el pago inconsistente"
    );
  }

  resultadoFinal = "importe_incorrecto";
  return;
}



      // 15. Descontar stock y liberar stock reservado
  

// 15. Descontar stock físico y liberar stock reservado

for (const item of reserva.items) {
  const id = Number(item.id);
  const cantidad = Number(item.cantidad);

  const actualizacionStock = await obras.updateOne(
    {
      id,
      stock: { $type: "number" },
      stockReservado: { $type: "number" },
      $expr: {
        $and: [
          { $gte: ["$stock", cantidad] },
          { $gte: ["$stockReservado", cantidad] },
          { $gte: ["$stockReservado", 0] },
          { $lte: ["$stockReservado", "$stock"] },
          { $eq: ["$stock", { $trunc: "$stock" }] },
          { $lte: ["$stock", 1000000] },
{ $lte: ["$stockReservado", 1000000] },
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
        stock: -cantidad,
        stockReservado: -cantidad
      }
    },
    { session }
  );

  if (actualizacionStock.modifiedCount !== 1) {
    throw new Error(
      `No se pudo descontar el stock de la obra ${id}`
    );
  }
}



      // 16. Marcar reserva como vendida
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
        throw new Error(
          "No se pudo confirmar la venta"
        );
      }

      resultadoFinal = "venta_completada";
    });
console.log("RESULTADO FINAL DEL WEBHOOK:", {
  reservaId,
  pagoId: String(pago.id),
  resultadoFinal
});
    // 17. Responder según el resultado
        if (resultadoFinal === "venta_completada") {
      console.log("Venta confirmada:", reservaId);

      return res.status(200).json({
        ok: true,
        mensaje: "Pago aprobado y stock descontado correctamente"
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
        ok:true,
        mensaje: "Pago recibido con importe incorrecto. Requiere revisión manual"
      });
    }

    if (resultadoFinal === "reserva_vencida") {
      return res.status(200).json({
        ok: false,
        mensaje: "Pago aprobado fuera de plazo. Requiere revisión manual"
      });
    }

    if (resultadoFinal === "pago_en_revision") {
      return res.status(200).json({
        ok: true,
        mensaje: "El pago ya está pendiente de revisión"
      });
    }

    if (resultadoFinal === "reserva_inexistente") {
      return res.status(200).json({
        ok: false,
        mensaje: "Reserva inexistente"
      });
    }

    if (resultadoFinal === "preferencia_incorrecta") {
      return res.status(200).json({
        ok: false,
        mensaje: "El pago no corresponde a la preferencia de la reserva"
      });
    }

if (resultadoFinal === "segundo_pago_revision") {
  return res.status(200).json({
    ok: true,
    mensaje: "Pago adicional detectado. Requiere revisión manual"
  });
}

if (resultadoFinal === "pago_inconsistente") {
  return res.status(200).json({
    ok: false,
    mensaje: "El pago ya está registrado y requiere revisión manual"
  });
}
if (resultadoFinal === "preferencia_pendiente") {
  console.warn(
    "La notificación llegó antes de guardar preferenciaId:",
    reservaId
  );

  return res.status(500).json({
    ok: false,
    mensaje: "Preferencia todavía no registrada. Se necesita reintentar."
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

    // 2. Validar IDs y cantidades
    const productosValidados = productos.map(p => ({
      id: Number(p.id),
      cantidad: Number(p.cantidad)
    }));

    const ids = productosValidados.map(p => p.id);

    if (
      productosValidados.some(p =>
        !Number.isSafeInteger(p.id) ||
        p.id <= 0 ||
        !Number.isSafeInteger(p.cantidad) ||
        p.cantidad <= 0
      ) ||
      new Set(ids).size !== ids.length
    ) {
      return res.status(400).json({
        ok: false,
        mensaje: "Hay productos duplicados o cantidades inválidas"
      });
    }

    // 3. Validar envío
    const costoEnvio = Number(envio);

    if (
      !Number.isSafeInteger(costoEnvio) ||
      costoEnvio < 0
    ) {
      return res.status(400).json({
        ok: false,
        mensaje: "Costo de envío inválido"
      });
    }

    // 4. Conectar MongoDB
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
    let itemsReserva = [];
    let subtotal = 0;

    // 5. Iniciar transacción
    const session = clientMongo.startSession();

    try {
      await session.withTransaction(async () => {

        // Reiniciar datos ante posibles reintentos
        items = [];
        itemsReserva = [];
        subtotal = 0;

        // 6. Reservar stock de cada producto
        for (const producto of productosValidados) {
          const { id, cantidad } = producto;

          const obra = await obras.findOne(
            { id },
            { session }
          );

          if (!obra) {
            throw new Error(`No existe la obra ${id}`);
          }



          // Calcular precio efectivo
          const precioOriginal = Number(obra.precio);
          const precioOferta = Number(obra.precioOferta);

          const tieneOferta =
            obra.oferta === true &&
            Number.isSafeInteger(precioOferta) &&
            precioOferta > 0 &&
            precioOferta < precioOriginal;

          const precio = tieneOferta
            ? precioOferta
            : precioOriginal;

const stock = obra.stock;
const stockReservado = obra.stockReservado;

          if (
            !Number.isSafeInteger(precio) ||
            precio <= 0 ||
            !Number.isSafeInteger(stock) ||
            stock < 0 ||
            !Number.isSafeInteger(stockReservado) ||
            stockReservado < 0 ||
            stockReservado > stock
          ) {
            throw new Error(
              `Datos de stock o precio inválidos para la obra ${id}`
            );
          }

          // Reservar únicamente si hay stock disponible
       

// Reservar unidades sin modificar el stock físico
const resultado = await obras.updateOne(
  {
    id,
    stock: { $type: "number" },
    stockReservado: { $type: "number" },
   $expr: {
  $and: [
    {
      $gte: [
        { $subtract: ["$stock", "$stockReservado"] },
        cantidad
      ]
    },
    { $gte: ["$stock", 0] },
    { $lte: ["$stock", 1000000] },
    { $gte: ["$stockReservado", 0] },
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
      stockReservado: cantidad
    }
  },
  { session }
);

if (resultado.modifiedCount !== 1) {
  throw new Error(
    `Stock insuficiente para la obra "${obra.nombre}"`
  );
}



         

          subtotal += precio * cantidad;

          if (!Number.isSafeInteger(subtotal)) {
            throw new Error("Subtotal inválido");
          }

          // Productos enviados a Mercado Pago
          items.push({
            id: String(id),
            title: obra.nombre,
            quantity: cantidad,
            unit_price: precio,
            currency_id: "ARS"
          });

          // Productos guardados en MongoDB
          itemsReserva.push({
            id,
            cantidad,
            precio
          });
        }

        // 7. Calcular total
        const total = subtotal + costoEnvio;

        if (
          !Number.isSafeInteger(total) ||
          total <= 0
        ) {
          throw new Error("Importe total inválido");
        }

        // 8. Agregar envío
        if (costoEnvio > 0) {
          items.push({
            title: "Envío",
            quantity: 1,
            unit_price: costoEnvio,
            currency_id: "ARS"
          });
        }

        // 9. Guardar reserva
        await reservas.insertOne(
          {
            reservaId,
            items: itemsReserva,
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

      reservaGuardada = true;

    } finally {
      await session.endSession();
    }

    // 10. Crear preferencia Mercado Pago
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

    // 11. Guardar ID de preferencia
const actualizacion = await reservas.updateOne(
  {
    reservaId,
    estado: "pendiente",
    reservaHasta: {
      $gt: new Date()
    }
  },
  {
    $set: {
      preferenciaId: String(resultado.id)
    }
  }
);

if (actualizacion.modifiedCount !== 1) {
  throw new Error(
    "La reserva venció o dejó de estar pendiente antes de guardar la preferencia"
  );
}
console.log("PREFERENCIA GUARDADA:", {
  reservaId,
  preferenciaId: String(resultado.id),
  modifiedCount: actualizacion.modifiedCount
});
   

    // 12. Responder al frontend
    return res.json({
      ok: true,
      id: resultado.id,
      link: resultado.init_point,
      reservaId
    });

  } catch (error) {

    console.error(
      "ERROR CREANDO PREFERENCIA:",
      error
    );

    if (clientMongo && reservaId && reservaGuardada) {
      try {
        await clientMongo
          .db()
          .collection("reservas")
          .updateOne(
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

    return res.status(500).json({
      ok: false,
      mensaje:
        "No se pudo confirmar la creación del pago. La reserva quedará protegida temporalmente."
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