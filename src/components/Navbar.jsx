import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout } = useAuth();

  return (
    <nav style={styles.nav}>
      <div style={styles.left}>
        <Link to="/dashboard" style={styles.logo}>
          Sistema POS
        </Link>
        <Link to="/dashboard" style={styles.link}>Dashboard</Link>
        <Link to="/pos" style={styles.link}>Punto de Venta</Link>
      </div>
      <div style={styles.right}>
        <span style={styles.user}>👤 {user?.username}</span>
        <button onClick={logout} style={styles.logout}>
          Salir
        </button>
      </div>
    </nav>
  );
};

const styles = {
  nav: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '10px 20px',
    backgroundColor: '#007bff',
    color: 'white',
  },
  left: { display: 'flex', alignItems: 'center', gap: '20px' },
  right: { display: 'flex', alignItems: 'center', gap: '10px' },
  logo: { color: 'white', textDecoration: 'none', fontWeight: 'bold', fontSize: '1.2rem' },
  link: { color: 'white', textDecoration: 'none' },
  user: { fontWeight: 'bold' },
  logout: { padding: '5px 10px', border: 'none', borderRadius: '4px', cursor: 'pointer' },
};

export default Navbar;