import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Dashboard = () => {
  const { user, logout } = useAuth();

  return (
    <div style={{ padding: '20px' }}>
      <h1>Dashboard</h1>
      <p>Bienvenido, {user?.username} 🎉</p>

      {/* ✅ Botón para ir al Punto de Venta */}
      <Link to="/pos">
        <button style={styles.button}>Ir al Punto de Venta</button>
      </Link>

      <button onClick={logout} style={styles.logout}>Salir</button>
    </div>
  );
};

const styles = {
  button: {
    padding: '10px 20px',
    fontSize: '1.2rem',
    backgroundColor: '#27ae60',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    marginRight: '10px',
  },
  logout: {
    padding: '10px 20px',
    fontSize: '1.2rem',
    backgroundColor: '#e74c3c',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
  },
};

export default Dashboard;