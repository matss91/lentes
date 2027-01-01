import { useState } from "react";
import "./admin.css";
import AdminMenu from "./components/admin/AdminMenu";
import ProductoForm from "./components/admin/ProductoForm";
import ProductosLista from "./components/admin/ProductosLista";
import CategoriasAdmin from "./components/admin/CategoriasAdmin";
import StockAdmin from "./components/admin/StockAdmin";
const API_URL = import.meta.env.VITE_API_URL;

function Admin({
  productos,
  ordenCategorias = [],
  cargarProductos,
  onCambiarPassword,
  onVolverInicio,
  onCerrarSesion,
}) {
  const [nombre, setNombre] = useState("");
  const [precio, setPrecio] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [descripcionLarga, setDescripcionLarga] = useState("");
  const [imagenes, setImagenes] = useState([null]);
  const [imagenesExistentes, setImagenesExistentes] = useState([]);
const [stock, setStock] = useState("1");
  const [mensaje, setMensaje] = useState("");
  const [cargando, setCargando] = useState(false);
  const [editandoId, setEditandoId] = useState(null);
  const [caracteristicas, setCaracteristicas] = useState([]);
  const [categoria, setCategoria] = useState("");
  const [nuevaCategoria, setNuevaCategoria] = useState("");
  const [vista, setVista] = useState("menu");
const [oferta, setOferta] = useState(false);
const [precioOferta, setPrecioOferta] = useState("");
const [destacado, setDestacado] = useState(false);
 



  const categoriasDetectadas = [
  ...new Map(
    productos
      .map((producto) => producto.categoria?.trim())
      .filter(Boolean)
      .map((cat) => [
        cat.toLocaleLowerCase("es"),
        cat,
      ])
  ).values(),
];

const categoriasExistentes = [
  ...ordenCategorias.filter((cat) =>
    categoriasDetectadas.some(
      (real) =>
        real.toLocaleLowerCase("es") ===
        cat.toLocaleLowerCase("es")
    )
  ),
  ...categoriasDetectadas.filter(
    (cat) =>
      !ordenCategorias.some(
        (ordenada) =>
          ordenada.toLocaleLowerCase("es") ===
          cat.toLocaleLowerCase("es")
      )
  ),
];







 

  async function convertirArchivoABase64(archivo) {
    return new Promise((resolve, reject) => {
      const lector = new FileReader();

      lector.onload = () => resolve(lector.result);

      lector.onerror = () =>
        reject(new Error("No se pudo leer la imagen."));

      lector.readAsDataURL(archivo);
    });
  }

  async function subirImagen(archivo, token) {
    const base64 = await convertirArchivoABase64(archivo);

    const respuesta = await fetch(
      `${API_URL}/api/subir-imagen`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          imagen: base64,
          nombreArchivo: archivo.name,
          tipo: archivo.type,
        }),
      }
    );

    const texto = await respuesta.text();

    let data;

    try {
      data = JSON.parse(texto);
    } catch {
      throw new Error(
        "El servidor no devolvió una respuesta JSON válida."
      );
    }

    if (!respuesta.ok) {
      throw new Error(
        data.mensaje || "No se pudo subir la imagen."
      );
    }

    return data.url;
  }

  function volverAlMenu() {
    setVista("menu");
    setMensaje("");
    setEditandoId(null);
    setNombre("");
    setPrecio("");
    setDescripcion("");
    setDescripcionLarga("");
    setImagenes([null]);
    setImagenesExistentes([]);
    setCaracteristicas([]);
    setCategoria("");
    setNuevaCategoria("");
    setOferta(false);
setPrecioOferta("");
setDestacado(false);
setStock("1");
  }

  function abrirNuevoProducto() {
    volverAlMenu();
    setVista("formulario");
  }

  function abrirProductos() {
    setMensaje("");
    setVista("productos");
  }

  function editarProducto(producto) {
    if (cargando) return;

    setEditandoId(producto.id);
    setNombre(producto.nombre);
    setPrecio(producto.precio);
    setStock(String(producto.stock ?? 0));
    setOferta(producto.oferta === true);
setPrecioOferta(
  producto.precioOferta != null
    ? String(producto.precioOferta)
    : ""
);
setDestacado(producto.destacado === true);
    setCategoria(producto.categoria || "");
    setNuevaCategoria("");
    setDescripcion(producto.descripcion || "");
    setDescripcionLarga(
      producto.descripcionLarga || ""
    );
    setCaracteristicas(
      producto.caracteristicas || []
    );
    setImagenesExistentes(producto.imagenes || []);
    setImagenes([null]);
    setMensaje(`Editando: ${producto.nombre}`);
    setVista("formulario");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }








  function prepararCaracteristicas() {
    const completas = caracteristicas.filter(
      (item) =>
        item.nombre.trim() !== "" ||
        item.valor.trim() !== ""
    );

    if (
      completas.some(
        (item) =>
          !item.nombre.trim() ||
          !item.valor.trim()
      )
    ) {
      throw new Error(
        "Completá el nombre y el valor de cada característica."
      );
    }

    if (completas.length > 20) {
      throw new Error("Máximo 20 características.");
    }

    return completas.map((item) => ({
      nombre: item.nombre.trim(),
      valor: item.valor.trim(),
    }));
  }

  function obtenerCategoriaFinal() {
    const categoriaFinal =
      categoria === "nueva"
        ? nuevaCategoria.trim().replace(/\s+/g, " ")
        : categoria.trim().replace(/\s+/g, " ");

    if (!categoriaFinal) {
      throw new Error(
        "Seleccioná o escribí una categoría."
      );
    }

    if (categoriaFinal.length > 60) {
      throw new Error(
        "La categoría no puede superar los 60 caracteres."
      );
    }

    const normalizarCategoria = (valor) =>
      valor
        .trim()
        .replace(/\s+/g, " ")
        .toLocaleLowerCase("es");

    const duplicada = categoriasExistentes.some(
      (cat) =>
        normalizarCategoria(cat) ===
        normalizarCategoria(categoriaFinal)
    );

    if (categoria === "nueva" && duplicada) {
      throw new Error(
        "Esa categoría ya existe. Seleccionala de la lista."
      );
    }

    return categoriaFinal;
  }
