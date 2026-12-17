
import { useState } from "react";

const API_URL = import.meta.env.VITE_API_URL;

function ProductoForm({
  nombre,
  setNombre,
  precio,
  setPrecio,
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

  return (
    <div className="adminFormulario">

      <button
        type="button"
        onClick={onVolverAlMenu}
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

      <form onSubmit={onSubmit}>

        <div>
          <label>Nombre</label>
          <br />

          <input
            type="text"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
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
            onChange={(e) => setPrecio(e.target.value)}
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
                  {imagenesExistentes.map((url, index) => (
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
                  ))}
                </div>
              )}
            </div>
          )}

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
                      src={vistaPrevia[index]}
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
  );
}

export default ProductoForm;
