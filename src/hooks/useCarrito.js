
import { useState, useEffect } from "react";

function useCarrito() {

  // Recuperar carrito guardado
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

  // Guardar carrito cada vez que cambia
useEffect(() => {
  try {
    localStorage.setItem("carrito", JSON.stringify(carrito));
  } catch (error) {
    console.error("Error guardando el carrito:", error);
  }
}, [carrito]);

  // Agregar obra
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

  // Eliminar obra
  function eliminarDelCarrito(id) {
    setCarrito((carritoActual) =>
      carritoActual.filter((item) => item.id !== id)
    );
  }

  // Cantidad total
  const cantidadTotal = carrito.reduce(
    (cantidad, producto) => cantidad + producto.cantidad,
    0
  );

  // Precio total
  const total = carrito.reduce(
    (totalCarrito, producto) =>
      totalCarrito + producto.precio * producto.cantidad,
    0
  );

  return {
    carrito,
    agregarAlCarrito,
    quitarDelCarrito,
    eliminarDelCarrito,
    cantidadTotal,
    total,
  };
}

export default useCarrito;
