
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
const usuario = verificarAdmin(req, res);

if (!usuario) return;

    // POST: AGREGAR OBRA
    if (req.method === "POST") {
            // POST: RENOMBRAR CATEGORÍA
      if (req.body?.accion === "renombrarCategoria") {
        const { categoriaAnterior, categoriaNueva } = req.body;

        if (
          !validarCategoria(categoriaAnterior) ||
          !validarCategoria(categoriaNueva)
        ) {
          return res.status(400).json({
            ok: false,
            mensaje: "Los nombres de las categorías no son válidos",
          });
        }

     const anterior = categoriaAnterior.trim().replace(/\s+/g, " ");
const nueva = categoriaNueva.trim().replace(/\s+/g, " ");

     if (
  normalizarCategoria(anterior) ===
  normalizarCategoria(nueva)
) {
          return res.status(400).json({
            ok: false,
            mensaje: "El nuevo nombre debe ser diferente",
          });
        }

        const categoriasRegistradas = await coleccion.distinct("categoria");

     const existeAnterior = categoriasRegistradas.some(
  (item) =>
    typeof item === "string" &&
    normalizarCategoria(item) === normalizarCategoria(anterior)
);

const existeNueva = categoriasRegistradas.some(
  (item) =>
    typeof item === "string" &&
    normalizarCategoria(item) === normalizarCategoria(nueva)
);

        if (!existeAnterior) {
          return res.status(404).json({
            ok: false,
            mensaje: "La categoría no existe",
          });
        }

        if (existeNueva) {
          return res.status(409).json({
            ok: false,
            mensaje: "Ya existe una categoría con ese nombre",
          });
        }

    const resultado = await coleccion.updateMany(
  {
    categoria: {
      $in: categoriasRegistradas.filter(
        (item) =>
          typeof item === "string" &&
          normalizarCategoria(item) === normalizarCategoria(anterior)
      ),
    },
  },
  {
    $set: {
      categoria: nueva,
    },
  }
);

        return res.status(200).json({
          ok: true,
          mensaje: "Categoría renombrada correctamente",
          productosActualizados: resultado.modifiedCount,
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

  return res.status(200).json({
    ok: true,
    mensaje: "Categoría eliminada correctamente",
    productosActualizados: resultado.modifiedCount,
  });
}
const {
  nombre,
  precio,
  categoria,
  descripcion,
  descripcionLarga = "",
  imagenes,
  caracteristicas = [],
} = req.body || {};

     if (
  !validarCaracteristicas(caracteristicas) ||
  typeof nombre !== "string" ||
  !nombre.trim() ||
  nombre.trim().length > 150 ||
  !validarPrecio(precio) ||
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
 categoria: categoriaFinal,
  descripcion: descripcion.trim(),
  descripcionLarga: descripcionLarga.trim(),
  imagenes: imagenes.map((url) => url.trim()),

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
 
    // PUT: EDITAR OBRA
    if (req.method === "PUT") {
    const {
  id,
  nombre,
  precio,
  categoria,
  descripcion,
  descripcionLarga = "",
  imagenes,
  caracteristicas = [],
} = req.body || {};

      if (
        !validarCaracteristicas(caracteristicas) ||
        !validarId(id) ||
        typeof nombre !== "string" ||
        !nombre.trim() ||
        nombre.trim().length > 150 ||
        !validarPrecio(precio) ||
        !validarCategoria(categoria) ||
        typeof descripcion !== "string" ||
        !descripcion.trim() ||
        descripcion.length > 5000 ||
        typeof descripcionLarga !== "string" ||
descripcionLarga.length > 10000 ||
        !validarImagenes(imagenes, true)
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
            descripcionLarga: descripcionLarga.trim(),
            categoria: categoriaFinal,

caracteristicas: caracteristicas.map((item) => ({
  nombre: item.nombre.trim(),
  valor: item.valor.trim(),
})),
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
descripcionLarga: descripcionLarga.trim(),
imagenes: imagenes.map((url) => url.trim()),
categoria: categoriaFinal,
caracteristicas: caracteristicas.map((item) => ({
  nombre: item.nombre.trim(),
  valor: item.valor.trim(),
})),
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