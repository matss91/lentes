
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

  // Agregar obra o aumentar cantidad
  function agregarAlCarrito(producto) {
    setCarrito((carritoActual) => {
      const productoExistente = carritoActual.find(
        (item) => item.id === producto.id
      );

      const cantidadActual = productoExistente
        ? productoExistente.cantidad
        : 0;

      const stockDisponible = producto.stockDisponible;

      if (
        !Number.isSafeInteger(stockDisponible) ||
        stockDisponible <= 0
      ) {
        alert("Esta obra no tiene stock disponible.");
        return carritoActual;
      }

      if (cantidadActual >= stockDisponible) {
        alert("No hay más unidades disponibles para agregar.");
        return carritoActual;
      }

      if (productoExistente) {
        return carritoActual.map((item) =>
          item.id === producto.id
            ? { ...item, cantidad: item.cantidad + 1 }
            : item
        );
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
// Precio total
const total = carrito.reduce(
  (totalCarrito, producto) => {
    const precioFinal =
      producto.oferta === true &&
      Number(producto.precioOferta) > 0
        ? Number(producto.precioOferta)
        : Number(producto.precio);

    return totalCarrito + precioFinal * producto.cantidad;
  },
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
