
import { useState } from "react";

function StockAdmin({
  productos,
  cargando,
  mensaje,
  onVolverAlMenu,
  onAgregarStock,
  onQuitarStock,
  onCerrarVentas,
}) {
  const [cantidades, setCantidades] = useState({});

  function cambiarCantidad(id, valor) {
    setCantidades((anterior) => ({
      ...anterior,
      [id]: valor,
    }));
  }

  function validarCantidad(producto) {
    const valor = cantidades[producto.id] ?? "";
    const cantidad = Number(valor);

    if (
      valor === "" ||
      !Number.isInteger(cantidad) ||
      cantidad <= 0
    ) {
      return null;
    }

    return cantidad;
  }

  function agregar(producto) {
    const cantidad = validarCantidad(producto);

    if (cantidad === null) return;

    onAgregarStock(producto, cantidad);

    setCantidades((anterior) => ({
      ...anterior,
      [producto.id]: "",
    }));
  }

  function quitar(producto) {
    const cantidad = validarCantidad(producto);

    if (cantidad === null) return;

    const reservado = Number(producto.stockReservado ?? 0);
    const vendido = Number(producto.stockVendido ?? 0);
    const total = Number(producto.stock ?? 0);
    const disponible = Number(
      producto.stockDisponible ??
      (total - reservado - vendido)
    );

    if (cantidad > disponible) {
      return;
    }

    onQuitarStock(producto, cantidad);

    setCantidades((anterior) => ({
      ...anterior,
      [producto.id]: "",
    }));
  }

  return (
    <div className="stockAdmin">

      <button
        type="button"
        onClick={onVolverAlMenu}
        disabled={cargando}
      >
        ← Volver al menú
      </button>

      <h1>Administrar stock</h1>

      <p>
        Consultá las unidades totales, reservadas y disponibles.
      </p>

      {mensaje && <p>{mensaje}</p>}

      <div className="stockAdminLista">

        {productos.map((producto) => {
          const total = Number(producto.stock ?? 0);
          const reservado = Number(producto.stockReservado ?? 0);
          const vendido = Number(producto.stockVendido ?? 0);

          const disponible = Number(
            producto.stockDisponible ??
            (total - reservado - vendido)
          );

          return (
            <div
              className="stockAdminProducto"
              key={producto.id}
            >

              <h3>{producto.nombre}</h3>

              <div className="stockAdminDatos">

                <p>
                  Stock total: <strong>{total}</strong>
                </p>

                <p>
                  Reservado: <strong>{reservado}</strong>
                </p>

                <p>
                  Vendido: <strong>{vendido}</strong>
                </p>

                <p>
                  Disponible: <strong>{disponible}</strong>
                </p>

              </div>

              <div className="stockAdminAgregar">

                <label>
                  Cantidad de unidades:
                </label>

                <input
                  type="number"
                  min="1"
                  step="1"
                  max="1000000"
                  value={cantidades[producto.id] ?? ""}
                  onChange={(e) =>
                    cambiarCantidad(
                      producto.id,
                      e.target.value
                    )
                  }
                  disabled={cargando}
                />

                <button
                  type="button"
                  onClick={() => agregar(producto)}
                  disabled={cargando}
                >
                  Agregar stock
                </button>

                <button
                  type="button"
                  onClick={() => quitar(producto)}
                  disabled={cargando || disponible <= 0}
                >
                  Quitar stock
                </button>

              </div>
<div className="stockAdminCerrarVentas">

  <button
    type="button"
    onClick={() => onCerrarVentas(producto)}
    disabled={cargando || vendido <= 0}
  >
    Cerrar ventas acumuladas
  </button>

</div>
            </div>
          );
        })}

        {productos.length === 0 && (
          <p>No hay productos registrados.</p>
        )}

      </div>

    </div>
  );
}

export default StockAdmin;
