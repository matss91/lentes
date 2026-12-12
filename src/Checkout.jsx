

import { useState } from "react";
import emailjs from "@emailjs/browser";
import "./Checkout.css";
import "./Formularios.css";
import FormularioCliente from "./FormularioCliente";
import { crearPago } from "./services/mercadoPago";

function Checkout({
  carrito,
  total,
  cantidadTotal,
  onVolver,
  onVolverCarrito,
}) {
  const [datos, setDatos] = useState({
    nombre: "",
    email: "",
    telefono: "",
    direccion: "",
  });

  const [enviando, setEnviando] = useState(false);

  async function continuarAlPago(e) {
    e.preventDefault();

    if (enviando) return;

    if (carrito.length === 0) {
      alert("El carrito está vacío.");
      return;
    }

    setEnviando(true);

    const productosTexto = carrito
      .map(
        (producto) =>
          `${producto.nombre} × ${producto.cantidad} — $${(
            producto.precio * producto.cantidad
          ).toLocaleString("es-AR")}`
      )
      .join("\n");

    const datosPedido = {
      nombre: datos.nombre.trim(),
      email: datos.email.trim(),
      telefono: datos.telefono.trim(),
      direccion: datos.direccion.trim(),
      productos: productosTexto,
      subtotal: `$${total.toLocaleString("es-AR")}`,
      envio: "$0",
      total: `$${total.toLocaleString("es-AR")}`,
      cantidad: cantidadTotal,
    };

    try {
      const pago = await crearPago(carrito, 0);

      if (!pago.ok || !pago.link) {
        throw new Error(
          "Mercado Pago no devolvió un link de pago."
        );
      }

      try {
        await emailjs.send(
          "service_4cgf46y",
          "template_j3294ch",
          datosPedido,
          "S8765mw_mc9-6_MSO"
        );

        console.log("Email enviado correctamente.");
      } catch (emailError) {
        console.error("Error al enviar el email:", emailError);
      }

      window.location.href = pago.link;

    } catch (error) {
      console.error("Error al crear el pago:", error);

      alert(
        "No se pudo crear el pago.\n\n" +
        "Revisá la consola para ver el error."
      );

      setEnviando(false);
    }
  }

  return (
    <section className="checkout">

      <div className="checkout-navegacion">

        <button
          type="button"
          onClick={onVolverCarrito}
          disabled={enviando}
        >
          ← Volver al carrito
        </button>

        <button
          type="button"
          onClick={onVolver}
          disabled={enviando}
        >
          ← Volver a métodos de pago
        </button>

      </div>

      <FormularioCliente
        datos={datos}
        setDatos={setDatos}
        onSubmit={continuarAlPago}
        textoBoton={
          enviando
            ? "Enviando pedido..."
            : "Enviar pedido y continuar al pago"
        }
        deshabilitado={enviando}
      />

      <div className="resumen-checkout">

        <h2>Resumen del pedido</h2>

        {carrito.map((producto) => (
          <div key={producto.id}>
            <span>
              {producto.nombre} × {producto.cantidad}
            </span>

            <strong>
              $
              {(producto.precio * producto.cantidad).toLocaleString("es-AR")}
            </strong>
          </div>
        ))}

        <hr />

        <p>
          Subtotal: <strong>${total.toLocaleString("es-AR")}</strong>
        </p>

        <h2>
          Total: ${total.toLocaleString("es-AR")}
        </h2>

      </div>

    </section>
  );
}

export default Checkout;
