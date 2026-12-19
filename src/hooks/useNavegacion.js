
import { useState, useEffect } from "react";

function useNavegacion() {
  const [ruta, setRuta] = useState(window.location.pathname);

  const [productoSeleccionado, setProductoSeleccionado] = useState(null);

  const [mostrarCheckout, setMostrarCheckout] = useState(false);
  const [mostrarOpcionesPago, setMostrarOpcionesPago] = useState(false);
  const [mostrarLogin, setMostrarLogin] = useState(false);
  const [mostrarAdmin, setMostrarAdmin] = useState(false);
  const [mostrarRecuperar, setMostrarRecuperar] = useState(false);
  const [mostrarRestablecer, setMostrarRestablecer] = useState(false);
  const [mostrarCambiarPassword, setMostrarCambiarPassword] = useState(false);
  const [mostrarCarrito, setMostrarCarrito] = useState(false);
  const [volverAAdmin, setVolverAAdmin] = useState(false);

  // Escuchar atrás y adelante del navegador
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

  return {
    ruta,
    setRuta,

    productoSeleccionado,
    setProductoSeleccionado,

    mostrarCheckout,
    setMostrarCheckout,

    mostrarOpcionesPago,
    setMostrarOpcionesPago,

    mostrarLogin,
    setMostrarLogin,

    mostrarAdmin,
    setMostrarAdmin,

    mostrarRecuperar,
    setMostrarRecuperar,

    mostrarRestablecer,
    setMostrarRestablecer,

    mostrarCambiarPassword,
    setMostrarCambiarPassword,

    mostrarCarrito,
    setMostrarCarrito,

    volverAAdmin,
    setVolverAAdmin,
  };
}

export default useNavegacion;