function validarStock() {
  const cantidad = Number(stock);

  if (
    stock === "" ||
    !Number.isSafeInteger(cantidad) ||
    cantidad < 0 ||
    cantidad > 1000000
  ) {
    throw new Error(
      "El stock debe ser un número entero entre 0 y 1.000.000."
    );
  }

  return cantidad;
}
  async function agregarProducto(e) {
    e.preventDefault();

    if (cargando) return;

    setCargando(true);
    setMensaje("");

    const token = sessionStorage.getItem("adminToken");

    if (!token) {
      setMensaje("No hay sesión de administrador.");
      setCargando(false);
      return;
    }

    try {
      const archivos = imagenes.filter(Boolean);

      if (archivos.length === 0) {
        throw new Error("Seleccioná al menos una imagen.");
      }

      setMensaje("Subiendo imágenes...");

      const urlsImagenes = [];

      for (const archivo of archivos) {
        if (!archivo.type.startsWith("image/")) {
          throw new Error(
            `${archivo.name} no es una imagen válida.`
          );
        }

        if (archivo.size > 5 * 1024 * 1024) {
          throw new Error(
            `${archivo.name} supera el límite de 5 MB.`
          );
        }

        const url = await subirImagen(archivo, token);
        urlsImagenes.push(url);
      }

      const caracteristicasObra =
        prepararCaracteristicas();

      const categoriaObra = obtenerCategoriaFinal();

if (oferta) {
  const precioNormal = Number(precio);
  const precioPromocional = Number(precioOferta);

  if (
    !Number.isFinite(precioPromocional) ||
    precioPromocional <= 0 ||
    precioPromocional >= precioNormal
  ) {
    throw new Error(
      "El precio de oferta debe ser mayor que cero y menor que el precio original."
    );
  }
}
const stockObra = validarStock();

  const producto = {
  nombre: nombre.trim(),
  precio: Number(precio),
  oferta,
  precioOferta: oferta ? Number(precioOferta) : null,
  destacado,
  categoria: categoriaObra,
  descripcion: descripcion.trim(),
  descripcionLarga: descripcionLarga.trim(),
  imagenes: urlsImagenes,
  caracteristicas: caracteristicasObra,
  stock: stockObra,
};

      setMensaje("Guardando producto...");

      const respuesta = await fetch(
        `${API_URL}/api/obras`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(producto),
        }
      );

      const texto = await respuesta.text();

      let data;

      try {
        data = JSON.parse(texto);
      } catch {
        throw new Error(
          "El servidor no devolvió una respuesta JSON válida."
        );
      }

      if (!respuesta.ok) {
        throw new Error(
          data.mensaje || "No se pudo agregar el producto."
        );
      }

      await cargarProductos();

      volverAlMenu();
      setMensaje("Producto agregado correctamente.");
    } catch (error) {
      console.error("Error agregando producto:", error);
      setMensaje(error.message);
    } finally {
      setCargando(false);
    }
  }

  async function actualizarProducto(e) {
    e.preventDefault();

    if (cargando) return;

    setCargando(true);
    setMensaje("");

    const token = sessionStorage.getItem("adminToken");

    if (!token) {
      setMensaje("No hay sesión de administrador.");
      setCargando(false);
      return;
    }

    try {
      const productoOriginal = productos.find(
        (producto) =>
          Number(producto.id) === Number(editandoId)
      );

      if (!productoOriginal) {
        throw new Error("No se encontró el producto.");
      }
const stockObra = validarStock();

const reservadoActual = Number(
  productoOriginal.stockReservado ?? 0
);

if (
  !Number.isInteger(reservadoActual) ||
  reservadoActual < 0
) {
  throw new Error("El stock reservado no es válido.");
}

if (stockObra < reservadoActual) {
  throw new Error(
    `No podés establecer un stock inferior a las ${reservadoActual} unidades reservadas.`
  );
}
      let urlsImagenes = [...imagenesExistentes];

      const archivos = imagenes.filter(Boolean);

      if (archivos.length > 0) {
        setMensaje("Subiendo imágenes...");

        for (const archivo of archivos) {
          if (!archivo.type.startsWith("image/")) {
            throw new Error(
              `${archivo.name} no es una imagen válida.`
            );
          }

          if (archivo.size > 5 * 1024 * 1024) {
            throw new Error(
              `${archivo.name} supera el límite de 5 MB.`
            );
          }

          const url = await subirImagen(archivo, token);
          urlsImagenes.push(url);
        }
      }

      if (urlsImagenes.length === 0) {
        throw new Error(
          "La obra debe tener al menos una imagen."
        );
      }

      if (urlsImagenes.length > 4) {
        throw new Error(
          "Un producto puede tener como máximo 4 imágenes."
        );
      }

      const caracteristicasObra =
        prepararCaracteristicas();

      const categoriaObra = obtenerCategoriaFinal();

  const productoActualizado = {
  id: editandoId,
  nombre: nombre.trim(),
  precio: Number(precio),
  oferta,
  precioOferta: oferta ? Number(precioOferta) : null,
  destacado,
  categoria: categoriaObra,
  descripcion: descripcion.trim(),
  descripcionLarga: descripcionLarga.trim(),
  imagenes: urlsImagenes,
  caracteristicas: caracteristicasObra,
  stock: stockObra,
};

      setMensaje("Guardando cambios...");

      const respuesta = await fetch(
        `${API_URL}/api/obras`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(productoActualizado),
        }
      );

      const texto = await respuesta.text();

      let data;

      try {
        data = JSON.parse(texto);
      } catch {
        throw new Error(
          "El servidor no devolvió una respuesta JSON válida."
        );
      }

      if (!respuesta.ok) {
        throw new Error(
          data.mensaje || "No se pudo actualizar el producto."
        );
      }

      await cargarProductos();

      volverAlMenu();

      setMensaje("Producto actualizado correctamente.");
    } catch (error) {
      console.error("Error actualizando producto:", error);
      setMensaje(error.message);
    } finally {
      setCargando(false);
    }
  }

  async function eliminarProducto(id) {
    if (cargando) return;

    const token = sessionStorage.getItem("adminToken");

    if (!token) {
      setMensaje("No hay sesión de administrador.");
      return;
    }

    const confirmar = window.confirm(
      "¿Seguro que querés eliminar este producto?"
    );

    if (!confirmar) return;

    setCargando(true);
    setMensaje("Eliminando producto...");

    try {
      const respuesta = await fetch(
        `${API_URL}/api/obras`,
        {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ id }),
        }
      );

      const texto = await respuesta.text();

      let data;

      try {
        data = JSON.parse(texto);
      } catch {
        throw new Error(
          "El servidor no devolvió JSON válido."
        );
      }

      if (!respuesta.ok) {
        throw new Error(
          data.mensaje || "No se pudo eliminar el producto."
        );
      }

      await cargarProductos();

      setMensaje("Producto eliminado correctamente.");
    } catch (error) {
      console.error("Error eliminando producto:", error);
      setMensaje(error.message);
    } finally {
      setCargando(false);
    }
  }

  async function cambiarDestacado(producto) {
    if (cargando) return;

    const token = sessionStorage.getItem("adminToken");

    if (!token) {
      setMensaje("No hay sesión de administrador.");
      return;
    }

    const nuevoDestacado = producto.destacado !== true;

    setCargando(true);
    setMensaje("Actualizando producto destacado...");

    try {
      const respuesta = await fetch(`${API_URL}/api/obras`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          accion: "cambiarDestacado",
          id: producto.id,
          destacado: nuevoDestacado,
        }),
      });

      const data = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(
          data.mensaje || "No se pudo actualizar el destacado."
        );
      }

      await cargarProductos();

      setMensaje(
        nuevoDestacado
          ? "Producto agregado a destacados."
          : "Producto quitado de destacados."
      );
    } catch (error) {
      console.error("Error cambiando destacado:", error);
      setMensaje(error.message);
    } finally {
      setCargando(false);
    }
  }
