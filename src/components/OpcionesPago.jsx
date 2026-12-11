
import { useState } from "react";
import FormularioCliente from "../FormularioCliente";
import "./OpcionesPago.css";

function OpcionesPago({
  carrito,
  total,
  onWhatsApp,
  onMercadoPago,
  onVolver,
}) {

  const [mostrarFormulario, setMostrarFormulario] = useState(false);

  const [datos, setDatos] = useState({
    nombre: "",
    email: "",
    telefono: "",
    direccion: "",
  });

  function enviarPedido(e) {
    e.preventDefault();

    if (carrito.length === 0) {
      alert("El carrito está vacío.");
      return;
    }

    onWhatsApp({
      ...datos,
      carrito,
      total,
    });
  }

  return (
    <main className="opcionesPago">

      <button onClick={onVolver} className="volver">
        ← Volver al carrito
      </button>

      {!mostrarFormulario ? (
        <>
          <h1>¿Cómo querés realizar tu compra?</h1>

          <p>
            Elegí la opción que prefieras para continuar.
          </p>

          <div className="metodosPago">

            <div className="metodoPago">
              <h2>Comprar por WhatsApp</h2>

              <p>
                Completá tus datos y envianos
                tu pedido directamente.
              </p>

              <button
                type="button"
                onClick={() => setMostrarFormulario(true)}
              >
                Continuar con WhatsApp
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
        </>
      ) : (
        <section>

          <button
            type="button"
            className="volver"
            onClick={() => setMostrarFormulario(false)}
          >
            ← Volver a las opciones
          </button>

          <FormularioCliente
            datos={datos}
            setDatos={setDatos}
            onSubmit={enviarPedido}
          />

        </section>
      )}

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
