
import "./carrito.css";

function Carrito({
  carrito,
  cantidadTotal,
  total,
  onAgregar,
  onQuitar,
  onEliminar,
  onPagar,
  onVolver,
}) {
  const mensaje = `
Hola! Quisiera realizar un pedido:

${carrito.map(producto =>
  `- ${producto.nombre} x${producto.cantidad} — $${producto.precio * producto.cantidad}`
).join("\n")}

Total: $${total}
`;
  return (
    <section className="carritoSection">
      {" "}
      <h2> Tu carrito </h2>{" "}
     <button
  type="button"
  className="btnVolverObras"
  onClick={onVolver}
>
  ← Volver a las obras
</button>
      {carrito.length === 0 ? (
        <p> Todavía no agregaste ningún producto. </p>
      ) : (
        <>
          {" "}
          <div className="carritoItems">
            {" "}
            {carrito.map((producto) => (
              <div className="carritoItem" key={producto.id}>
                {" "}
<div>
<img
className="imagenObraCarrito"
  src={
    producto.imagenes?.[0]?.startsWith("https://") &&
    producto.imagenes[0].includes(".private.blob.vercel-storage.com")
      ? `${import.meta.env.VITE_API_URL}/api/imagen?url=${encodeURIComponent(
          producto.imagenes[0]
        )}`
      : producto.imagenes?.[0]
  }
  alt={producto.nombre || "Obra de arte"}
/>
</div>


               
                <div>
                 
                  <strong> {producto.nombre} </strong>{" "}
                
                </div>{" "}
                <strong>
                  {" "}
                  ${" "}
                  {(producto.precio * producto.cantidad).toLocaleString(
                    "es-AR",
                  )}{" "}
                </strong>{" "}
                <button
                  type="button"
                  className="eliminar"
                  onClick={() => onEliminar(producto.id)}
                >
                  {" "}
                  ✕{" "}
                </button>{" "}
              </div>
            ))}{" "}
          </div>{" "}
          <div className="total">
            {" "}
            <span> Total </span>{" "}
            <strong> $ {total.toLocaleString("es-AR")} </strong>{" "}
          </div>{" "}
          <button type="button" className="pagar" onClick={onPagar}>
            {" "}
            Finalizar compra{" "}
          </button>{" "}
          <br>
          </br>
          
    
        </>
      )}{" "}
    </section>
  );
}
export default Carrito;
