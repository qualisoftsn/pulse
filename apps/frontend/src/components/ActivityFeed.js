'use client'
import { Clock, CheckCircle2, Send, Archive, Calendar, Zap, FileText } from 'lucide-react'

const ACTION_CONFIG = {
  status_changed: {
    icon: CheckCircle2,
    color: 'text-green-600',
    bg: 'bg-green-50',
    getMessage: (log) => {
      const from = log.details?.from || 'inconnu'
      const to = log.details?.to || 'inconnu'
      const title = log.details?.title || 'Brief'
      return `Brief "${title.slice(0, 40)}..." : ${from} → ${to}`
    }
  },
  scheduled: {
    icon: Calendar,
    color: 'text-blue-600',
    bg: 'bg-blue-50',
    getMessage: (log) => {
      const platform = log.details?.platform || 'inconnue'
      const date = log.details?.scheduled_at ? new Date(log.details.scheduled_at).toLocaleString('fr-FR') : ''
      return `Post planifié sur ${platform} pour le ${date}`
    }
  },
  brief_generated: {
    icon: Zap,
    color: 'text-purple-600',
    bg: 'bg-purple-50',
    getMessage: (log) => {
      const title = log.details?.title || 'Brief'
      const duration = log.details?.duration_ms ? `${(log.details.duration_ms/1000).toFixed(1)}s` : ''
      return `Brief "${title.slice(0, 40)}..." généré en ${duration}`
    }
  },
}

export default function ActivityFeed({ activities }) {
  if (!activities || activities.length === 0) {
    return (
      <div className="text-center py-8 text-gray-400 text-sm">
        Aucune activité récente
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {activities.map((log) => {
        const config = ACTION_CONFIG[log.action] || {
          icon: FileText,
          color: 'text-gray-600',
          bg: 'bg-gray-50',
          getMessage: () => log.action
        }
        const Icon = config.icon

        return (
          <div key={log.id} className="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg">
            <div className={`flex-shrink-0 h-8 w-8 rounded-full ${config.bg} flex items-center justify-center`}>
              <Icon className={`h-4 w-4 ${config.color}`} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-gray-900">{config.getMessage(log)}</p>
              <p className="text-xs text-gray-500 mt-1">
                {new Date(log.created_at).toLocaleString('fr-FR', { 
                  day: 'numeric', 
                  month: 'short', 
                  hour: '2-digit', 
                  minute: '2-digit' 
                })}
              </p>
            </div>
          </div>
        )
      })}
    </div>
  )
}
