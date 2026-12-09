
import { useState, useEffect } from "react";
import "./App.css";
import Header from "./components/Header";
import Productos from "./components/Productos";
import ProductoDetalle from "./ProductoDetalle";
import Checkout from "./Checkout";
import Login from "./Login";
import Admin from "./Admin";
import { linksMercadoPago } from "./mercadoPago";
import Carrito from "./Carrito";
import OpcionesPago from "./components/OpcionesPago";
import RecuperarPassword from "./RecuperarPassword";
import RestablecerPassword from "./RestablecerPassword";
import CambiarPassword from "./CambiarPassword";

const API_URL = import.meta.env.VITE_API_URL;

function App() {
  const ruta = window.location.pathname;

  const [carrito, setCarrito] = useState([]);
  const [productoSeleccionado, setProductoSeleccionado] = useState(null);
  const [mostrarCheckout, setMostrarCheckout] = useState(false);
  const [productos, setProductos] = useState([]);
  const [mostrarOpcionesPago, setMostrarOpcionesPago] = useState(false);
  const [mostrarLogin, setMostrarLogin] = useState(false);
  const [mostrarAdmin, setMostrarAdmin] = useState(false);
  const [mostrarRecuperar, setMostrarRecuperar] = useState(false);
  const [mostrarRestablecer, setMostrarRestablecer] = useState(false);
  const [mostrarCambiarPassword, setMostrarCambiarPassword] = useState(false);
  const [mostrarCarrito, setMostrarCarrito] = useState(false);
  const [volverAAdmin, setVolverAAdmin] = useState(false);

  // Cargar obras desde MongoDB
  useEffect(() => {
    fetch(`${API_URL}/api/obras`)
      .then((res) => {
        if (!res.ok) {
          throw new Error("No se pudieron cargar las obras");
        }

        return res.json();
      })
      .then((data) => {
        if (!data.ok || !Array.isArray(data.obras)) {
          throw new Error("La respuesta de MongoDB no es válida");
        }

        setProductos(data.obras);
      })
      .catch((error) => {
        console.error("Error cargando obras:", error);
      });
  }, []);

  // Detectar recuperación de contraseña
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    if (params.get("reset") === "1") {
      setMostrarRestablecer(true);
    }
  }, []);

  // Agregar obra al carrito
  function agregarAlCarrito(producto) {
    setCarrito((carritoActual) => {
      const productoExistente = carritoActual.some(
        (item) => item.id === producto.id
      );

      if (productoExistente) {
        alert("Esta obra ya está en el carrito.");
        return carritoActual;
      }

      return [
        ...carritoActual,
        {
          ...producto,
          cantidad: 1,
        },
      ];
    });
  }

  // Quitar una unidad
  function quitarDelCarrito(id) {
    setCarrito((carritoActual) =>
      carritoActual
        .map((item) =>
          item.id === id
            ? {
                ...item,
                cantidad: item.cantidad - 1,
              }
            : item
        )
        .filter((item) => item.cantidad > 0)
    );
  }

  // Eliminar obra del carrito
  function eliminarDelCarrito(id) {
    setCarrito((carritoActual) =>
      carritoActual.filter((item) => item.id !== id)
    );
  }

  const cantidadTotal = carrito.reduce(
    (cantidad, producto) => cantidad + producto.cantidad,
    0
  );

  const total = carrito.reduce(
    (totalCarrito, producto) =>
      totalCarrito + producto.precio * producto.cantidad,
    0
  );

  // Abrir carrito desde cualquier pantalla
  function abrirCarrito() {
    setMostrarLogin(false);
    setMostrarAdmin(false);
    setMostrarRecuperar(false);
    setMostrarRestablecer(false);
    setMostrarCambiarPassword(false);
    setMostrarCheckout(false);
    setMostrarOpcionesPago(false);
    setProductoSeleccionado(null);
    setMostrarCarrito(true);
  }

  // Abrir login desde cualquier pantalla
  function abrirLogin() {
    setMostrarAdmin(false);
    setMostrarRecuperar(false);
    setMostrarRestablecer(false);
    setMostrarCambiarPassword(false);
    setMostrarCheckout(false);
    setMostrarOpcionesPago(false);
    setMostrarCarrito(false);
    setProductoSeleccionado(null);
    setMostrarLogin(true);
  }

  // Ir a las opciones de pago
  function pagar() {
    if (carrito.length === 0) {
      alert("El carrito está vacío.");
      return;
    }

    setMostrarCarrito(false);
    setMostrarOpcionesPago(true);
  }

  // Comprar por WhatsApp
  function comprarPorWhatsApp() {
    if (carrito.length === 0) return;

    const mensaje = carrito.map((producto) =>
      `${producto.nombre} x ${producto.cantidad}`
    ).join("\n");

    const texto = encodeURIComponent(
      `Hola, quiero comprar estas obras:\n${mensaje}\nTotal: $${total.toLocaleString("es-AR")}`
    );

    window.open(
      `https://wa.me/5491100000000?text=${texto}`,
      "_blank"
    );
  }

  // Ir a Mercado Pago
  function irAMercadoPago() {
    setMostrarOpcionesPago(false);
    setMostrarCheckout(true);
  }

  // Agregar desde detalle
  function agregarDesdeDetalle(producto) {
    agregarAlCarrito(producto);
    setProductoSeleccionado(null);
    setMostrarCarrito(true);
  }

  // =====================================
  // CONTENIDO DE LAS DIFERENTES PANTALLAS
  // =====================================

  let contenido;

  // Recuperar contraseña por ruta
  if (ruta === "/recuperar-password") {
    contenido = <RecuperarPassword />;

  } else if (ruta === "/restablecer-password") {
    contenido = <RestablecerPassword />;

  } else if (mostrarRestablecer) {
    contenido = <RestablecerPassword />;

  // Panel de administrador
  } else if (mostrarAdmin) {
    contenido = (
      <Admin
        onCambiarPassword={() => {
          setVolverAAdmin(true);
          setMostrarAdmin(false);
          setMostrarCambiarPassword(true);
        }}
      />
    );

  // Recuperar contraseña
  } else if (mostrarRecuperar) {
    contenido = (
      <RecuperarPassword
        onVolver={() => setMostrarRecuperar(false)}
      />
    );

  // Cambiar contraseña
  } else if (mostrarCambiarPassword) {
    contenido = (
      <CambiarPassword
        onVolver={() => {
          setMostrarCambiarPassword(false);

          if (volverAAdmin) {
            setMostrarAdmin(true);
          } else {
            setMostrarLogin(true);
          }
        }}
      />
    );

  // Login
  } else if (mostrarLogin) {
    contenido = (
      <Login
        onLogin={() => {
          setMostrarLogin(false);
          setMostrarAdmin(true);
        }}
        onRecuperar={() => {
          setMostrarLogin(false);
          setMostrarRecuperar(true);
        }}
      />
    );

  // Elegir método de pago
  } else if (mostrarOpcionesPago) {
    contenido = (
      <OpcionesPago
        carrito={carrito}
        total={total}
        onWhatsApp={comprarPorWhatsApp}
        onMercadoPago={irAMercadoPago}
        onVolver={() => setMostrarOpcionesPago(false)}
      />
    );

  // Checkout
  } else if (mostrarCheckout) {
    contenido = (
      <Checkout
        carrito={carrito}
        total={total}
        cantidadTotal={cantidadTotal}
        linkMercadoPago={linksMercadoPago[cantidadTotal]}
        onVolver={() => setMostrarCheckout(false)}
      />
    );

  // Carrito
  } else if (mostrarCarrito) {
    contenido = (
      <Carrito
        carrito={carrito}
        cantidadTotal={cantidadTotal}
        total={total}
        onAgregar={agregarAlCarrito}
        onQuitar={quitarDelCarrito}
        onEliminar={eliminarDelCarrito}
        onPagar={pagar}
        onVolver={() => setMostrarCarrito(false)}
      />
    );

  // Detalle de producto
  } else if (productoSeleccionado) {
    contenido = (
      <ProductoDetalle
        producto={productoSeleccionado}
        onVolver={() => setProductoSeleccionado(null)}
        onAgregar={agregarDesdeDetalle}
      />
    );

  // Página principal
  } else {
    contenido = (
      <>
        <Productos
          productos={productos}
          onVerDetalle={setProductoSeleccionado}
          onAgregar={agregarAlCarrito}
        />

        <footer>
          <p>
            © Since 2026 {" "}
            <button
              className="loginFooter"
              onClick={abrirLogin}
            >
              Since
            </button>
          </p>

          <p>Pagos seguros con Mercado Pago</p>

          <div className="redesSociales">
            <a
              href="https://www.facebook.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="redSocial facebook"
            >
              Facebook
            </a>

            <a
              href="https://wa.me/5491100000000"
              target="_blank"
              rel="noopener noreferrer"
              className="redSocial whatsapp"
            >
              WhatsApp
            </a>

            <a
              href="https://www.instagram.com"
              target="_blank"
              rel="noopener noreferrer"
              className="redSocial instagram"
            >
              Instagram
            </a>
          </div>
        </footer>
      </>
    );
  }

  // =====================================
  // ÚNICO RETURN PRINCIPAL
  // =====================================

  return (
    <div className="app">

      <Header
        cantidadTotal={cantidadTotal}
        onAbrirLogin={abrirLogin}
        onAbrirCarrito={abrirCarrito}
      />

      {contenido}

    </div>
  );
}

export default App;


