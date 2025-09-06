import React from 'react';
import { useAuth } from '../context/AuthContext';

export default function Home() {
  const { user, logout } = useAuth();

  return (
    <div style={{ padding: 24 }}>
      <h2>Home 🏠</h2>
      <p>Bienvenido{user ? `, ${user.name}` : ''}.</p>
      <button onClick={logout}>Cerrar sesión</button>
    </div>
  );
}
