
import "./Formularios.css";
import BotonesVolver from "./BotonesVolver";
function FormularioCliente({
  datos,
  setDatos,
  onSubmit,
  textoBoton = "Enviar pedido por WhatsApp",
  deshabilitado = false,
}) {

  function manejarCambio(e) {
    const { name, value } = e.target;

    setDatos((datosActuales) => ({
      ...datosActuales,
      [name]: value,
    }));
  }
function validarFormulario(e) {
  e.preventDefault();

  const nombre = datos.nombre.trim();
  const email = datos.email.trim();
  const telefono = datos.telefono.trim();
  const direccion = datos.direccion.trim();

  if (nombre.length < 3) {
    alert("Ingresá un nombre válido.");
    return;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    alert("Ingresá un email válido.");
    return;
  }

  if (!/^[0-9+\s()-]{8,30}$/.test(telefono)) {
    alert("Ingresá un teléfono válido.");
    return;
  }

  if (direccion.length < 5) {
    alert("Ingresá una dirección válida.");
    return;
  }

  onSubmit(e);
}

  return (
    <>
    <BotonesVolver
  onVolverCarrito={onVolverCarrito}
  onVolverOpciones={onVolver}
  deshabilitado={enviando}
/>
    <form
      onSubmit={validarFormulario}
      className="formularioWhatsApp"
    >
      <h2>Datos del cliente</h2>

      <label>Nombre y apellido</label>
      <input
        type="text"
        name="nombre"
        value={datos.nombre}
        onChange={manejarCambio}
        placeholder="Tu nombre completo"
        maxLength={100}
        autoComplete="name"
        required
      />

      <label>Email</label>
      <input
        type="email"
        name="email"
        value={datos.email}
        onChange={manejarCambio}
        placeholder="tu@email.com"
        maxLength={150}
        autoComplete="email"
        required
      />

      <label>Teléfono</label>
      <input
        type="tel"
        name="telefono"
        value={datos.telefono}
        onChange={manejarCambio}
        placeholder="Tu teléfono"
        maxLength={30}
        autoComplete="tel"
        required
      />

      <label>Dirección</label>
      <input
        type="text"
        name="direccion"
        value={datos.direccion}
        onChange={manejarCambio}
        placeholder="Tu dirección"
        maxLength={200}
        autoComplete="street-address"
        required
      />
<button
  type="submit"
  className="boton-whatsapp"
  disabled={deshabilitado}
>
  {textoBoton}
</button>
    </form>
 </> );
}

export default FormularioCliente;
