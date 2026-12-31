

import { useState } from "react";
import "./ProductoForm.css";
const API_URL = import.meta.env.VITE_API_URL;

function ProductoForm({
  nombre,
  setNombre,
  precio,
  setPrecio,
    stock,
  setStock,
  descripcion,
  setDescripcion,
  descripcionLarga,
  setDescripcionLarga,
  imagenes,
  setImagenes,
  imagenesExistentes,
  setImagenesExistentes,
  caracteristicas,
  setCaracteristicas,
  categoria,
  setCategoria,
    oferta,
  setOferta,
  precioOferta,
  setPrecioOferta,
  destacado,
  setDestacado,
  nuevaCategoria,
  setNuevaCategoria,
  categoriasExistentes,
  editandoId,
  cargando,
  mensaje,
  onSubmit,
  onVolverAlMenu,
}) {
  const [vistaPrevia, setVistaPrevia] = useState({});

  function cambiarImagen(index, archivo) {
    if (cargando) return;

    const nuevas = [...imagenes];
    nuevas[index] = archivo;
    setImagenes(nuevas);

    setVistaPrevia((actual) => ({
      ...actual,
      [index]: archivo
        ? URL.createObjectURL(archivo)
        : null,
    }));
  }

  function agregarCampoImagen() {
    if (!cargando && imagenes.length < 4) {
      setImagenes([...imagenes, null]);
    }
  }

  function eliminarCampoImagen(index) {
    if (cargando || imagenes.length <= 1) return;

    setImagenes(
      imagenes.filter((_, i) => i !== index)
    );

    setVistaPrevia({});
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

  function obtenerImagenExistente(url) {
    if (!url) return "";

    if (url.includes("/api/imagen?url=")) {
      return url;
    }

    if (url.includes(".blob.vercel-storage.com")) {
      return `${API_URL}/api/imagen?url=${encodeURIComponent(url)}`;
    }

    return url;
  }

  return (
    <section className="adminFormulario">

      <button
        type="button"
        className="adminVolverDetalle"
        onClick={onVolverAlMenu}
        disabled={cargando}
      >
        ← Volver al menú
      </button>

      <h1 className="adminTituloFormulario">
        Panel de administrador
      </h1>

      <h2 className="adminSubtituloFormulario">
        {editandoId !== null ? "Editar obra" : "Agregar obra"}
      </h2>

      <form onSubmit={onSubmit}>

        {/* CONTENIDO PRINCIPAL */}

        <div className="adminProductoContenido">

          {/* GALERÍA DE IMÁGENES */}

          <div className="adminProductoGaleria">

            <h3>Imágenes de la obra</h3>

            {editandoId !== null && (
              <div className="adminImagenesActuales">

                <h4>Imágenes actuales</h4>

                {imagenesExistentes.length === 0 ? (
                  <p>No hay imágenes actuales.</p>
                ) : (
                  <div className="adminGaleriaImagenes">

                    {imagenesExistentes.map((url, index) => (
                      <div
                        className="adminImagenItem"
                        key={`${url}-${index}`}
                      >
                        <img
                          src={obtenerImagenExistente(url)}
                          alt={`Imagen actual ${index + 1}`}
                        />

                        <button
                          type="button"
                          onClick={() =>
                            eliminarImagenExistente(index)
                          }
                          disabled={cargando}
                        >
                          🗑 Eliminar
                        </button>
                      </div>
                    ))}

                  </div>
                )}

              </div>
            )}

            <div className="adminGaleriaNuevas">

              <h4>
                {editandoId !== null
                  ? "Agregar nuevas imágenes"
                  : "Seleccionar imágenes"}
              </h4>

              {imagenes.map((imagen, index) => (
                <div
                  className="adminNuevaImagen"
                  key={index}
                >

                  {vistaPrevia[index] && (
                    <img
                      src={vistaPrevia[index]}
                      alt={`Vista previa ${index + 1}`}
                    />
                  )}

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
                    <span>{imagen.name}</span>
                  )}

                  {imagenes.length > 1 && (
                    <button
                      type="button"
                      onClick={() => eliminarCampoImagen(index)}
                      disabled={cargando}
                      className="adminQuitarImagen"
                    >
                      Quitar imagen
                    </button>
                  )}

                </div>
              ))}

              {imagenes.length < 4 && (
                <button
                  type="button"
                  className="adminAgregarImagen"
                  onClick={agregarCampoImagen}
                  disabled={cargando}
                >
                  + Agregar otra imagen
                </button>
              )}

              <p className="adminAyudaImagen">
                Podés seleccionar hasta 4 imágenes nuevas.
              </p>

            </div>

          </div>

          {/* INFORMACIÓN DE LA OBRA */}

          <div className="adminProductoInfo">

            <div className="adminCampoDetalle">
              <label>Nombre de la obra</label>

              <input
                type="text"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Nombre de la obra"
                required
                disabled={cargando}
              />
            </div>

            <div className="adminCampoDetalle">
              <label>Precio</label>

              <input
                type="number"
                value={precio}
                onChange={(e) => setPrecio(e.target.value)}
                placeholder="120000"
                min="0"
                required
                disabled={cargando}
              />
            </div>
<div className="adminCampoDetalle">
  <label>Stock disponible</label>

  <input
    type="number"
    value={stock}
    onChange={(e) => setStock(e.target.value)}
    placeholder="Ej: 5"
    min="0"
    step="1"
    required
    disabled={cargando}
  />

  <small>
    Cantidad total de unidades físicas de esta obra.
  </small>
</div>
<div className="adminSeccionComercial">

  <h3>Promoción y destacados</h3>

  <label className="adminOpcionCheckbox">
    <input
      type="checkbox"
      checked={oferta}
      onChange={(e) => {
        setOferta(e.target.checked);

        if (!e.target.checked) {
          setPrecioOferta("");
        }
      }}
      disabled={cargando}
    />
    Activar oferta
  </label>

  {oferta && (
    <div className="adminCampoDetalle">
      <label>Precio promocional</label>

      <input
        type="number"
        value={precioOferta}
        onChange={(e) => setPrecioOferta(e.target.value)}
        placeholder="Ej: 20000"
        min="1"
        required
        disabled={cargando}
      />

      {Number(precio) > 0 &&
        Number(precioOferta) > 0 &&
        Number(precioOferta) < Number(precio) && (
          <p className="adminDescuentoPreview">
            Descuento: {Math.round(
              ((Number(precio) - Number(precioOferta)) /
                Number(precio)) * 100
            )}%
          </p>
        )}
    </div>
  )}

  <label className="adminOpcionCheckbox">
    <input
      type="checkbox"
      checked={destacado}
      onChange={(e) => setDestacado(e.target.checked)}
      disabled={cargando}
    />
    Marcar como producto destacado
  </label>

</div>

            <div className="adminCampoDetalle">
              <label>Categoría</label>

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
                  placeholder="Nombre de la nueva categoría"
                  disabled={cargando}
                  required
                />
              )}
            </div>

            <div className="adminCampoDetalle">
              <label>Descripción corta</label>

              <textarea
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                placeholder="Presentación breve de la obra..."
                required
                disabled={cargando}
              />
            </div>

          </div>

          {/* DESCRIPCIÓN LARGA */}

          <div className="adminDescripcionAmpliada">

            <h3>Sobre esta obra</h3>

            <textarea
              value={descripcionLarga}
              onChange={(e) =>
                setDescripcionLarga(e.target.value)
              }
              placeholder="Contá más detalles sobre esta obra..."
              disabled={cargando}
            />

          </div>

          {/* CARACTERÍSTICAS */}

          <div className="adminCaracteristicas">

            <h3>Características de la obra</h3>

            {caracteristicas.length === 0 && (
              <p>
                Todavía no agregaste características.
              </p>
            )}

            <div className="adminListaCaracteristicas">

              {caracteristicas.map((item, index) => (
                <div
                  className="adminItemCaracteristica"
                  key={index}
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
                    onClick={() => eliminarCaracteristica(index)}
                    disabled={cargando}
                  >
                    Quitar
                  </button>

                </div>
              ))}

            </div>

            {caracteristicas.length < 20 && (
              <button
                type="button"
                className="adminAgregarCaracteristica"
                onClick={agregarCaracteristica}
                disabled={cargando}
              >
                + Agregar característica
              </button>
            )}

          </div>

        </div>

        {/* GUARDAR */}

        <button
          type="submit"
          disabled={cargando}
          className="botonGuardarCambios adminGuardarObra"
        >
          {cargando
            ? "Procesando..."
            : editandoId !== null
              ? "Guardar cambios"
              : "Agregar obra"}
        </button>

      </form>

      {mensaje && (
        <p className="adminMensajeFormulario">
          {mensaje}
        </p>
      )}

    </section>
  );
}

export default ProductoForm;
