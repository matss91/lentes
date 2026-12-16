import { useEffect, useState } from "react";
import "./admin.css";

const API_URL = import.meta.env.VITE_API_URL;

function Admin({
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
  const [productos, setProductos] = useState([]);
  const [mensaje, setMensaje] = useState("");
  const [cargando, setCargando] = useState(false);
  const [editandoId, setEditandoId] = useState(null);
  const [caracteristicas, setCaracteristicas] = useState([]);
  const [categoria, setCategoria] = useState("");
  const [nuevaCategoria, setNuevaCategoria] = useState("");
  const [vista, setVista] = useState("menu");

  useEffect(() => {
    cargarProductos();
  }, []);

  async function cargarProductos() {
    try {
      const respuesta = await fetch(`${API_URL}/api/obras`, {
        cache: "no-store",
      });

      const data = await respuesta.json();

      if (!respuesta.ok || !data.ok) {
        throw new Error(
          data.mensaje || "No se pudieron cargar las obras."
        );
      }

      setProductos(
        Array.isArray(data.obras) ? data.obras : []
      );
    } catch (error) {
      console.error("Error cargando obras:", error);
      setMensaje(error.message);
    }
  }

  const categoriasExistentes = [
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

  function obtenerVistaPrevia(imagen) {
    if (!imagen) return null;
    return URL.createObjectURL(imagen);
  }

  function cambiarImagen(index, archivo) {
    if (cargando) return;

    const nuevasImagenes = [...imagenes];
    nuevasImagenes[index] = archivo;
    setImagenes(nuevasImagenes);
  }

  function agregarCampoImagen() {
    if (cargando) return;

    if (imagenes.length < 4) {
      setImagenes([...imagenes, null]);
    }
  }

  function eliminarCampoImagen(index) {
    if (cargando) return;

    if (imagenes.length > 1) {
      setImagenes(
        imagenes.filter((_, i) => i !== index)
      );
    }
  }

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
  }
function cerrarSesion() {
  sessionStorage.removeItem("adminToken");
  window.location.href = "/";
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

  function eliminarImagenExistente(index) {
    if (cargando) return;

    setImagenesExistentes(
      imagenesExistentes.filter((_, i) => i !== index)
    );
  }

  function agregarCaracteristica() {
    if (cargando || caracteristicas.length >= 20) return;

    setCaracteristicas([
      ...caracteristicas,
      { nombre: "", valor: "" },
    ]);
  }

  function cambiarCaracteristica(index, campo, valor) {
    setCaracteristicas((actuales) =>
      actuales.map((item, i) =>
        i === index
          ? { ...item, [campo]: valor }
          : item
      )
    );
  }

  function eliminarCaracteristica(index) {
    if (cargando) return;

    setCaracteristicas((actuales) =>
      actuales.filter((_, i) => i !== index)
    );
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

      const producto = {
        nombre: nombre.trim(),
        precio: Number(precio),
        categoria: categoriaObra,
        descripcion: descripcion.trim(),
        descripcionLarga: descripcionLarga.trim(),
        imagenes: urlsImagenes,
        caracteristicas: caracteristicasObra,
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
        categoria: categoriaObra,
        descripcion: descripcion.trim(),
        descripcionLarga: descripcionLarga.trim(),
        imagenes: urlsImagenes,
        caracteristicas: caracteristicasObra,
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
        <div className="adminMenu">

          <h1>Panel de administrador</h1>

          <p>
            Seleccioná qué tarea querés realizar.
          </p>
<div className="adminMenuGrid">
          <button
            type="button"
            onClick={abrirNuevoProducto}
            className="adminMenuBoton"
          >
            + Agregar producto
          </button>

          <button
            type="button"
            onClick={abrirProductos}
            className="adminMenuBoton"
          >
            Editar / eliminar productos
          </button>
<button
  type="button"
  onClick={() => {
    setMensaje("");
    setVista("categorias");
  }}
  className="adminMenuBoton"
>
  Administrar secciones
</button>
          <button
            type="button"
            onClick={onCambiarPassword}
            className="adminMenuBoton"
          >
            Cambiar contraseña
          </button>
</div>
          {mensaje && <p>{mensaje}</p>}

        </div>
      )}

      {/* FORMULARIO AGREGAR / EDITAR */}

      {vista === "formulario" && (
        <div className="adminFormulario">

          <button
            type="button"
            onClick={volverAlMenu}
            disabled={cargando}
          >
            ← Volver al menú
          </button>

          <h1>Panel de administrador</h1>

          <h2>
            {editandoId !== null
              ? "Editar obra"
              : "Agregar obra"}
          </h2>

          <form
            onSubmit={
              editandoId !== null
                ? actualizarProducto
                : agregarProducto
            }
          >

            <div>
              <label>Nombre</label>
              <br />

              <input
                type="text"
                value={nombre}
                onChange={(e) =>
                  setNombre(e.target.value)
                }
                placeholder="Ej: obra1"
                required
                disabled={cargando}
              />
            </div>

            <br />

            <div>
              <label>Precio</label>
              <br />

              <input
                type="number"
                value={precio}
                onChange={(e) =>
                  setPrecio(e.target.value)
                }
                placeholder="120000"
                min="0"
                required
                disabled={cargando}
              />
            </div>

            <br />

            {/* CATEGORÍA */}

            <div>
              <label>Categoría</label>
              <br />

              <select
                value={categoria}
                onChange={(e) => {
                  setCategoria(e.target.value);
                  setNuevaCategoria("");
                }}
                disabled={cargando}
                required
              >
                <option value="">
                  Seleccionar categoría
                </option>

                {categoriasExistentes.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}

                <option value="nueva">
                  + Crear nueva categoría
                </option>
              </select>

              {categoria === "nueva" && (
                <input
                  type="text"
                  value={nuevaCategoria}
                  onChange={(e) =>
                    setNuevaCategoria(e.target.value)
                  }
                  placeholder="Escribí el nombre de la categoría"
                  disabled={cargando}
                  required
                />
              )}
            </div>

          

            <br />

            {/* DESCRIPCIÓN LARGA */}

            <div className="campoDescripcion">
              <label>Descripción larga (opcional)</label>

              <textarea
                className="descripcionLarga"
                value={descripcionLarga}
                onChange={(e) =>
                  setDescripcionLarga(e.target.value)
                }
                placeholder="Contá más detalles sobre esta obra..."
                disabled={cargando}
              />
            </div>

            {/* DESCRIPCIÓN CORTA */}

            <div className="campoDescripcion">
              <label>Descripción corta</label>

              <textarea
                className="descripcionProducto"
                value={descripcion}
                onChange={(e) =>
                  setDescripcion(e.target.value)
                }
                placeholder="Escribí una presentación breve de la obra..."
                required
                disabled={cargando}
              />
            </div>

            <br />

            {/* CARACTERÍSTICAS */}

            <div>
              <label>Características de la obra</label>

              {caracteristicas.map((item, index) => (
                <div
                  key={index}
                  style={{
                    display: "flex",
                    gap: "10px",
                    marginTop: "10px",
                    flexWrap: "wrap",
                  }}
                >
                  <input
                    type="text"
                    placeholder="Nombre (ej: Material)"
                    value={item.nombre}
                    onChange={(e) =>
                      cambiarCaracteristica(
                        index,
                        "nombre",
                        e.target.value
                      )
                    }
                    disabled={cargando}
                  />

                  <input
                    type="text"
                    placeholder="Valor (ej: Acrílico)"
                    value={item.valor}
                    onChange={(e) =>
                      cambiarCaracteristica(
                        index,
                        "valor",
                        e.target.value
                      )
                    }
                    disabled={cargando}
                  />

                  <button
                    type="button"
                    onClick={() =>
                      eliminarCaracteristica(index)
                    }
                    disabled={cargando}
                  >
                    Quitar
                  </button>
                </div>
              ))}

              {caracteristicas.length < 20 && (
                <button
                  type="button"
                  onClick={agregarCaracteristica}
                  disabled={cargando}
                  style={{ marginTop: "12px" }}
                >
                  + Agregar característica
                </button>
              )}
            </div>

            <br />

            {/* IMÁGENES */}

            <div>
              <label>Imágenes</label>

              {/* IMÁGENES EXISTENTES */}

              {editandoId !== null && (
                <div
                  style={{
                    marginTop: "15px",
                    padding: "15px",
                    border: "1px solid #ccc",
                    borderRadius: "8px",
                  }}
                >
                  <h3 style={{ marginTop: 0 }}>
                    Imágenes actuales
                  </h3>

                  {imagenesExistentes.length === 0 ? (
                    <p>No hay imágenes actuales.</p>
                  ) : (
                    <div
                      style={{
                        display: "flex",
                        gap: "20px",
                        flexWrap: "wrap",
                      }}
                    >
                      {imagenesExistentes.map(
                        (url, index) => (
                          <div
                            key={index}
                            style={{
                              border: "1px solid #ddd",
                              padding: "10px",
                              borderRadius: "8px",
                              textAlign: "center",
                            }}
                          >
                            <img
                              src={`${API_URL}/api/imagen?url=${encodeURIComponent(url)}`}
                              alt={`Imagen ${index + 1}`}
                              style={{
                                width: "150px",
                                height: "150px",
                                objectFit: "cover",
                                display: "block",
                                marginBottom: "10px",
                                borderRadius: "6px",
                              }}
                            />

                            <button
                              type="button"
                              onClick={() =>
                                eliminarImagenExistente(index)
                              }
                              disabled={cargando}
                              style={{
                                background: "#dc3545",
                                color: "white",
                                border: "none",
                                padding: "8px 12px",
                                borderRadius: "5px",
                                cursor: "pointer",
                              }}
                            >
                              🗑 Eliminar imagen
                            </button>
                          </div>
                        )
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* AGREGAR IMÁGENES */}

              <div
                style={{
                  marginTop: "20px",
                  padding: "15px",
                  border: "1px solid #ccc",
                  borderRadius: "8px",
                }}
              >
                <h3 style={{ marginTop: 0 }}>
                  {editandoId !== null
                    ? "Agregar nuevas imágenes"
                    : "Seleccionar imágenes"}
                </h3>

                {imagenes.map((imagen, index) => (
                  <div
                    key={index}
                    style={{
                      marginTop: "10px",
                      padding: "10px",
                      background: "#f5f5f5",
                      borderRadius: "6px",
                    }}
                  >
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) =>
                        cambiarImagen(
                          index,
                          e.target.files[0] || null
                        )
                      }
                      required={
                        editandoId === null && index === 0
                      }
                      disabled={cargando}
                    />

                    {imagen && (
                      <div style={{ marginTop: "10px" }}>
                        <img
                          src={obtenerVistaPrevia(imagen)}
                          alt={`Vista previa ${index + 1}`}
                          style={{
                            width: "150px",
                            height: "150px",
                            objectFit: "cover",
                            borderRadius: "8px",
                            border: "1px solid #ccc",
                            display: "block",
                            marginBottom: "8px",
                          }}
                        />

                        <span>{imagen.name}</span>
                      </div>
                    )}

                    {imagenes.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          eliminarCampoImagen(index)
                        }
                        disabled={cargando}
                        style={{
                          marginLeft: "10px",
                          background: "#6c757d",
                          color: "white",
                          border: "none",
                          padding: "6px 10px",
                          borderRadius: "5px",
                          cursor: "pointer",
                        }}
                      >
                        Quitar
                      </button>
                    )}
                  </div>
                ))}

                {imagenes.length < 4 && (
                  <button
                    type="button"
                    onClick={agregarCampoImagen}
                    disabled={cargando}
                    style={{
                      marginTop: "15px",
                      background: "#007bff",
                      color: "white",
                      border: "none",
                      padding: "9px 14px",
                      borderRadius: "5px",
                      cursor: "pointer",
                    }}
                  >
                    ➕ Agregar otra imagen
                  </button>
                )}
              </div>
            </div>

            <br />

            <button
              type="submit"
              disabled={cargando}
              className="botonGuardarCambios"
            >
              {cargando
                ? "Procesando..."
                : editandoId !== null
                  ? "Guardar cambios"
                  : "Agregar obra"}
            </button>

          </form>

          {mensaje && <p>{mensaje}</p>}

        </div>
      )}

      {/* LISTA DE PRODUCTOS */}

      {vista === "productos" && (
        <div className="adminProductos">

          <button
            type="button"
            onClick={volverAlMenu}
            disabled={cargando}
          >
            ← Volver al menú
          </button>

          <h1>Administrar productos</h1>

          {mensaje && <p>{mensaje}</p>}

          {productos.length === 0 ? (
            <p>No hay productos cargados.</p>
          ) : (
            productos.map((producto) => (
              <div
                key={producto.id}
                style={{
                  border: "1px solid #ccc",
                  padding: "15px",
                  marginBottom: "15px",
                }}
              >
                <h3>{producto.nombre}</h3>

                <p>
                  <strong>Precio:</strong> ${producto.precio}
                </p>

                <p>
                  <strong>Categoría:</strong>{" "}
                  {producto.categoria || "Sin categoría"}
                </p>

                <p>
                  <strong>Descripción:</strong>{" "}
                  {producto.descripcion || "Sin descripción"}
                </p>

                <div>
                  <strong>Características:</strong>

                  {producto.caracteristicas?.length > 0 ? (
                    <div>
                      {producto.caracteristicas.map(
                        (item, index) => (
                          <div key={index}>
                            <strong>{item.nombre}:</strong>{" "}
                            {item.valor}
                          </div>
                        )
                      )}
                    </div>
                  ) : (
                    <p>
                      Esta obra no tiene características.
                    </p>
                  )}
                </div>

                <p>
                  <strong>Imágenes:</strong>{" "}
                  {producto.imagenes?.length || 0}
                </p>

                {producto.imagenes?.length > 0 && (
                  <div
                    style={{
                      display: "flex",
                      gap: "10px",
                      flexWrap: "wrap",
                      marginTop: "10px",
                      marginBottom: "15px",
                    }}
                  >
                    {producto.imagenes.map(
                      (url, index) => (
                        <img
                          key={index}
                          src={`${API_URL}/api/imagen?url=${encodeURIComponent(url)}`}
                          alt={`${producto.nombre} ${index + 1}`}
                          style={{
                            width: "120px",
                            height: "120px",
                            objectFit: "cover",
                            borderRadius: "8px",
                            border: "1px solid #ccc",
                          }}
                        />
                      )
                    )}
                  </div>
                )}

                <button
                  type="button"
                  className="botonEditarObra"
                  onClick={() => editarProducto(producto)}
                  disabled={cargando}
                >
                  Editar
                </button>

                <button
                  type="button"
                  className="botonEliminarObra"
                  onClick={() =>
                    eliminarProducto(producto.id)
                  }
                  disabled={cargando}
                >
                  Eliminar
                </button>

              </div>
            ))
          )}

        </div>
      )}
{/* ADMINISTRAR SECCIONES */}

{vista === "categorias" && (
  <div className="adminProductos">

    <button
      type="button"
      onClick={volverAlMenu}
      disabled={cargando}
    >
      ← Volver al menú
    </button>

    <h1>Administrar secciones</h1>

    <p>
      Desde acá podés cambiar el nombre o eliminar
      las secciones existentes.
    </p>

    {mensaje && <p>{mensaje}</p>}

    {categoriasExistentes.length === 0 ? (
      <p>No hay secciones creadas.</p>
    ) : (
      categoriasExistentes.map((cat) => (
        <div
          key={cat}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "10px",
            flexWrap: "wrap",
            padding: "12px",
            border: "1px solid #ddd",
            marginBottom: "10px",
            borderRadius: "8px",
          }}
        >
          <strong>{cat}</strong>

          <div
            style={{
              display: "flex",
              gap: "8px",
              flexWrap: "wrap",
            }}
          >
            <button
              type="button"
              onClick={() => renombrarCategoria(cat)}
              disabled={cargando}
              style={{
                background: "#007bff",
                color: "white",
                border: "none",
                padding: "8px 12px",
                borderRadius: "5px",
                cursor: "pointer",
              }}
            >
              Renombrar
            </button>

            <button
              type="button"
              onClick={() => eliminarCategoria(cat)}
              disabled={cargando}
              style={{
                background: "#dc3545",
                color: "white",
                border: "none",
                padding: "8px 12px",
                borderRadius: "5px",
                cursor: "pointer",
              }}
            >
              Eliminar
            </button>
          </div>
        </div>
      ))
    )}

  </div>
)}
    </div>
  );
}

export default Admin;
