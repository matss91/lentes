import "./OpcionesPago.css";
function OpcionesPago({
  carrito,
  total,
  onWhatsApp,
  onMercadoPago,
  onVolver,
}) {
  return (
    <main className="opcionesPago">

      <button onClick={onVolver} className="volver">
        ← Volver al carrito
      </button>

      <h1>¿Cómo querés realizar tu compra?</h1>

      <p>
        Elegí la opción que prefieras para continuar.
      </p>

      <div className="metodosPago">

        <div className="metodoPago">
          <h2>Comprar por WhatsApp</h2>

          <p>
            Contactanos directamente para coordinar
            tu compra y resolver tus dudas.
          </p>

          <button
            type="button"
            onClick={onWhatsApp}
          >
            Hablar con el vendedor
          </button>
        </div>

        <div className="metodoPago">
          <h2>Pagar con Mercado Pago</h2>

          <p>
            Continuá con el proceso de compra
            y realizá tu pago de forma segura.
          </p>

          <button
            type="button"
            onClick={onMercadoPago}
          >
            Continuar con Mercado Pago
          </button>
        </div>

      </div>

      <div className="resumenPago">
        <h2>Resumen de tu pedido</h2>

        {carrito.map((producto) => (
          <p key={producto.id}>
            {producto.nombre} × {producto.cantidad}
            {" — $"}
            {(producto.precio * producto.cantidad)
              .toLocaleString("es-AR")}
          </p>
        ))}

        <h2>
          Total: ${total.toLocaleString("es-AR")}
        </h2>
      </div>

    </main>
  );
}

export default OpcionesPago;