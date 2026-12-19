



import { useState, useEffect } from "react";
import "./App.css";

import Header from "./components/Header";
import Footer from "./components/Footer";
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
function crearSlug(texto) {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "-");
}
function App() {
const [ruta, setRuta] = useState(window.location.pathname);

const [carrito, setCarrito] = useState(() => {
  try {
    const carritoGuardado = localStorage.getItem("carrito");

    return carritoGuardado
      ? JSON.parse(carritoGuardado)
      : [];
  } catch (error) {
    console.error("Error recuperando el carrito:", error);
    return [];
  }
});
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
// Guardar el carrito cada vez que cambia
useEffect(() => {
  localStorage.setItem("carrito", JSON.stringify(carrito));
}, [carrito]);
useEffect(() => {
  function manejarNavegacion() {
    // Actualizar la pantalla cuando se usa atrás o adelante
    setProductoSeleccionado(null);
    setMostrarCarrito(false);
    setMostrarCheckout(false);
    setMostrarOpcionesPago(false);
  }

  window.addEventListener("popstate", manejarNavegacion);

  return () => {
    window.removeEventListener("popstate", manejarNavegacion);
  };
}, []);
useEffect(() => {
  function manejarNavegacion() {
    setRuta(window.location.pathname);

    setProductoSeleccionado(null);
    setMostrarCarrito(false);
    setMostrarCheckout(false);
    setMostrarOpcionesPago(false);
  }

  window.addEventListener("popstate", manejarNavegacion);

  return () => {
    window.removeEventListener("popstate", manejarNavegacion);
  };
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
// Obtener categorías automáticamente desde las obras
const categorias = [
  ...new Set(
    productos
      .map((producto) => producto.categoria?.trim())
      .filter(Boolean)
  ),
];
// Detectar la categoría correspondiente a la URL
const categoriaActual = categorias.find(
  (categoria) =>
    crearSlug(categoria) === ruta.replace(/^\/|\/$/g, "")
);

// Si estamos en Inicio, mostrar todas.
// Si estamos en una categoría, mostrar solamente esa.
const categoriaFiltro =
  ruta === "/" ? null : categoriaActual || null;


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
// Abrir administrador o login
async function abrirLogin() {
  setMostrarAdmin(false);
  setMostrarRecuperar(false);
  setMostrarRestablecer(false);
  setMostrarCambiarPassword(false);
  setMostrarCheckout(false);
  setMostrarOpcionesPago(false);
  setMostrarCarrito(false);
  setProductoSeleccionado(null);

  const token = sessionStorage.getItem("adminToken");

  // Si no hay token, mostrar el login
  if (!token) {
    setMostrarLogin(true);
    return;
  }

  try {
    const respuesta = await fetch(`${API_URL}/api/validar-admin`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    // Si el token venció o no es válido
    if (respuesta.status === 401 || respuesta.status === 403) {
      sessionStorage.removeItem("adminToken");
      setMostrarLogin(true);
      return;
    }

    if (!respuesta.ok) {
      throw new Error("No se pudo validar la sesión");
    }

    const datos = await respuesta.json();

    if (!datos.ok) {
      sessionStorage.removeItem("adminToken");
      setMostrarLogin(true);
      return;
    }

    // Token válido: abrir administrador
    setMostrarLogin(false);
    setMostrarAdmin(true);

  } catch (error) {
    console.error("Error validando administrador:", error);
    alert("No se pudo comprobar la sesión. Intentá nuevamente.");
  }
}
function verCategoria(categoria) {
  const slug = crearSlug(categoria);

  window.history.pushState({}, "", `/${slug}`);

  setRuta(`/${slug}`);

  setProductoSeleccionado(null);
  setMostrarCarrito(false);
  setMostrarCheckout(false);
  setMostrarOpcionesPago(false);
}
// Volver a la página principal sin cerrar sesión
function volverAlInicio() {
  window.history.pushState({}, "", "/");
  setRuta("/");

  setMostrarAdmin(false);
  setMostrarLogin(false);
  setMostrarCambiarPassword(false);
  setMostrarRecuperar(false);
  setMostrarRestablecer(false);
  setMostrarCarrito(false);
  setMostrarCheckout(false);
  setMostrarOpcionesPago(false);
  setProductoSeleccionado(null);
  setVolverAAdmin(false);
}

// Cerrar sesión del administrador
function cerrarSesionAdmin() {
  sessionStorage.removeItem("adminToken");
  volverAlInicio();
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
///funcion opciones de pago

function enviarWhatsApp(datos) {

  const mensaje = `
Hola! Quisiera realizar un pedido.

DATOS DEL CLIENTE

Nombre: ${datos.nombre}
Email: ${datos.email}
Teléfono: ${datos.telefono}
Dirección: ${datos.direccion}

PEDIDO

${datos.carrito.map(producto =>
  `- ${producto.nombre} x${producto.cantidad} — $${(
    producto.precio * producto.cantidad
  ).toLocaleString("es-AR")}`
).join("\n")}

TOTAL: $${datos.total.toLocaleString("es-AR")}
`;

  const numero = "5491160369269";

  const url = `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;

  window.open(url, "_blank");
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
      onVolverInicio={volverAlInicio}
      onCerrarSesion={cerrarSesionAdmin}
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
      onWhatsApp={enviarWhatsApp}
      onMercadoPago={irAMercadoPago}
      onVolver={() => {
        setMostrarOpcionesPago(false);
        setMostrarCarrito(true);
      }}
    />
  );

  // Checkout
 // Checkout
} else if (mostrarCheckout) {
  contenido = (
    <Checkout
      carrito={carrito}
      total={total}
      cantidadTotal={cantidadTotal}
      linkMercadoPago={linksMercadoPago[cantidadTotal]}

      // Volver a los métodos de pago
      onVolver={() => {
        setMostrarCheckout(false);
        setMostrarOpcionesPago(true);
      }}

      // Volver directamente al carrito
      onVolverCarrito={() => {
        setMostrarCheckout(false);
        setMostrarOpcionesPago(false);
        setMostrarCarrito(true);
      }}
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
<Productos
  productos={productos}
  categorias={categorias}
  categoriaFiltro={categoriaFiltro}
  onVerDetalle={setProductoSeleccionado}
  onAgregar={agregarAlCarrito}
  onVerCategoria={verCategoria}
/>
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
  categorias={categorias}
  onVerCategoria={verCategoria}
/>

    <div className="contenidoPrincipal">
  {contenido}
</div>

      <Footer abrirLogin={abrirLogin} />

    </div>
  );
}

export default App;
