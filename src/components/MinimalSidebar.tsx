/**
 * MinimalSidebar — ChatGPT-style collapsible sidebar
 *
 * Features:
 * - Collapsible (toggle button)
 * - Chat history with titles
 * - New chat button
 * - Session management
 * - Minimalist design
 * - Mobile responsive
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChevronLeft,
  Search,
  Menu,
  Trash2,
} from 'lucide-react';
import { User as FirebaseUser } from 'firebase/auth';
import { getUserSessions, deleteSession } from '../lib/sessionManager';
import { loadAccountChatSessions } from '../lib/accountPersistence';
import { signOut } from '../lib/firebase';
import { useNavigate } from 'react-router-dom';

interface MinimalSidebarProps {
  user: FirebaseUser | null;
  currentSessionId?: string;
  onNewChat: () => void;
  onSelectSession?: (sessionId: string) => void;
  onOpenLibrary?: () => void;
  className?: string;
}

export default function MinimalSidebar({
  user,
  currentSessionId,
  onNewChat,
  onSelectSession,
  onOpenLibrary,
  className = '',
}: MinimalSidebarProps) {
  const [isOpen, setIsOpen] = useState(true);
  const [sessions, setSessions] = useState<SidebarSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const [showAccount, setShowAccount] = useState(false);
  const [chatActive, setChatActive] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [hoveredItem, setHoveredItem] = useState<string | null>(null);
  const [hoveredSession, setHoveredSession] = useState<string | null>(null);
  const navigate = useNavigate();

  // Detect mobile
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
      if (window.innerWidth < 768) {
        setIsOpen(false);
      }
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Listen for chat-active / chat-idle events
  useEffect(() => {
    const onActive = () => setChatActive(true);
    const onIdle = () => setChatActive(false);
    window.addEventListener('blackai:chat-active', onActive);
    window.addEventListener('blackai:chat-idle', onIdle);
    return () => {
      window.removeEventListener('blackai:chat-active', onActive);
      window.removeEventListener('blackai:chat-idle', onIdle);
    };
  }, []);

  // Auto-hide when chat becomes active, re-expand when idle
  useEffect(() => {
    if (chatActive) {
      setIsOpen(false);
    } else {
      setIsOpen(true);
    }
  }, [chatActive]);

  // Load chat sessions
  useEffect(() => {
    if (!user) {
      setSessions([]);
      setLoading(false);
      return;
    }
    loadSessions();
  }, [user]);

  const loadSessions = async () => {
    if (!user) return;

    setLoading(true);
    try {
      const userSessions = getUserSessions(user.uid)
        .slice(-20)
        .reverse()
        .map((session) => ({
          id: session.id,
          title: session.title,
          lastMessage: session.messages[session.messages.length - 1]?.content || '',
          timestamp: session.updatedAt,
          messageCount: session.messages.length,
        }));
      setSessions(userSessions);
      const remoteSessions = await loadAccountChatSessions(user.uid);
      if (remoteSessions.length > 0) {
        setSessions(
          remoteSessions.slice(0, 20).map((session) => ({
            id: session.id,
            title: session.title,
            lastMessage: session.messages[session.messages.length - 1]?.content || '',
            timestamp: session.updatedAt,
            messageCount: session.messages.length,
          }))
        );
      }
    } catch (error) {
      console.error('Failed to load sessions:', error);
      setSessions([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSession = async (sessionId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      deleteSession(user!.uid, sessionId);
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    } catch (error) {
      console.error('Failed to delete session:', error);
    }
  };

  const handleNewChat = () => {
    onNewChat();
    if (isMobile) setIsOpen(false);
  };

  const handleSelectSession = (sessionId: string) => {
    onSelectSession?.(sessionId);
    if (isMobile) setIsOpen(false);
  };

  const formatTimestamp = (timestamp: number): string => {
    const now = Date.now();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return new Date(timestamp).toLocaleDateString();
  };

  const truncateTitle = (title: string, maxLength = 35): string => {
    if (title.length <= maxLength) return title;
    return title.substring(0, maxLength) + '...';
  };

  const sectionLabel: React.CSSProperties = {
    color: '#666666',
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
    padding: '8px 16px 4px',
    display: 'block',
  };

  const menuItemBase: React.CSSProperties = {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    padding: '8px 16px',
    background: 'transparent',
    border: 'none',
    color: '#aaa',
    fontSize: 14,
    cursor: 'pointer',
    textAlign: 'left',
    borderLeft: '2px solid transparent',
  };

  return (
    <>
      {/* Mobile overlay */}
      <AnimatePresence>
        {isMobile && isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-40 md:hidden"
            onClick={() => setIsOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Floating hamburger — only when sidebar is closed */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          style={{
            position: 'fixed',
            left: 16,
            top: 16,
            zIndex: 50,
            padding: 8,
            background: '#111',
            border: '1px solid rgba(0,255,136,0.2)',
            borderRadius: 8,
            color: '#00ff88',
            cursor: 'pointer',
          }}
          aria-label="Open sidebar"
        >
          ☰
        </button>
      )}

      {/* Sidebar */}
      {isOpen && (
        <aside
          className={className}
          style={{
            position: 'fixed',
            left: 0,
            top: 0,
            height: '100vh',
            width: 260,
            background: '#0d0d0d',
            borderRight: '1px solid rgba(255,255,255,0.08)',
            display: 'flex',
            flexDirection: 'column',
            zIndex: 40,
            overflowY: 'auto',
          }}
        >
          {/* ── HEADER ── */}
          <div
            style={{
              padding: '12px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexShrink: 0,
            }}
          >
            <span style={{ fontWeight: 700, fontSize: 16, color: '#fff' }}>BLACK AI</span>
            <div style={{ display: 'flex', gap: 4 }}>
              <button
                title="Search"
                style={{
                  width: 32,
                  height: 32,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: hoveredItem === 'search' ? 'rgba(255,255,255,0.08)' : 'transparent',
                  border: 'none',
                  borderRadius: 6,
                  color: '#aaa',
                  cursor: 'pointer',
                  transition: 'background 0.15s',
                }}
                onMouseEnter={() => setHoveredItem('search')}
                onMouseLeave={() => setHoveredItem(null)}
              >
                <Search size={16} />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                title="Collapse sidebar"
                style={{
                  width: 32,
                  height: 32,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: hoveredItem === 'collapse' ? 'rgba(255,255,255,0.08)' : 'transparent',
                  border: 'none',
                  borderRadius: 6,
                  color: '#aaa',
                  cursor: 'pointer',
                  transition: 'background 0.15s',
                }}
                onMouseEnter={() => setHoveredItem('collapse')}
                onMouseLeave={() => setHoveredItem(null)}
                aria-label="Collapse sidebar"
              >
                <ChevronLeft size={16} />
              </button>
            </div>
          </div>

          {/* ── MENU ITEMS ── */}
          <div style={{ flexShrink: 0 }}>
            {[
              { id: 'new-chat', icon: '✏️', label: 'New chat', action: handleNewChat },
              { id: 'images', icon: '🖼️', label: 'Images', action: () => navigate('/chat') },
              {
                id: 'library',
                icon: '📚',
                label: 'Library',
                action: () => (onOpenLibrary ? onOpenLibrary() : navigate('/utilities')),
              },
              { id: 'plugins', icon: '🔌', label: 'Plugins', action: () => navigate('/utilities') },
              {
                id: 'more',
                icon: '➕',
                label: 'More',
                action: () => setShowMore((v) => !v),
              },
            ].map((item) => (
              <button
                key={item.id}
                onClick={item.action}
                style={{
                  ...menuItemBase,
                  background:
                    hoveredItem === item.id
                      ? 'rgba(255,255,255,0.06)'
                      : 'transparent',
                  borderLeft: '2px solid transparent',
                }}
                onMouseEnter={() => setHoveredItem(item.id)}
                onMouseLeave={() => setHoveredItem(null)}
              >
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </button>
            ))}

            {showMore && (
              <div style={{ paddingLeft: 16 }}>
                <button
                  onClick={() => navigate('/bible')}
                  style={{
                    ...menuItemBase,
                    color: '#888',
                    fontSize: 13,
                    background: hoveredItem === 'bible' ? 'rgba(255,255,255,0.06)' : 'transparent',
                  }}
                  onMouseEnter={() => setHoveredItem('bible')}
                  onMouseLeave={() => setHoveredItem(null)}
                >
                  <span>📖</span><span>Bible</span>
                </button>
                <button
                  onClick={() => navigate('/profile')}
                  style={{
                    ...menuItemBase,
                    color: '#888',
                    fontSize: 13,
                    background: hoveredItem === 'profile' ? 'rgba(255,255,255,0.06)' : 'transparent',
                  }}
                  onMouseEnter={() => setHoveredItem('profile')}
                  onMouseLeave={() => setHoveredItem(null)}
                >
                  <span>👤</span><span>Profile</span>
                </button>
              </div>
            )}
          </div>

          {/* ── LANGUAGES ── */}
          <div style={{ flexShrink: 0, marginTop: 8 }}>
            <span style={sectionLabel}>Languages</span>
            {[
              { label: 'Edo', flag: '🇳🇬', path: '/language/edo' },
              { label: 'Igbo', flag: '🇳🇬', path: '/language/igbo' },
              { label: 'Hausa', flag: '🇳🇬', path: '/language/hausa' },
              { label: 'Yoruba', flag: '🇳🇬', path: '/language/yoruba' },
            ].map((lang) => (
              <button
                key={lang.path}
                onClick={() => navigate(lang.path)}
                style={{
                  ...menuItemBase,
                  background:
                    hoveredItem === lang.path ? 'rgba(255,255,255,0.06)' : 'transparent',
                }}
                onMouseEnter={() => setHoveredItem(lang.path)}
                onMouseLeave={() => setHoveredItem(null)}
              >
                <span>{lang.flag}</span>
                <span>{lang.label}</span>
              </button>
            ))}
          </div>

          {/* ── PINNED ── */}
          <div style={{ flexShrink: 0, marginTop: 8 }}>
            <span style={sectionLabel}>Pinned</span>
            <p style={{ padding: '4px 16px', fontSize: 12, color: '#555' }}>No pinned chats</p>
          </div>

          {/* ── RECENTS ── */}
          <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', marginTop: 8 }}>
            <span style={sectionLabel}>Recents</span>
            {loading ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '16px 0' }}>
                <div
                  style={{
                    width: 20,
                    height: 20,
                    border: '2px solid #00ff88',
                    borderTopColor: 'transparent',
                    borderRadius: '50%',
                    animation: 'spin 0.8s linear infinite',
                  }}
                />
              </div>
            ) : sessions.length === 0 ? (
              <p style={{ padding: '4px 16px', fontSize: 12, color: '#555' }}>No recent chats</p>
            ) : (
              sessions.map((session) => (
                <div
                  key={session.id}
                  style={{ position: 'relative' }}
                  onMouseEnter={() => setHoveredSession(session.id)}
                  onMouseLeave={() => setHoveredSession(null)}
                >
                  <button
                    onClick={() => handleSelectSession(session.id)}
                    style={{
                      ...menuItemBase,
                      borderLeft:
                        currentSessionId === session.id
                          ? '2px solid #00ff88'
                          : '2px solid transparent',
                      background:
                        currentSessionId === session.id
                          ? 'rgba(0,255,136,0.1)'
                          : hoveredSession === session.id
                          ? 'rgba(255,255,255,0.06)'
                          : 'transparent',
                      color: currentSessionId === session.id ? '#00ff88' : '#aaa',
                      paddingRight: 36,
                    }}
                  >
                    <span
                      style={{
                        flex: 1,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {truncateTitle(session.title)}
                    </span>
                  </button>
                  {hoveredSession === session.id && (
                    <button
                      onClick={(e) => handleDeleteSession(session.id, e)}
                      title="Delete"
                      style={{
                        position: 'absolute',
                        right: 8,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'transparent',
                        border: 'none',
                        color: '#555',
                        cursor: 'pointer',
                        padding: 4,
                        borderRadius: 4,
                        display: 'flex',
                        alignItems: 'center',
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>

          {/* ── BOTTOM ── */}
          <div
            style={{
              padding: '12px 16px',
              borderTop: '1px solid rgba(255,255,255,0.08)',
              flexShrink: 0,
            }}
          >
            {user && (
              <>
                <button
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    padding: 0,
                  }}
                  onClick={() => setShowAccount((v) => !v)}
                >
                  <div
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: '50%',
                      background: '#00ff88',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#000',
                      fontWeight: 700,
                      fontSize: 14,
                      flexShrink: 0,
                    }}
                  >
                    {user?.email?.[0]?.toUpperCase() || 'U'}
                  </div>
                  <div style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
                    <p
                      style={{
                        fontSize: 13,
                        color: '#fff',
                        margin: 0,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {user?.email || 'User'}
                    </p>
                  </div>
                  <span
                    style={{
                      fontSize: 11,
                      background: 'rgba(255,255,255,0.1)',
                      color: '#aaa',
                      padding: '1px 7px',
                      borderRadius: 10,
                    }}
                  >
                    Free
                  </span>
                </button>

                <button
                  style={{
                    width: '100%',
                    marginTop: 8,
                    padding: '7px 12px',
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: 8,
                    color: '#aaa',
                    fontSize: 12,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                  }}
                >
                  <span>⚡</span> Upgrade plan
                </button>

                {showAccount && (
                  <div
                    style={{
                      marginTop: 8,
                      borderRadius: 8,
                      border: '1px solid rgba(0,255,136,0.15)',
                      background: 'rgba(255,255,255,0.05)',
                      padding: 8,
                    }}
                  >
                    <button
                      onClick={() => navigate('/profile')}
                      style={{
                        ...menuItemBase,
                        fontSize: 12,
                        padding: '6px 8px',
                        gap: 8,
                        color: 'rgba(255,255,255,0.8)',
                        background: hoveredItem === 'acc-account' ? 'rgba(0,255,136,0.1)' : 'transparent',
                        borderLeft: '2px solid transparent',
                      }}
                      onMouseEnter={() => setHoveredItem('acc-account')}
                      onMouseLeave={() => setHoveredItem(null)}
                    >
                      Account
                    </button>
                    <button
                      onClick={() => navigate('/utilities')}
                      style={{
                        ...menuItemBase,
                        fontSize: 12,
                        padding: '6px 8px',
                        gap: 8,
                        color: 'rgba(255,255,255,0.8)',
                        background: hoveredItem === 'acc-settings' ? 'rgba(0,255,136,0.1)' : 'transparent',
                        borderLeft: '2px solid transparent',
                      }}
                      onMouseEnter={() => setHoveredItem('acc-settings')}
                      onMouseLeave={() => setHoveredItem(null)}
                    >
                      Settings
                    </button>
                    <button
                      onClick={() => signOut()}
                      style={{
                        ...menuItemBase,
                        fontSize: 12,
                        padding: '6px 8px',
                        gap: 8,
                        color: '#ef4444',
                        background: hoveredItem === 'acc-logout' ? 'rgba(239,68,68,0.1)' : 'transparent',
                        borderLeft: '2px solid transparent',
                      }}
                      onMouseEnter={() => setHoveredItem('acc-logout')}
                      onMouseLeave={() => setHoveredItem(null)}
                    >
                      Log out
                    </button>
                  </div>
                )}
              </>
            )}

            {!user && (
              <button
                onClick={() => navigate('/login')}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  background: 'rgba(0,255,136,0.1)',
                  border: '1px solid rgba(0,255,136,0.2)',
                  borderRadius: 8,
                  color: '#00ff88',
                  fontSize: 13,
                  cursor: 'pointer',
                }}
              >
                Sign in
              </button>
            )}
          </div>
        </aside>
      )}

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </>
  );
}

interface SidebarSession {
  id: string;
  title: string;
  lastMessage: string;
  timestamp: number;
  messageCount: number;
}
