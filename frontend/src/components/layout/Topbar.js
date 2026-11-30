import React, { useState, useEffect } from 'react';
import io from 'socket.io-client';
import { useAuth, ROLE_LABELS } from '../../context/AuthContext';
import { usePreferences } from '../../context/PreferencesContext';
import { useNavigate } from 'react-router-dom';
import { notificationsAPI } from '../../utils/api';

export default function Topbar({ title, onMenuClick }) {
  const { user } = useAuth();
  const { theme, fontSize, toggleTheme, changeFontSize } = usePreferences();
  const navigate = useNavigate();
  const [showSettings, setShowSettings] = useState(false);
  const [showNotif, setShowNotif] = useState(false);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    if (user) {
      loadNotifications();
      const interval = setInterval(loadNotifications, 30000);

      const token = localStorage.getItem('token');
      const socket = io(process.env.REACT_APP_API_URL || 'http://localhost:5000', {
        auth: { token }
      });

      socket.on('new_notification', (notif) => {
        setNotifications(prev => {
          if (prev.some(n => n.id === notif.id)) return prev;
          return [notif, ...prev];
        });
      });

      return () => {
        clearInterval(interval);
        socket.disconnect();
      };
    }
  }, [user]);

  const loadNotifications = async () => {
    try {
      const res = await notificationsAPI.getAll();
      setNotifications(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAsRead = async (id) => {
    try {
      await notificationsAPI.markAsRead(id);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
    } catch (err) {
      console.error(err);
    }
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;
  const avatarIsImage = user?.avatar && String(user.avatar).startsWith('/uploads/');
  const avatarInitials = user?.name
    ? user.name.split(' ').filter(Boolean).map(part => part[0]).slice(0, 2).join('').toUpperCase()
    : '?';

  return (
    <header className="topbar">
      <button
        className="topbar-menu-btn mobile-only"
        onClick={onMenuClick}
        aria-label="Abrir menu"
        title="Abrir menu"
      >
        <span className="material-symbols-outlined">menu</span>
      </button>
      {title && <h1 className="topbar-title">{title}</h1>}

      <div className="topbar-right">
        <button 
          className="topbar-icon-btn" 
          title="Notificações"
          onClick={() => {
            setShowNotif(!showNotif);
            setShowSettings(false);
          }}
        >
          <span className="material-symbols-outlined">notifications</span>
          {unreadCount > 0 && <span className="notif-badge">{unreadCount}</span>}
        </button>
        <button
          className="topbar-icon-btn"
          onClick={() => {
            setShowSettings(!showSettings);
            setShowNotif(false);
          }}
          title="Configurações"
        >
          <span className="material-symbols-outlined">settings</span>
        </button>
        <button
          className="topbar-user"
          onClick={() => navigate('/profile')}
          title="Perfil"
        >
          <div className="avatar sm" style={{ overflow: 'hidden', background: 'var(--avatar-gradient)' }}>
            {avatarIsImage ? (
              <img src={user.avatar} alt={user.name || 'Usuário'} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            ) : (
              <span>{avatarInitials}</span>
            )}
          </div>
          <span>{user?.name?.split(' ')[0]}</span>
        </button>
      </div>

      {/* NOTIFICATIONS MODAL */}
      {showNotif && (
        <div className="settings-dropdown" style={{ right: '120px', width: '300px' }}>
          <div className="settings-section">
            <div className="settings-title" style={{ display: 'flex', justifyContent: 'space-between' }}>
              Notificações
              {unreadCount > 0 && (
                <button 
                  onClick={async () => {
                    await notificationsAPI.markAllAsRead();
                    loadNotifications();
                  }}
                  style={{ fontSize: '12px', background: 'none', border: 'none', color: 'var(--accent-blue)', cursor: 'pointer' }}
                >
                  Marcar todas como lidas
                </button>
              )}
            </div>
            
            <div className="settings-item" style={{ flexDirection: 'column', gap: '8px', maxHeight: '300px', overflowY: 'auto', alignItems: 'flex-start' }}>
              {notifications.length === 0 ? (
                <span style={{ fontSize: '14px', color: 'var(--text-muted)' }}>Nenhuma notificação.</span>
              ) : (
                notifications.map(notif => {
                  const lowerContent = notif.content.toLowerCase();
                  const isDeadline = lowerContent.includes('prazo') || lowerContent.includes('encerra');
                  const isMessage = lowerContent.startsWith('nova mensagem de');
                  return (
                  <div 
                    key={notif.id} 
                    onClick={async () => {
                      if (!notif.isRead) {
                        await handleMarkAsRead(notif.id);
                      }
                      setShowNotif(false);
                      const projId = notif.projectId || notif.project?.id;
                      const taskId = notif.taskId || notif.task?.id;
                      if (isMessage) {
                        const match = notif.content.match(/^Nova mensagem de ([^:]+):/i);
                        const senderName = notif.senderName || (match ? match[1].trim() : null);
                        navigate('/team', {
                          state: {
                            openChatUserId: notif.senderId || null,
                            openChatUserName: senderName
                          }
                        });
                      } else if (projId) {
                        navigate(`/projects/${projId}`);
                      } else if (taskId) {
                        navigate('/tasks');
                      }
                    }}
                    style={{ 
                      padding: '10px', 
                      background: notif.isRead ? 'transparent' : (isDeadline ? 'var(--status-amber-bg)' : 'var(--bg-card)'),
                      borderRadius: '6px', 
                      width: '100%', 
                      cursor: 'pointer',
                      borderLeft: notif.isRead ? '3px solid transparent' : (isDeadline ? '3px solid var(--accent-amber)' : '3px solid var(--accent-blue)'),
                      opacity: notif.isRead ? 0.7 : 1,
                      transition: 'background 0.2s',
                      display: 'flex',
                      gap: '10px',
                      alignItems: 'flex-start'
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.background = isDeadline ? 'rgba(245, 158, 11, 0.2)' : 'var(--bg-input)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = notif.isRead ? 'transparent' : (isDeadline ? 'var(--status-amber-bg)' : 'var(--bg-card)'); }}
                  >
                    <span className="material-symbols-outlined" style={{ 
                      fontSize: '20px', 
                      color: isDeadline ? 'var(--accent-amber)' : 'var(--accent-blue)',
                      marginTop: '2px'
                    }}>
                      {isDeadline ? 'alarm_on' : isMessage ? 'chat' : 'assignment_ind'}
                    </span>
                    <div style={{ flex: 1 }}>
                      <div style={{ 
                        fontSize: '13px', 
                        marginBottom: '4px',
                        color: isDeadline && !notif.isRead ? 'var(--accent-amber)' : 'var(--text-primary)',
                        fontWeight: isDeadline && !notif.isRead ? 600 : 400
                      }}>
                        {notif.content}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{new Date(notif.createdAt).toLocaleString()}</div>
                    </div>
                  </div>
                )})
              )}
            </div>
          </div>
          <button className="settings-close" onClick={() => setShowNotif(false)}>✕ Fechar</button>
        </div>
      )}

      {/* SETTINGS MODAL */}
      {showSettings && (
        <div className="settings-dropdown">
          <div className="settings-section">
            <div className="settings-title">Acessibilidade</div>
            
            <div className="settings-item">
              <label className="settings-label">Tamanho da Fonte</label>
              <div className="font-size-controls">
                <button
                  className={`font-btn ${fontSize === 'small' ? 'active' : ''}`}
                  onClick={() => changeFontSize('small')}
                  title="Diminuir fonte"
                >
                  A-
                </button>
                <span className="font-indicator">{fontSize === 'small' ? 'Pequeno' : fontSize === 'large' ? 'Grande' : 'Médio'}</span>
                <button
                  className={`font-btn ${fontSize === 'large' ? 'active' : ''}`}
                  onClick={() => changeFontSize('large')}
                  title="Aumentar fonte"
                >
                  A+
                </button>
              </div>
            </div>
          </div>

          <div className="settings-divider"></div>

          <div className="settings-section">
            <div className="settings-title">Aparência</div>
            
            <div className="settings-item">
              <label className="settings-label">Tema</label>
              <div className="theme-toggle">
                <button
                  className={`theme-btn ${theme === 'dark' ? 'active' : ''}`}
                  onClick={toggleTheme}
                  title="Tema escuro"
                  style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>dark_mode</span> Escuro
                </button>
                <button
                  className={`theme-btn ${theme === 'light' ? 'active' : ''}`}
                  onClick={toggleTheme}
                  title="Tema claro"
                  style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>light_mode</span> Claro
                </button>
              </div>
            </div>
          </div>

          <button
            className="settings-close"
            onClick={() => setShowSettings(false)}
          >
            ✕ Fechar
          </button>
        </div>
      )}

      {/* Fechar modal ao clicar fora */}
      {(showSettings || showNotif) && (
        <div
          className="settings-overlay"
          onClick={() => {
            setShowSettings(false);
            setShowNotif(false);
          }}
        />
      )}
    </header>
  );
}