async function agregarStock(producto, cantidad, accion = "agregarStock") {
  if (cargando) return;

  const token = sessionStorage.getItem("adminToken");

  if (!token) {
    setMensaje("No hay sesión de administrador.");
    return;
  }

  const unidades = Number(cantidad);

  if (
    !Number.isSafeInteger(unidades) ||
    unidades < 1 ||
    unidades > 1000000
  ) {
    setMensaje("La cantidad ingresada no es válida.");
    return;
  }

  const esAgregar = accion === "agregarStock";

  setCargando(true);
  setMensaje(
    esAgregar
      ? "Agregando unidades al inventario..."
      : "Quitando unidades del inventario..."
  );

  try {
    const respuesta = await fetch(`${API_URL}/api/obras`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        accion,
        id: producto.id,
        cantidad: unidades,
      }),
    });

    const data = await respuesta.json();

    if (!respuesta.ok) {
      throw new Error(
        data.mensaje || "No se pudo modificar el stock."
      );
    }

    await cargarProductos();

    setMensaje(
      esAgregar
        ? `Se agregaron ${unidades} unidades a ${producto.nombre}.`
        : `Se quitaron ${unidades} unidades de ${producto.nombre}.`
    );
  } catch (error) {
    console.error("Error modificando stock:", error);
    setMensaje(error.message);
  } finally {
    setCargando(false);
  }
}

