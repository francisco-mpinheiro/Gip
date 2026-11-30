import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth, ROLE_LABELS } from '../../context/AuthContext';

const navItems = [
  { path: '/dashboard', icon: 'bi bi-grid', label: 'Dashboard' },
  { path: '/projects', icon: 'bi bi-folder', label: 'Projetos' },
  { path: '/tasks', icon: 'bi bi-check2-square', label: 'Tarefas' },
  { path: '/performance', icon: 'bi bi-graph-up', label: 'Desempenho' },
  { path: '/team', icon: 'bi bi-people', label: 'Equipe' },
  { path: '/users', icon: 'bi bi-shield-lock', label: 'Usuários', adminOnly: true },
];

export default function Sidebar({ isOpen, onClose }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const visibleItems = navItems.filter(item => {
    if (item.adminOnly) return ['admin_platform', 'admin_company'].includes(user?.role);
    return true;
  });

  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon" style={{ background: '#191e29', border: '1px solid var(--sidebar-border)', padding: 0, overflow: 'hidden' }}>
          <img
            src="/logo-gip.png"
            alt="GIP"
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        </div>
        <div className="sidebar-logo-text">
          <strong>GIP</strong>
        </div>
      </div>

      <nav className="sidebar-nav">
        {visibleItems.map(item => (
          <button
            key={item.path}
            className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
            onClick={() => navigate(item.path)}
          >
            <i className={item.icon}></i>
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="sidebar-footer">
        
        <button
          className="sidebar-logout-btn"
          onClick={logout}
          title="Fazer logout"
        >
          <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>logout</span>
          <span>Sair</span>
        </button>
      </div>
    </aside>
  );
}
