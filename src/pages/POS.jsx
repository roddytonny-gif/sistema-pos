import React, { useState, useEffect } from 'react';
import { getProductos } from '../services/productosService';
import { db } from '../firebase';
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  serverTimestamp,
} from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';

const POS = () => {
  const [productos, setProductos] = useState([]);
  const [ticket, setTicket] = useState([]);
  const [filtro, setFiltro] = useState('');
  const [productoSeleccionado, setProductoSeleccionado] = useState(null);
  const [showBuscar, setShowBuscar] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [nuevoProducto, setNuevoProducto] = useState({
    nombre: '',
    precio: '',
    categoria: 'bazar',
  });
  const [showInventario, setShowInventario] = useState(false);
  const [inventario, setInventario] = useState({});
  const [showGestion, setShowGestion] = useState(false);
  const [productoEditando, setProductoEditando] = useState(null);
  const [filtroEditar, setFiltroEditar] = useState('');
  const { user } = useAuth();

  // Cargar productos desde Firebase
  useEffect(() => {
    const cargarProductos = async () => {
      const lista = await getProductos();
      setProductos(lista);
      const init = {};
      lista.forEach((p) => (init[p.id] = 0));
      setInventario(init);
    };
    cargarProductos();
  }, []);

  // Filtrar productos para búsqueda
  const productosFiltrados = filtro
    ? productos.filter((p) =>
        p.nombre.toLowerCase().includes(filtro.toLowerCase())
      )
    : [];

  // Filtrar productos para edición
  const productosFiltradosEditar = filtroEditar
    ? productos.filter((p) =>
        p.nombre.toLowerCase().includes(filtroEditar.toLowerCase())
      )
    : productos;

  // Manejar teclas: Enter, Escape
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Enter' && productoSeleccionado) {
        e.preventDefault();
        agregarAlTicket(productoSeleccionado);
      }

      if (e.key === 'Escape') {
        if (showModal) {
          setShowModal(false);
          setNuevoProducto({ nombre: '', precio: '', categoria: 'bazar' });
        } else if (showInventario) {
          setShowInventario(false);
        } else if (showGestion) {
          setShowGestion(false);
          setProductoEditando(null);
          setFiltroEditar('');
        } else {
          setShowBuscar(false);
          setFiltro('');
          setProductoSeleccionado(null);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [productoSeleccionado, showModal, showInventario, showGestion]);

  // Abrir buscador al escribir
  useEffect(() => {
    if (filtro.length > 0) {
      setShowBuscar(true);
    } else {
      setShowBuscar(false);
    }
  }, [filtro]);

  // Función para agregar al ticket
  const agregarAlTicket = (producto) => {
    if (!producto) return;
    setTicket((prev) => {
      const existe = prev.find((item) => item.id === producto.id);
      if (existe) {
        return prev.map((item) =>
          item.id === producto.id
            ? { ...item, cantidad: item.cantidad + 1 }
            : item
        );
      } else {
        return [...prev, { ...producto, cantidad: 1 }];
      }
    });
    setFiltro('');
    setShowBuscar(false);
    setProductoSeleccionado(null);
  };

  // Seleccionar producto
  const seleccionarProducto = (producto) => {
    setProductoSeleccionado(producto);
  };

  // Agregar nuevo producto
  const handleAgregarProducto = async (e) => {
    e.preventDefault();
    if (!nuevoProducto.nombre || !nuevoProducto.precio) {
      alert('Nombre y precio son obligatorios');
      return;
    }

    try {
      await addDoc(collection(db, 'productos'), {
        ...nuevoProducto,
        precio: parseFloat(nuevoProducto.precio),
        fecha: serverTimestamp(),
      });
      setProductos((prev) => [
        ...prev,
        {
          id: Date.now(),
          ...nuevoProducto,
          precio: parseFloat(nuevoProducto.precio),
        },
      ]);
      alert('✅ Producto agregado');
      setNuevoProducto({ nombre: '', precio: '', categoria: 'bazar' });
      setShowModal(false);
    } catch (error) {
      console.error('Error al agregar producto:', error);
      alert('Error al guardar el producto');
    }
  };

  // Actualizar producto
  const handleActualizarProducto = async (e) => {
    e.preventDefault();
    if (!productoEditando.nombre || !productoEditando.precio) {
      alert('Nombre y precio son obligatorios');
      return;
    }

    try {
      const docRef = doc(db, 'productos', productoEditando.id);
      await updateDoc(docRef, {
        nombre: productoEditando.nombre,
        precio: parseFloat(productoEditando.precio),
        categoria: productoEditando.categoria,
      });

      setProductos((prev) =>
        prev.map((p) =>
          p.id === productoEditando.id
            ? { ...p, ...productoEditando, precio: parseFloat(productoEditando.precio) }
            : p
        )
      );

      alert('✅ Producto actualizado');
      setProductoEditando(null);
      setShowGestion(false);
      setFiltroEditar('');
    } catch (error) {
      console.error('Error al actualizar producto:', error);
      alert('Error al actualizar el producto');
    }
  };

  // Eliminar producto
  const handleEliminarProducto = async (id, nombre) => {
    if (!window.confirm(`¿Eliminar "${nombre}"?`)) return;

    try {
      const docRef = doc(db, 'productos', id);
      await deleteDoc(docRef);
      setProductos((prev) => prev.filter((p) => p.id !== id));
      setTicket((prev) => prev.filter((c) => c.id !== id));
      alert('🗑️ Producto eliminado');
    } catch (error) {
      console.error('Error al eliminar producto:', error);
      alert('Error al eliminar el producto');
    }
  };

  // Actualizar cantidad en inventario
  const actualizarInventario = (id, cantidad) => {
    setInventario((prev) => ({
      ...prev,
      [id]: Math.max(0, parseInt(cantidad) || 0),
    }));
  };

  // Finalizar inventario
  const finalizarInventario = () => {
    const faltantes = productos
      .map((p) => {
        const sistema = ticket.find((c) => c.id === p.id)?.cantidad || 0;
        const fisico = inventario[p.id] || 0;
        return {
          nombre: p.nombre,
          enSistema: sistema,
          enTienda: fisico,
          diferencia: fisico - sistema,
        };
      })
      .filter((i) => i.diferencia !== 0);

    let mensaje = '✅ Inventario finalizado\n\n';
    if (faltantes.length === 0) {
      mensaje += 'No hay diferencias entre sistema y tienda.';
    } else {
      mensaje += 'Productos con diferencia:\n';
      faltantes.forEach((f) => {
        mensaje += `\n${f.nombre}\n`;
        mensaje += `  Sistema: ${f.enSistema} | Tienda: ${f.enTienda}\n`;
        mensaje += `  Diferencia: ${f.diferencia > 0 ? '+' : ''}${f.diferencia}\n`;
      });
    }

    alert(mensaje);
    setShowInventario(false);
  };

  // Calcular totales
  const subtotal = ticket.reduce((sum, item) => sum + item.precio * item.cantidad, 0);
  const totalDescuento = 0;
  const total = subtotal - totalDescuento;

  // Finalizar venta
  const finalizarVenta = async () => {
    if (ticket.length === 0) return;

    try {
      await addDoc(collection(db, 'ventas'), {
        items: ticket,
        subtotal,
        descuento: totalDescuento,
        total,
        usuario: user?.email || user?.username,
        fecha: serverTimestamp(),
      });

      alert(`✅ Venta finalizada\nTotal: S/ ${total.toFixed(2)}`);
      setTicket([]);
    } catch (error) {
      console.error('Error al guardar venta:', error);
      alert('Error al guardar la venta');
    }
  };

  return (
    <div style={styles.container}>
      {/* Header fijo */}
      <div style={styles.header}>
        <h1>Punto de Venta</h1>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button onClick={() => setShowModal(true)} style={styles.botonAgregar}>
            + Agregar
          </button>
          <button onClick={() => setShowGestion(true)} style={styles.botonGestion}>
            ✏️ Editar
          </button>
          <button onClick={() => setShowInventario(true)} style={styles.botonInventario}>
            📦 Inventario
          </button>
          <div style={styles.userBadge}>
            👤 {user?.email || 'Usuario'}
          </div>
        </div>
      </div>

      {/* Buscador principal */}
      <div style={styles.busqueda}>
        <input
          type="text"
          placeholder="Código del Producto..."
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
          style={styles.input}
          autoFocus
        />
        <button
          onClick={() => {
            setFiltro('');
            setShowBuscar(false);
          }}
          style={styles.botonLimpiar}
        >
          ✕
        </button>
      </div>

      {/* Modal de búsqueda */}
      {showBuscar && (
        <div style={styles.modalBuscar}>
          <div style={styles.modalContentBuscar}>
            <div style={styles.tituloBuscar}>BUSQUEDA</div>
            <div style={styles.descripcionBuscar}>
              Teclee las primeras letras del producto...
            </div>
            <table style={styles.tablaBuscar}>
              <thead>
                <tr>
                  <th>Descripción del Producto</th>
                  <th>Precio Venta</th>
                  <th>Departamento</th>
                </tr>
              </thead>
              <tbody>
                {productosFiltrados.length === 0 ? (
                  <tr>
                    <td colSpan="3" style={styles.noResultados}>
                      No hay productos que coincidan con la búsqueda
                    </td>
                  </tr>
                ) : (
                  productosFiltrados.map((prod) => (
                    <tr
                      key={prod.id}
                      style={{
                        backgroundColor: productoSeleccionado?.id === prod.id ? '#007bff' : 'white',
                        color: productoSeleccionado?.id === prod.id ? 'white' : 'black',
                        cursor: 'pointer',
                      }}
                      onClick={() => seleccionarProducto(prod)}
                    >
                      <td>{prod.nombre}</td>
                      <td style={{ color: 'green', fontWeight: 'bold' }}>S/ {prod.precio.toFixed(2)}</td>
                      <td>bazar</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            <div style={styles.botonesBuscar}>
              <button
                style={styles.botonAceptar}
                onClick={() => {
                  if (productoSeleccionado) {
                    agregarAlTicket(productoSeleccionado);
                  }
                }}
              >
                ✓ ENTER - Aceptar
              </button>
              <button
                style={styles.botonCancelar}
                onClick={() => {
                  setShowBuscar(false);
                  setFiltro('');
                  setProductoSeleccionado(null);
                }}
              >
                ← ESC - Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Ticket */}
      <div style={styles.ticketContainer}>
        <div style={styles.ticketHeader}>
          <h3>Ticket 1</h3>
        </div>
        <table style={styles.ticketTabla}>
          <thead>
            <tr>
              <th>Código</th>
              <th>Descripción</th>
              <th>Precio</th>
              <th>Cant.</th>
              <th>Importe</th>
              <th>Existencia</th>
            </tr>
          </thead>
          <tbody>
            {ticket.length === 0 ? (
              <tr>
                <td colSpan="6" style={styles.noResultados}>
                  No hay productos en el ticket
                </td>
              </tr>
            ) : (
              ticket.map((item, index) => (
                <tr
                  key={item.id}
                  style={{
                    backgroundColor: index === ticket.length - 1 ? '#d4edda' : 'white',
                    borderBottom: '1px solid #ddd',
                  }}
                >
                  <td>{item.codigo || ''}</td>
                  <td>{item.nombre}</td>
                  <td style={{ color: 'green', fontWeight: 'bold' }}>S/ {item.precio.toFixed(2)}</td>
                  <td>{item.cantidad}</td>
                  <td style={{ color: 'green', fontWeight: 'bold' }}>
                    S/ {(item.precio * item.cantidad).toFixed(2)}
                  </td>
                  <td>{item.existencia || ''}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Total */}
      <div style={styles.total}>
        <div>Subtotal: S/ {subtotal.toFixed(2)}</div>
        <div style={{ fontWeight: 'bold', fontSize: '1.5rem' }}>
          Total: S/ {total.toFixed(2)}
        </div>
      </div>

      {/* Botones */}
      <div style={styles.botones}>
        <button style={styles.botonCobrar} onClick={finalizarVenta}>
          F12 - Cobrar
        </button>
        <button style={styles.botonReimprimir}>
          Reimprimir Último Ticket
        </button>
      </div>

      {/* Modal: Agregar Producto */}
      {showModal && (
        <div style={styles.modal}>
          <div style={styles.modalContent}>
            <h3>Agregar Nuevo Producto</h3>
            <form onSubmit={handleAgregarProducto}>
              <div style={styles.formGroup}>
                <label>Nombre:</label>
                <input
                  type="text"
                  value={nuevoProducto.nombre}
                  onChange={(e) =>
                    setNuevoProducto({
                      ...nuevoProducto,
                      nombre: e.target.value,
                    })
                  }
                  style={styles.inputModal}
                  required
                />
              </div>
              <div style={styles.formGroup}>
                <label>Precio (S/.):</label>
                <input
                  type="number"
                  step="0.01"
                  value={nuevoProducto.precio}
                  onChange={(e) =>
                    setNuevoProducto({
                      ...nuevoProducto,
                      precio: e.target.value,
                    })
                  }
                  style={styles.inputModal}
                  required
                />
              </div>
              <div style={styles.formGroup}>
                <label>Categoría:</label>
                <select
                  value={nuevoProducto.categoria}
                  onChange={(e) =>
                    setNuevoProducto({
                      ...nuevoProducto,
                      categoria: e.target.value,
                    })
                  }
                  style={styles.inputModal}
                >
                  <option value="bazar">Bazar</option>
                  <option value="bebidas">Bebidas</option>
                  <option value="snacks">Snacks</option>
                </select>
              </div>
              <div style={styles.modalButtons}>
                <button type="submit" style={styles.botonAceptar}>
                  Guardar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setNuevoProducto({
                      nombre: '',
                      precio: '',
                      categoria: 'bazar',
                    });
                  }}
                  style={styles.botonCancelar}
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Inventario */}
      {showInventario && (
        <div style={styles.modal}>
          <div style={styles.modalContent}>
            <h3>📦 Tomar Inventario</h3>
            <p style={{ fontSize: '0.9rem', color: '#666' }}>
              Registra la cantidad física de cada producto en tienda
            </p>
            <div style={styles.inventarioLista}>
              {productos.map((p) => (
                <div key={p.id} style={styles.inventarioItem}>
                  <div style={{ flex: 1 }}>
                    {p.nombre}
                    <br />
                    <small>S/ {p.precio.toFixed(2)}</small>
                  </div>
                  <input
                    type="number"
                    value={inventario[p.id] || 0}
                    onChange={(e) => actualizarInventario(p.id, e.target.value)}
                    style={styles.inputInventario}
                    min="0"
                  />
                </div>
              ))}
            </div>
            <div style={styles.modalButtons}>
              <button onClick={finalizarInventario} style={styles.botonAceptar}>
                Finalizar Inventario
              </button>
              <button
                onClick={() => setShowInventario(false)}
                style={styles.botonCancelar}
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Editar Productos */}
      {showGestion && (
        <div style={styles.modal}>
          <div style={styles.modalContent}>
            <h3>✏️ Editar Productos</h3>
            <p style={{ fontSize: '0.9rem', color: '#666' }}>
              Edita o elimina productos del catálogo
            </p>
            <div style={styles.busquedaModal}>
              <input
                type="text"
                placeholder="Buscar producto..."
                value={filtroEditar}
                onChange={(e) => setFiltroEditar(e.target.value)}
                style={styles.inputBuscar}
              />
              <button
                onClick={() => setFiltroEditar('')}
                style={styles.botonLimpiar}
              >
                ✕
              </button>
            </div>
            <div style={styles.gestionLista}>
              {productosFiltradosEditar.length === 0 ? (
                <p style={styles.noResultados}>No se encontraron productos</p>
              ) : (
                productosFiltradosEditar.map((p) => (
                  <div key={p.id} style={styles.gestionItem}>
                    <div style={{ flex: 1 }}>
                      <strong>{p.nombre}</strong>
                      <br />
                      <small>S/ {p.precio.toFixed(2)} - {p.categoria}</small>
                    </div>
                    <div style={{ display: 'flex', gap: '5px' }}>
                      <button
                        onClick={() => setProductoEditando(p)}
                        style={styles.botonEditar}
                      >
                        ✏️
                      </button>
                      <button
                        onClick={() => handleEliminarProducto(p.id, p.nombre)}
                        style={styles.botonEliminar}
                      >
                        ×
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div style={styles.modalButtons}>
              <button
                onClick={() => setShowGestion(false)}
                style={styles.botonCancelar}
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Edición Individual */}
      {productoEditando && (
        <div style={styles.modal}>
          <div style={styles.modalContent}>
            <h3>✏️ Editar Producto</h3>
            <form onSubmit={handleActualizarProducto}>
              <div style={styles.formGroup}>
                <label>Nombre:</label>
                <input
                  type="text"
                  value={productoEditando.nombre}
                  onChange={(e) =>
                    setProductoEditando({
                      ...productoEditando,
                      nombre: e.target.value,
                    })
                  }
                  style={styles.inputModal}
                  required
                />
              </div>
              <div style={styles.formGroup}>
                <label>Precio (S/.):</label>
                <input
                  type="number"
                  step="0.01"
                  value={productoEditando.precio}
                  onChange={(e) =>
                    setProductoEditando({
                      ...productoEditando,
                      precio: e.target.value,
                    })
                  }
                  style={styles.inputModal}
                  required
                />
              </div>
              <div style={styles.formGroup}>
                <label>Categoría:</label>
                <select
                  value={productoEditando.categoria}
                  onChange={(e) =>
                    setProductoEditando({
                      ...productoEditando,
                      categoria: e.target.value,
                    })
                  }
                  style={styles.inputModal}
                >
                  <option value="bazar">Bazar</option>
                  <option value="bebidas">Bebidas</option>
                  <option value="snacks">Snacks</option>
                </select>
              </div>
              <div style={styles.modalButtons}>
                <button type="submit" style={styles.botonAceptar}>
                  Guardar Cambios
                </button>
                <button
                  type="button"
                  onClick={() => setProductoEditando(null)}
                  style={styles.botonCancelar}
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

// Estilos
const styles = {
  container: {
    padding: '20px',
    fontFamily: 'Arial, sans-serif',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    height: '100vh',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
  },
  userBadge: {
    backgroundColor: '#007bff',
    color: 'white',
    padding: '5px 10px',
    borderRadius: '4px',
  },
  botonAgregar: {
    padding: '8px 12px',
    backgroundColor: '#8e44ad',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '0.9rem',
    marginRight: '10px',
  },
  botonGestion: {
    padding: '8px 12px',
    backgroundColor: '#3498db',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '0.9rem',
    marginRight: '10px',
  },
  botonInventario: {
    padding: '8px 12px',
    backgroundColor: '#f39c12',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '0.9rem',
  },
  busqueda: {
    display: 'flex',
    gap: '10px',
    marginBottom: '10px',
  },
  input: {
    flex: 1,
    padding: '10px',
    border: '1px solid #ccc',
    borderRadius: '4px',
    fontSize: '1.1rem',
    height: '40px',
  },
  botonLimpiar: {
    padding: '10px',
    backgroundColor: '#e74c3c',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    width: '30px',
    height: '30px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBuscar: {
    position: 'fixed',
    top: '50px',
    left: '50%',
    transform: 'translateX(-50%)',
    zIndex: 1000,
    width: '500px',
    maxHeight: '500px',
    overflowY: 'auto',
    boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
  },
  modalContentBuscar: {
    backgroundColor: 'white',
    padding: '20px',
    borderRadius: '8px',
    width: '100%',
  },
  tituloBuscar: {
    backgroundColor: '#007bff',
    color: 'white',
    padding: '10px',
    textAlign: 'center',
    borderTopLeftRadius: '6px',
    borderTopRightRadius: '6px',
    fontSize: '1.1rem',
  },
  descripcionBuscar: {
    padding: '10px',
    fontSize: '0.8rem',
    color: '#666',
    textAlign: 'center',
  },
  tablaBuscar: {
    width: '100%',
    borderCollapse: 'collapse',
    margin: '10px 0',
  },
  th: {
    padding: '10px',
    borderBottom: '1px solid #ddd',
    textAlign: 'left',
    backgroundColor: '#f9f9f9',
  },
  td: {
    padding: '10px',
    borderBottom: '1px solid #eee',
    textAlign: 'left',
  },
  noResultados: {
    padding: '20px',
    textAlign: 'center',
    color: '#999',
    fontStyle: 'italic',
  },
  botonesBuscar: {
    display: 'flex',
    gap: '10px',
    marginTop: '10px',
  },
  botonAceptar: {
    flex: 1,
    padding: '10px',
    backgroundColor: '#27ae60',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
  },
  botonCancelar: {
    flex: 1,
    padding: '10px',
    backgroundColor: '#e74c3c',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
  },
  ticketContainer: {
    width: '100%',
    maxHeight: '300px',
    overflowY: 'auto',
    backgroundColor: 'white',
    border: '1px solid #ddd',
    borderRadius: '6px',
    boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
    marginTop: '10px',
  },
  ticketHeader: {
    padding: '10px',
    backgroundColor: '#007bff',
    color: 'white',
    textAlign: 'center',
    borderTopLeftRadius: '6px',
    borderTopRightRadius: '6px',
    fontSize: '1.1rem',
  },
  ticketTabla: {
    width: '100%',
    borderCollapse: 'collapse',
    margin: '10px 0',
  },
  total: {
    marginTop: '15px',
    fontSize: '1rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '5px',
  },
  botones: {
    display: 'flex',
    gap: '10px',
    marginTop: '20px',
  },
  botonCobrar: {
    flex: 1,
    padding: '12px',
    backgroundColor: '#27ae60',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontWeight: 'bold',
  },
  botonReimprimir: {
    padding: '12px',
    backgroundColor: '#3498db',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
  },
  modal: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  modalContent: {
    backgroundColor: 'white',
    padding: '20px',
    borderRadius: '8px',
    width: '500px',
    maxWidth: '90vw',
  },
  formGroup: {
    marginBottom: '15px',
  },
  inputModal: {
    width: '100%',
    padding: '8px',
    border: '1px solid #ccc',
    borderRadius: '4px',
    marginTop: '5px',
  },
  inputBuscar: {
    flex: 1,
    padding: '8px',
    border: '1px solid #ccc',
    borderRadius: '4px',
    fontSize: '1rem',
  },
  busquedaModal: {
    display: 'flex',
    gap: '10px',
    marginBottom: '15px',
  },
  inputInventario: {
    width: '80px',
    padding: '8px',
    border: '1px solid #ccc',
    borderRadius: '4px',
  },
  inventarioLista: {
    maxHeight: '400px',
    overflowY: 'auto',
    marginTop: '10px',
    marginBottom: '20px',
  },
  inventarioItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '10px 0',
    borderBottom: '1px solid #eee',
  },
  gestionLista: {
    maxHeight: '400px',
    overflowY: 'auto',
    marginTop: '10px',
    marginBottom: '20px',
  },
  gestionItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '10px 0',
    borderBottom: '1px solid #eee',
  },
  botonEditar: {
    width: '30px',
    height: '30px',
    backgroundColor: '#3498db',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '1rem',
  },
  botonEliminar: {
    width: '30px',
    height: '30px',
    backgroundColor: '#e74c3c',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '1rem',
  },
  modalButtons: {
    display: 'flex',
    gap: '10px',
    marginTop: '20px',
  },
  botonCancelar: {
    flex: 1,
    padding: '10px',
    backgroundColor: '#e74c3c',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
  },
};

export default POS;