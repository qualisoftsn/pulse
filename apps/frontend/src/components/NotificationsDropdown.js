'use client'
import { useEffect, useState, useRef } from 'react'
import { Bell, CheckCheck, Trash2, ExternalLink, Inbox } from 'lucide-react'
import { fetchAPI } from '@/lib/api'

export default function NotificationsDropdown() {
  const [notifications, setNotifications] = useState([])
  const [unread, setUnread] = useState(0)
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const ref = useRef(null)

  useEffect(() => {
    loadNotifications()
    const interval = setInterval(loadNotifications, 60000) // refresh 1/min
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const loadNotifications = async () => {
    try {
      const r = await fetchAPI('/api/notifications')
      setNotifications(r.data || [])
      setUnread(r.unread || 0)
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  const markRead = async (id) => {
    try {
      await fetchAPI(`/api/notifications/${id}/read`, { method: 'PUT' })
      loadNotifications()
    } catch (e) { console.error(e) }
  }

  const markAllRead = async () => {
    try {
      await fetchAPI('/api/notifications/read-all', { method: 'PUT' })
      loadNotifications()
    } catch (e) { console.error(e) }
  }

  const deleteNotif = async (id) => {
    try {
      await fetchAPI(`/api/notifications/${id}`, { method: 'DELETE' })
      loadNotifications()
    } catch (e) { console.error(e) }
  }

  const timeAgo = (dateStr) => {
    const diff = Date.now() - new Date(dateStr).getTime()
    const mins = Math.floor(diff / 60000)
    if (mins < 1) return 'à l\'instant'
    if (mins < 60) return `il y a ${mins}min`
    const hours = Math.floor(mins / 60)
    if (hours < 24) return `il y a ${hours}h`
    const days = Math.floor(hours / 24)
    return `il y a ${days}j`
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="relative"
        style={{ color: '#cfe0f0' }}
        title="Notifications"
      >
        <Bell className="h-5 w-5" />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full text-[10px] font-bold text-white"
            style={{ background: '#22c55e', border: '2px solid #0e2a47' }}>
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-xl border border-gray-200 z-[300] overflow-hidden">
          {/* Header */}
          <div className="px-4 py-3 border-b flex items-center justify-between" style={{ background: '#f8fafc' }}>
            <h3 className="font-bold text-sm" style={{ color: '#0e2a47' }}>
              Notifications {unread > 0 && <span className="text-xs font-normal text-gray-500">({unread} non lue{unread > 1 ? 's' : ''})</span>}
            </h3>
            {unread > 0 && (
              <button onClick={markAllRead} className="text-xs text-[var(--qs-green)] hover:underline flex items-center gap-1">
                <CheckCheck className="h-3 w-3" /> Tout marquer lu
              </button>
            )}
          </div>

          {/* Liste */}
          <div className="max-h-96 overflow-y-auto">
            {loading ? (
              <div className="p-6 text-center text-sm text-gray-500">Chargement...</div>
            ) : notifications.length === 0 ? (
              <div className="p-8 text-center">
                <Inbox className="h-10 w-10 mx-auto text-gray-300 mb-2" />
                <p className="text-sm text-gray-500 font-medium">Aucune notification</p>
                <p className="text-xs text-gray-400 mt-1">Vous serez notifié des événements importants</p>
              </div>
            ) : (
              notifications.map(n => (
                <div key={n.id} className={`px-4 py-3 border-b last:border-b-0 hover:bg-gray-50 ${!n.is_read ? 'bg-blue-50' : ''}`}>
                  <div className="flex items-start gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-900">{n.title}</p>
                      <p className="text-xs text-gray-600 mt-0.5">{n.message}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] text-gray-400">{timeAgo(n.created_at)}</span>
                        {n.link && (
                          <a href={n.link} target="_blank" rel="noopener noreferrer"
                            className="text-[10px] text-[var(--qs-green)] hover:underline flex items-center gap-0.5">
                            <ExternalLink className="h-2.5 w-2.5" /> Voir
                          </a>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col gap-1 flex-shrink-0">
                      {!n.is_read && (
                        <button onClick={() => markRead(n.id)} className="text-gray-400 hover:text-[var(--qs-green)]" title="Marquer lu">
                          <CheckCheck className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button onClick={() => deleteNotif(n.id)} className="text-gray-400 hover:text-red-600" title="Supprimer">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
