
import clientPromise from "./mongodb.js";

import verificarAdmin from "./verificar-admin.js";

// DOMINIOS AUTORIZADOS
const DOMINIOS_PERMITIDOS = [
  "https://espacioarte.vercel.app",
  "http://localhost:5173",
];

// VERIFICAR TOKEN DE ADMINISTRADOR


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
// VALIDAR STOCK
function validarStock(stock) {
  return (
    Number.isSafeInteger(stock) &&
    stock >= 0 &&
    stock <= 1000000
  );
}
// VALIDAR OFERTA
function validarOferta(oferta, precioOferta, precioOriginal) {
  if (typeof oferta !== "boolean") return false;

  if (!oferta) {
    return (
      precioOferta === null ||
      precioOferta === undefined ||
      precioOferta === ""
    );
  }

  return (
    typeof precioOferta === "number" &&
    Number.isFinite(precioOferta) &&
    precioOferta > 0 &&
    precioOferta < precioOriginal &&
    precioOferta <= 1000000000
  );
}
// VALIDAR CATEGORÍA
function validarCategoria(categoria) {
  return (
    typeof categoria === "string" &&
    categoria.trim().length > 0 &&
    categoria.trim().length <= 60
  );
}
function normalizarCategoria(categoria) {
  return categoria
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("es");
}
async function obtenerCategoriaCanonica(coleccion, categoria) {
  const categorias = await coleccion.distinct("categoria");

  const nombreNormalizado = categoria
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("es");

  const categoriaExistente = categorias.find(
    (item) =>
      typeof item === "string" &&
      item
        .trim()
        .replace(/\s+/g, " ")
        .toLocaleLowerCase("es") === nombreNormalizado
  );

  return categoriaExistente
    ? categoriaExistente.trim().replace(/\s+/g, " ")
    : categoria.trim().replace(/\s+/g, " ");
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
const configuracion = db.collection("configuracion");
    // GET: CARGAR OBRAS Y ORDEN DE CATEGORÍAS
if (req.method === "GET") {
  const obras = await coleccion
    .find({})
    .sort({ id: 1 })
    .toArray();

  // Obtener categorías en el orden actual de las obras
  const categoriasReales = [
    ...new Map(
      obras
        .map((obra) => obra.categoria?.trim())
        .filter(Boolean)
        .map((cat) => [
          normalizarCategoria(cat),
          cat,
        ])
    ).values(),
  ];

  // Leer el orden guardado
  const configOrden = await configuracion.findOne({
    _id: "orden_categorias",
  });

  const ordenGuardado = Array.isArray(configOrden?.categorias)
    ? configOrden.categorias
    : [];

  // Mantener primero las categorías guardadas
  const ordenCategorias = [];

  for (const categoriaGuardada of ordenGuardado) {
    const categoriaReal = categoriasReales.find(
      (cat) =>
        normalizarCategoria(cat) ===
        normalizarCategoria(categoriaGuardada)
    );

    if (
      categoriaReal &&
      !ordenCategorias.includes(categoriaReal)
    ) {
      ordenCategorias.push(categoriaReal);
    }
  }

  // Las categorías nuevas se agregan al final
  for (const cat of categoriasReales) {
    if (!ordenCategorias.includes(cat)) {
      ordenCategorias.push(cat);
    }
  }

// Aplicar valores predeterminados sin modificar MongoDB
const obrasConStock = obras.map((obra) => ({
  ...obra,
  stock: obra.stock ?? 1,
  stockReservado: obra.stockReservado ?? 0,
}));

return res.status(200).json({
  ok: true,
  total: obrasConStock.length,
  obras: obrasConStock,
  ordenCategorias,
});
}
  

    // AUTENTICACIÓN PARA MODIFICACIONES
const usuario = verificarAdmin(req, res);

if (!usuario) return;
// POST: GUARDAR ORDEN DE CATEGORÍAS
if (
  req.method === "POST" &&
  req.body?.accion === "guardarOrdenCategorias"
) {
  const { categorias } = req.body;

  if (
    !Array.isArray(categorias) ||
    !categorias.every(
      (cat) =>
        typeof cat === "string" &&
        cat.trim().length > 0 &&
        cat.trim().length <= 60
    )
  ) {
    return res.status(400).json({
      ok: false,
      mensaje: "El orden de las secciones no es válido.",
    });
  }

  const categoriasReales = [
    ...new Map(
      (await coleccion.distinct("categoria"))
        .filter(
          (cat) =>
            typeof cat === "string" &&
            cat.trim()
        )
        .map((cat) => [
          normalizarCategoria(cat),
          cat.trim(),
        ])
    ).values(),
  ];

  const ordenNormalizado = categorias.map(
    (cat) => normalizarCategoria(cat)
  );

  // No permitir categorías repetidas
  if (
    new Set(ordenNormalizado).size !==
    ordenNormalizado.length
  ) {
    return res.status(400).json({
      ok: false,
      mensaje: "Hay secciones repetidas en el orden.",
    });
  }

  // Deben estar todas las categorías existentes
  if (
    categorias.length !== categoriasReales.length ||
    categoriasReales.some(
      (cat) =>
        !ordenNormalizado.includes(
          normalizarCategoria(cat)
        )
    )
  ) {
    return res.status(400).json({
      ok: false,
      mensaje: "La lista de secciones cambió. Actualizá la página.",
    });
  }

  const ordenCanonico = categorias.map((cat) => {
    return categoriasReales.find(
      (real) =>
        normalizarCategoria(real) ===
        normalizarCategoria(cat)
    );
  });

  await configuracion.updateOne(
    { _id: "orden_categorias" },
    {
      $set: {
        categorias: ordenCanonico,
        actualizado: new Date(),
      },
    },
    { upsert: true }
  );

  return res.status(200).json({
    ok: true,
    mensaje: "Orden de las secciones guardado correctamente.",
    ordenCategorias: ordenCanonico,
  });
}
    // POST: AGREGAR OBRA
    if (req.method === "POST") {
            // POST: CAMBIAR PRODUCTO DESTACADO
    // POST: CAMBIAR PRODUCTO DESTACADO
if (req.body?.accion === "cambiarDestacado") {
  const { id, destacado } = req.body;

  if (!validarId(id) || typeof destacado !== "boolean") {
    return res.status(400).json({
      ok: false,
      mensaje: "Los datos para cambiar el destacado no son válidos.",
    });
  }
const resultado = await coleccion.updateOne(
  {
    id: Number(id),
    estado: "disponible",
  },
  {
    $set: { destacado },
  }
);

  if (resultado.matchedCount === 0) {
    return res.status(404).json({
      ok: false,
      mensaje: "No se encontró una obra disponible con ese ID.",
    });
  }

  return res.status(200).json({
    ok: true,
    mensaje: destacado
      ? "Producto agregado a destacados."
      : "Producto quitado de destacados.",
    destacado,
  });
}

// POST: AGREGAR STOCK A UNA OBRA

// POST: AGREGAR STOCK A UNA OBRA

if (req.body?.accion === "agregarStock") {
  const { id, cantidad } = req.body;

  if (
    !validarId(id) ||
    !Number.isSafeInteger(cantidad) ||
    cantidad < 1 ||
    cantidad > 1000000
  ) {
    return res.status(400).json({
      ok: false,
      mensaje: "El ID o la cantidad de stock no son válidos.",
    });
  }

  const obraId = Number(id);

  const obraActual = await coleccion.findOne({
    id: obraId,
  });

  if (!obraActual) {
    return res.status(404).json({
      ok: false,
      mensaje: "No se encontró la obra.",
    });
  }

  // Compatibilidad con obras antiguas
  const stockActual = obraActual.stock ?? 1;
  const stockReservado = obraActual.stockReservado ?? 0;

  if (
    !validarStock(stockActual) ||
    !validarStock(stockReservado) ||
    stockReservado > stockActual ||
    stockActual + cantidad > 1000000
  ) {
    return res.status(400).json({
      ok: false,
      mensaje: "El stock resultante no es válido.",
    });
  }

  // Evitar modificaciones simultáneas
const filtroStock = {
  id: obraId,
  estado: obraActual.estado,

  stock:
    obraActual.stock === undefined
      ? { $exists: false }
      : obraActual.stock,

  stockReservado:
    obraActual.stockReservado === undefined
      ? { $exists: false }
      : obraActual.stockReservado,
};
if (obraActual.estado === "reservado") {
  return res.status(409).json({
    ok: false,
    mensaje: "No se puede agregar stock mientras la obra está reservada.",
  });
}
  // Agregar stock y actualizar estado
  const resultado = await coleccion.updateOne(
    filtroStock,
    [
      {
        $set: {
          stock: {
            $add: [
              { $ifNull: ["$stock", 1] },
              cantidad,
            ],
          },
          stockReservado: {
            $ifNull: ["$stockReservado", 0],
          },
        },
      },
{
  $set: {
    estado: {
      $switch: {
        branches: [
          {
            case: {
              $eq: ["$stock", 0],
            },
            then: "vendido",
          },
          {
            case: {
              $gte: ["$stockReservado", "$stock"],
            },
            then: "reservado",
          },
        ],
        default: "disponible",
      },
    },
  },
},
    ]
  );

  if (resultado.modifiedCount !== 1) {
    return res.status(409).json({
      ok: false,
      mensaje: "El stock cambió. Volvé a consultar la obra.",
    });
  }

  const obraActualizada = await coleccion.findOne({
    id: obraId,
  });

  return res.status(200).json({
    ok: true,
    mensaje: "Stock agregado correctamente.",
    stockAnterior: stockActual,
    cantidadAgregada: cantidad,
    stockNuevo: obraActualizada.stock,
    stockReservado: obraActualizada.stockReservado,
    estado: obraActualizada.estado,
    producto: obraActualizada,
  });
}






      // POST: ELIMINAR CATEGORÍA
if (req.body?.accion === "eliminarCategoria") {
  const { categoria } = req.body;

  if (!validarCategoria(categoria)) {
    return res.status(400).json({
      ok: false,
      mensaje: "El nombre de la categoría no es válido",
    });
  }

  const nombreCategoria = categoria.trim();

  const categoriasRegistradas = await coleccion.distinct("categoria");

const categoriasCoincidentes = categoriasRegistradas.filter(
  (item) =>
    typeof item === "string" &&
    normalizarCategoria(item) ===
      normalizarCategoria(nombreCategoria)
);

const resultado = await coleccion.updateMany(
  {
    categoria: {
      $in: categoriasCoincidentes,
    },
  },
  {
    $unset: {
      categoria: "",
    },
  }
);
// Quitar también la categoría del orden guardado
const configOrden = await configuracion.findOne({
  _id: "orden_categorias",
});

if (Array.isArray(configOrden?.categorias)) {
  const nuevoOrden = configOrden.categorias.filter(
    (cat) =>
      normalizarCategoria(cat) !==
      normalizarCategoria(nombreCategoria)
  );

  await configuracion.updateOne(
    { _id: "orden_categorias" },
    {
      $set: {
        categorias: nuevoOrden,
        actualizado: new Date(),
      },
    }
  );
}
  return res.status(200).json({
    ok: true,
    mensaje: "Categoría eliminada correctamente",
    productosActualizados: resultado.modifiedCount,
  });
}

// POST: RENOMBRAR CATEGORÍA
if (req.body?.accion === "renombrarCategoria") {
  const { categoriaAnterior, categoriaNueva } = req.body;

  if (
    !validarCategoria(categoriaAnterior) ||
    !validarCategoria(categoriaNueva)
  ) {
    return res.status(400).json({
      ok: false,
      mensaje: "Los nombres de las categorías no son válidos.",
    });
  }

  const nombreAnterior = categoriaAnterior.trim();
  const nombreNuevo = categoriaNueva.trim().replace(/\s+/g, " ");

  if (
    normalizarCategoria(nombreAnterior) ===
    normalizarCategoria(nombreNuevo)
  ) {
    return res.status(400).json({
      ok: false,
      mensaje: "El nuevo nombre es igual al anterior.",
    });
  }

  const categoriasRegistradas = await coleccion.distinct("categoria");

  const categoriaCoincidente = categoriasRegistradas.find(
    (item) =>
      typeof item === "string" &&
      normalizarCategoria(item) ===
        normalizarCategoria(nombreNuevo)
  );

  if (categoriaCoincidente) {
    return res.status(409).json({
      ok: false,
      mensaje: "Ya existe una sección con ese nombre.",
    });
  }

  const categoriasCoincidentes = categoriasRegistradas.filter(
    (item) =>
      typeof item === "string" &&
      normalizarCategoria(item) ===
        normalizarCategoria(nombreAnterior)
  );

  if (categoriasCoincidentes.length === 0) {
    return res.status(404).json({
      ok: false,
      mensaje: "No se encontró la sección.",
    });
  }

  const resultado = await coleccion.updateMany(
    {
      categoria: {
        $in: categoriasCoincidentes,
      },
    },
    {
      $set: {
        categoria: nombreNuevo,
      },
    }
  );
// Actualizar el nombre en el orden guardado,
// conservando su posición
const configOrden = await configuracion.findOne({
  _id: "orden_categorias",
});

if (Array.isArray(configOrden?.categorias)) {
  const nuevoOrden = configOrden.categorias.map(
    (cat) =>
      normalizarCategoria(cat) ===
      normalizarCategoria(nombreAnterior)
        ? nombreNuevo
        : cat
  );

  await configuracion.updateOne(
    { _id: "orden_categorias" },
    {
      $set: {
        categorias: nuevoOrden,
        actualizado: new Date(),
      },
    }
  );
}
  return res.status(200).json({
    ok: true,
    mensaje: "Sección renombrada correctamente.",
    productosActualizados: resultado.modifiedCount,
  });
}


const {
  nombre,
  precio,
   stock = 1,
  categoria,
  descripcion,
  descripcionLarga = "",
  imagenes,
  caracteristicas = [],
  oferta = false,
  precioOferta = null,
  destacado = false,
} = req.body || {};

     if (
  !validarCaracteristicas(caracteristicas) ||
  typeof nombre !== "string" ||
  !nombre.trim() ||
  nombre.trim().length > 150 ||
  !validarPrecio(precio) ||
  !validarStock(stock) ||
  !validarOferta(oferta, precioOferta, precio) ||
typeof destacado !== "boolean" ||
  !validarCategoria(categoria) ||
  typeof descripcion !== "string" ||
  !descripcion.trim() ||
  descripcion.length > 5000 ||
  typeof descripcionLarga !== "string" ||
descripcionLarga.length > 10000 ||
  !validarImagenes(imagenes)
) {
        return res.status(400).json({
          ok: false,
          mensaje: "Los datos de la obra no son válidos",
        });
      }
const categoriaFinal = await obtenerCategoriaCanonica(
  coleccion,
  categoria
);
      const nuevoId = await obtenerNuevoId(
        coleccion,
        contadores
      );

const nuevaObra = {
  id: nuevoId,
  nombre: nombre.trim(),
  precio,
  stock,
  stockReservado: 0,
 categoria: categoriaFinal,
  descripcion: descripcion.trim(),
  descripcionLarga: descripcionLarga.trim(),
  imagenes: imagenes.map((url) => url.trim()),
oferta,
precioOferta: oferta ? precioOferta : null,
destacado,
  caracteristicas: caracteristicas.map((item) => ({
    nombre: item.nombre.trim(),
    valor: item.valor.trim(),
  })),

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
    stock,
    categoria,
    descripcion,
    descripcionLarga = "",
    imagenes,
    caracteristicas = [],
    oferta = false,
    precioOferta = null,
    destacado = false,
  } = req.body || {};

  if (
    !validarCaracteristicas(caracteristicas) ||
    !validarId(id) ||
    typeof nombre !== "string" ||
    !nombre.trim() ||
    nombre.trim().length > 150 ||
    !validarPrecio(precio) ||
    !validarStock(stock) ||
    !validarOferta(oferta, precioOferta, precio) ||
    typeof destacado !== "boolean" ||
    !validarCategoria(categoria) ||
    typeof descripcion !== "string" ||
    !descripcion.trim() ||
    descripcion.length > 5000 ||
    typeof descripcionLarga !== "string" ||
    descripcionLarga.length > 10000 ||
    !validarImagenes(imagenes)
  ) {
    return res.status(400).json({
      ok: false,
      mensaje: "Los datos de la obra no son válidos",
    });
  }

  const obraId = Number(id);

  const categoriaFinal = await obtenerCategoriaCanonica(
    coleccion,
    categoria
  );

  const obraActual = await coleccion.findOne({
    id: obraId,
  });

  if (!obraActual) {
    return res.status(404).json({
      ok: false,
      mensaje: "Obra no encontrada",
    });
  }

  const stockActual = obraActual.stock ?? 1;
  const stockReservadoActual =
    obraActual.stockReservado ?? 0;

  if (
    !validarStock(stockActual) ||
    !validarStock(stockReservadoActual) ||
    stock < stockReservadoActual
  ) {
    return res.status(400).json({
      ok: false,
      mensaje: `No podés establecer un stock inferior a las ${stockReservadoActual} unidades reservadas.`,
    });
  }

  // 1. Editar obra disponible.
  // La condición de stock reservado se comprueba
  // directamente en MongoDB para evitar cambios simultáneos.

const resultadoDisponible = await coleccion.updateOne(
  {
    id: obraId,
    estado: "disponible",
    $expr: {
      $lte: [
        {
          $ifNull: ["$stockReservado", 0]
        },
        stock
      ]
    }
  },
  [
    {
      $set: {
        nombre: nombre.trim(),
        precio,
        stock,
        descripcion: descripcion.trim(),
        imagenes: imagenes.map(url => url.trim()),
        descripcionLarga: descripcionLarga.trim(),
        categoria: categoriaFinal,
        oferta,
        precioOferta: oferta ? precioOferta : null,
        destacado,
        caracteristicas: caracteristicas.map(item => ({
          nombre: item.nombre.trim(),
          valor: item.valor.trim(),
        })),
      },
    },
   {
  $set: {
    estado: {
      $switch: {
        branches: [
          {
            case: {
              $eq: ["$stock", 0],
            },
            then: "vendido",
          },
          {
            case: {
              $gte: [
                "$stockReservado",
                "$stock",
              ],
            },
            then: "reservado",
          },
        ],
        default: "disponible",
      },
    },
  },
},
  ]
);

  if (!resultadoDisponible.matchedCount) {

    const obraVerificada = await coleccion.findOne({
      id: obraId,
    });

    if (!obraVerificada) {
      return res.status(404).json({
        ok: false,
        mensaje: "Obra no encontrada",
      });
    }

    // Si sigue disponible, pero cambió el stock reservado,
    // no aplicar una edición parcial.

    if (obraVerificada.estado === "disponible") {
      return res.status(409).json({
        ok: false,
        mensaje: "El stock reservado cambió. Volvé a consultar la obra.",
      });
    }

    // 2. En obras reservadas o vendidas,
    // permitir únicamente cambios descriptivos.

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
          descripcionLarga: descripcionLarga.trim(),
          imagenes: imagenes.map(url => url.trim()),
          categoria: categoriaFinal,
          caracteristicas: caracteristicas.map(item => ({
            nombre: item.nombre.trim(),
            valor: item.valor.trim(),
          })),
        },
      }
    );

    if (!resultadoProtegido.matchedCount) {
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
  

 // DELETE: ELIMINAR OBRA

if (req.method === "DELETE") {
  const { id } = req.body || {};

  if (!validarId(id)) {
    return res.status(400).json({
      ok: false,
      mensaje: "ID inválido",
    });
  }

  const obraId = Number(id);

const resultado = await coleccion.deleteOne({
  id: obraId,
  estado: {
    $nin: ["reservado", "vendido"]
  },
  $expr: {
    $eq: [
      { $ifNull: ["$stockReservado", 0] },
      0,
    ],
  },
});

  if (!resultado.deletedCount) {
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
      mensaje: "No se puede eliminar una obra que tiene unidades reservadas.",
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

// VALIDAR CARACTERÍSTICAS
function validarCaracteristicas(caracteristicas) {
  if (!Array.isArray(caracteristicas)) return false;

  if (caracteristicas.length > 20) return false;

  return caracteristicas.every((item) => {
    return (
      item &&
      typeof item.nombre === "string" &&
      item.nombre.trim().length > 0 &&
      item.nombre.trim().length <= 50 &&
      typeof item.valor === "string" &&
      item.valor.trim().length > 0 &&
      item.valor.trim().length <= 200
    );
  });
}