async function cerrarVentasStock(producto) {
  if (cargando) return;

  const vendido = Number(producto.stockVendido ?? 0);

  if (!Number.isSafeInteger(vendido) || vendido < 0) {
    setMensaje("La cantidad de unidades vendidas no es válida.");
    return;
  }

  if (vendido === 0) {
    setMensaje("Este producto no tiene unidades vendidas para cerrar.");
    return;
  }

  const confirmar = window.confirm(
    `¿Querés cerrar las ventas de "${producto.nombre}"?\n\n` +
    `Se descontarán ${vendido} unidades del stock total ` +
    `y el contador de unidades vendidas volverá a cero.\n\n` +
    `Las reservas y el historial de ventas no se modificarán.`
  );

  if (!confirmar) return;

  const token = sessionStorage.getItem("adminToken");

  if (!token) {
    setMensaje("No hay sesión de administrador.");
    return;
  }

  setCargando(true);
  setMensaje("Cerrando ventas del producto...");

  try {
    const respuesta = await fetch(`${API_URL}/api/obras`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        accion: "cerrarStockVendido",
        id: producto.id,
      }),
    });

    const data = await respuesta.json();

    if (!respuesta.ok) {
      throw new Error(
        data.mensaje || "No se pudieron cerrar las ventas."
      );
    }

    await cargarProductos();

    setMensaje(
      `Se cerraron correctamente ${vendido} unidades vendidas de ${producto.nombre}.`
    );
  } catch (error) {
    console.error("Error cerrando ventas:", error);
    setMensaje(error.message);
  } finally {
    setCargando(false);
  }
}
async function moverCategoria(cat, direccion) {
  if (cargando) return;

  const indice = categoriasExistentes.indexOf(cat);

  if (indice === -1) return;

  const nuevoIndice = indice + direccion;

  if (
    nuevoIndice < 0 ||
    nuevoIndice >= categoriasExistentes.length
  ) {
    return;
  }

  const nuevoOrden = [...categoriasExistentes];

  [nuevoOrden[indice], nuevoOrden[nuevoIndice]] = [
    nuevoOrden[nuevoIndice],
    nuevoOrden[indice],
  ];

  const token = sessionStorage.getItem("adminToken");

  if (!token) {
    setMensaje("No hay sesión de administrador.");
    return;
  }

  setCargando(true);
  setMensaje("Guardando nuevo orden...");

  try {
    const respuesta = await fetch(`${API_URL}/api/obras`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        accion: "guardarOrdenCategorias",
        categorias: nuevoOrden,
      }),
    });

    const data = await respuesta.json();

    if (!respuesta.ok) {
      throw new Error(
        data.mensaje || "No se pudo guardar el orden."
      );
    }

    await cargarProductos();

    setMensaje("Orden de las secciones actualizado correctamente.");
  } catch (error) {
    console.error("Error cambiando orden:", error);
    setMensaje(error.message);
  } finally {
    setCargando(false);
  }
}
  async function eliminarCategoria(cat) {
    if (cargando) return;

    const confirmar = window.confirm(
      `¿Seguro que querés eliminar la categoría "${cat}"? Las obras se conservarán sin categoría.`
    );

    if (!confirmar) return;

    const token = sessionStorage.getItem("adminToken");

    if (!token) {
      setMensaje("No hay sesión de administrador.");
      return;
    }

    setCargando(true);
    setMensaje("Eliminando categoría...");

    try {
      const respuesta = await fetch(
        `${API_URL}/api/obras`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            accion: "eliminarCategoria",
            categoria: cat,
          }),
        }
      );

      const data = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(
          data.mensaje || "No se pudo eliminar la categoría."
        );
      }

      setCategoria("");
      setNuevaCategoria("");

      setMensaje("Categoría eliminada correctamente.");

      await cargarProductos();
    } catch (error) {
      setMensaje(error.message);
    } finally {
      setCargando(false);
    }
  }



  async function renombrarCategoria(cat) {
    if (cargando) return;

    const nuevoNombre = window.prompt(
      `Ingresá el nuevo nombre para "${cat}":`,
      cat
    );

    if (nuevoNombre === null) return;

    if (!nuevoNombre.trim()) {
      setMensaje("El nombre no puede estar vacío.");
      return;
    }

    const token = sessionStorage.getItem("adminToken");

    if (!token) {
      setMensaje("No hay sesión de administrador.");
      return;
    }

    setCargando(true);
    setMensaje("Renombrando categoría...");

    try {
      const respuesta = await fetch(
        `${API_URL}/api/obras`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            accion: "renombrarCategoria",
            categoriaAnterior: cat,
            categoriaNueva: nuevoNombre.trim(),
          }),
        }
      );

      const data = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(
          data.mensaje || "No se pudo renombrar la categoría."
        );
      }

      setMensaje("Categoría renombrada correctamente.");

      await cargarProductos();
    } catch (error) {
      setMensaje(error.message);
    } finally {
      setCargando(false);
    }
  }

  return (
    <div className="adminPanel">
      
 <div className="adminBotonesSuperior">
  <button
    type="button"
    onClick={onVolverInicio}
  >
    ← Página principal
  </button>

  <button
    type="button"
    onClick={onCerrarSesion}
  >
    Cerrar sesión
  </button>
</div>
      {/* MENÚ PRINCIPAL */}

{vista === "menu" && (
  <AdminMenu
    onAgregarProducto={abrirNuevoProducto}
    onAbrirProductos={abrirProductos}
    onAbrirStock={() => {
  setMensaje("");
  setVista("stock");
}}
    onAbrirCategorias={() => {
      setMensaje("");
      setVista("categorias");
    }}
    onCambiarPassword={onCambiarPassword}
    mensaje={mensaje}
  />
)}

      {/* FORMULARIO AGREGAR / EDITAR */}

      
{vista === "formulario" && (
  <ProductoForm
    nombre={nombre}
    setNombre={setNombre}
    precio={precio}
    setPrecio={setPrecio}
    stock={stock}
setStock={setStock}
    oferta={oferta}
setOferta={setOferta}
precioOferta={precioOferta}
setPrecioOferta={setPrecioOferta}
destacado={destacado}
setDestacado={setDestacado}
    descripcion={descripcion}
    setDescripcion={setDescripcion}
    descripcionLarga={descripcionLarga}
    setDescripcionLarga={setDescripcionLarga}
    imagenes={imagenes}
    setImagenes={setImagenes}
    imagenesExistentes={imagenesExistentes}
    setImagenesExistentes={setImagenesExistentes}
    caracteristicas={caracteristicas}
    setCaracteristicas={setCaracteristicas}
    categoria={categoria}
    setCategoria={setCategoria}
    nuevaCategoria={nuevaCategoria}
    setNuevaCategoria={setNuevaCategoria}
    categoriasExistentes={categoriasExistentes}
    editandoId={editandoId}
    cargando={cargando}
    mensaje={mensaje}
    onSubmit={
      editandoId !== null
        ? actualizarProducto
        : agregarProducto
    }
    onVolverAlMenu={volverAlMenu}
  />
)}


      {/* LISTA DE PRODUCTOS */}

{vista === "productos" && (
  <ProductosLista
    productos={productos}
    cargando={cargando}
    mensaje={mensaje}
    onVolverAlMenu={volverAlMenu}
    onEditar={editarProducto}
    onEliminar={eliminarProducto}
    onCambiarDestacado={cambiarDestacado}
    onAgregarStock={agregarStock}
  />
)}
{/* ADMINISTRAR SECCIONES */}
{vista === "stock" && (
  <StockAdmin
    productos={productos}
    cargando={cargando}
    mensaje={mensaje}
    onVolverAlMenu={volverAlMenu}
    onAgregarStock={(producto, cantidad) =>
      agregarStock(producto, cantidad, "agregarStock")
    }
    onQuitarStock={(producto, cantidad) =>
      agregarStock(producto, cantidad, "quitarStock")
    }
    onCerrarVentas={cerrarVentasStock}
  />
)}
{vista === "categorias" && (
 <CategoriasAdmin
  categoriasExistentes={categoriasExistentes}
  cargando={cargando}
  mensaje={mensaje}
  onVolverAlMenu={volverAlMenu}
  onRenombrar={renombrarCategoria}
  onEliminar={eliminarCategoria}
  onSubir={(cat) => moverCategoria(cat, -1)}
  onBajar={(cat) => moverCategoria(cat, 1)}
/>
)}
    </div>
  );
}

export default Admin;
