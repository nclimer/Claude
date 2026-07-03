'use client'

import { useState, useTransition, useRef, useEffect } from 'react'
import { Task, Priority } from '@/types'
import { addTask, toggleTask, deleteTask } from './actions'
import { CheckCircle2, Circle, Trash2, Plus, ChevronDown, Flag, Calendar } from 'lucide-react'
import { cn } from '@/lib/utils'

const PRIORITY_CONFIG: Record<Priority, { label: string; color: string; dot: string }> = {
  high:   { label: 'High',   color: 'text-red-400',    dot: 'bg-red-400' },
  medium: { label: 'Medium', color: 'text-amber-400',  dot: 'bg-amber-400' },
  low:    { label: 'Low',    color: 'text-emerald-400', dot: 'bg-emerald-400' },
}

type Filter = 'today' | 'all' | 'completed'

function isToday(dateStr: string) {
  const d = new Date(dateStr)
  const now = new Date()
  return d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
}

interface Props {
  initialTasks: Task[]
}

export default function TasksDashboard({ initialTasks }: Props) {
  const [tasks, setTasks] = useState<Task[]>(initialTasks)
  const [filter, setFilter] = useState<Filter>('today')
  const [priorityFilter, setPriorityFilter] = useState<Priority | 'all'>('all')
  const [showForm, setShowForm] = useState(false)
  const [isPending, startTransition] = useTransition()
  const formRef = useRef<HTMLFormElement>(null)

  // Keep tasks in sync with server re-renders
  useEffect(() => { setTasks(initialTasks) }, [initialTasks])

  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })

  const filtered = tasks.filter(t => {
    const matchesPriority = priorityFilter === 'all' || t.priority === priorityFilter
    const matchesFilter =
      filter === 'all' ? true :
      filter === 'completed' ? !!t.completed_at :
      // "today" = created today OR due today, and not completed
      (!t.completed_at && (isToday(t.created_at) || (t.due_date && isToday(t.due_date))))
    return matchesPriority && matchesFilter
  })

  const pending = filtered.filter(t => !t.completed_at)
  const completed = filtered.filter(t => !!t.completed_at)

  const totalToday = tasks.filter(t => isToday(t.created_at) || (t.due_date && isToday(t.due_date)))
  const completedToday = totalToday.filter(t => !!t.completed_at)
  const pct = totalToday.length > 0 ? Math.round((completedToday.length / totalToday.length) * 100) : 0

  function handleToggle(task: Task) {
    // Optimistic update
    setTasks(prev => prev.map(t =>
      t.id === task.id
        ? { ...t, completed_at: t.completed_at ? null : new Date().toISOString() }
        : t
    ))
    startTransition(() => toggleTask(task.id, !!task.completed_at))
  }

  function handleDelete(id: string) {
    setTasks(prev => prev.filter(t => t.id !== id))
    startTransition(() => deleteTask(id))
  }

  async function handleAddTask(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const formData = new FormData(form)
    const title = (formData.get('title') as string).trim()
    if (!title) return

    // Optimistic insert
    const optimistic: Task = {
      id: crypto.randomUUID(),
      user_id: '',
      title,
      description: (formData.get('description') as string) ?? '',
      priority: (formData.get('priority') as Priority) ?? 'medium',
      due_date: (formData.get('due_date') as string) || null,
      completed_at: null,
      created_at: new Date().toISOString(),
    }
    setTasks(prev => [optimistic, ...prev])
    form.reset()
    setShowForm(false)

    startTransition(() => addTask(formData))
  }

  const filterTabs: { key: Filter; label: string }[] = [
    { key: 'today', label: 'Today' },
    { key: 'all', label: 'All Tasks' },
    { key: 'completed', label: 'Completed' },
  ]

  return (
    <div className="max-w-2xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-white">Task Tracker</h1>
        <p className="text-gray-500 text-sm mt-0.5">{today}</p>
      </div>

      {/* Progress card */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 mb-6">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-gray-400">Today's progress</span>
          <span className="text-sm font-semibold text-white">
            {completedToday.length} / {totalToday.length}
            <span className="text-gray-500 font-normal ml-1">tasks done</span>
          </span>
        </div>
        <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-indigo-500 rounded-full transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="text-xs text-gray-600 mt-1.5">{pct}% complete</p>
      </div>

      {/* Filters + Add button */}
      <div className="flex items-center justify-between mb-4 gap-3">
        <div className="flex items-center gap-1 bg-gray-900 border border-gray-800 rounded-lg p-1">
          {filterTabs.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={cn(
                'px-3 py-1 rounded-md text-sm font-medium transition-colors',
                filter === key
                  ? 'bg-gray-700 text-white'
                  : 'text-gray-500 hover:text-gray-300'
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {/* Priority filter */}
          <div className="relative">
            <select
              value={priorityFilter}
              onChange={e => setPriorityFilter(e.target.value as Priority | 'all')}
              className="appearance-none bg-gray-900 border border-gray-800 text-gray-400 text-sm rounded-lg pl-3 pr-7 py-1.5 cursor-pointer hover:border-gray-700 focus:outline-none"
            >
              <option value="all">All priorities</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
          </div>

          <button
            onClick={() => setShowForm(v => !v)}
            className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium px-3 py-1.5 rounded-lg transition-colors"
          >
            <Plus size={14} />
            Add task
          </button>
        </div>
      </div>

      {/* Add task form */}
      {showForm && (
        <form
          ref={formRef}
          onSubmit={handleAddTask}
          className="bg-gray-900 border border-indigo-800/60 rounded-xl p-4 mb-4"
        >
          <input
            name="title"
            autoFocus
            required
            placeholder="Task title…"
            className="w-full bg-transparent text-white placeholder-gray-600 text-sm font-medium outline-none mb-3"
          />
          <input
            name="description"
            placeholder="Description (optional)"
            className="w-full bg-transparent text-gray-400 placeholder-gray-700 text-sm outline-none mb-4"
          />
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-1.5">
              <Flag size={13} className="text-gray-500" />
              <select
                name="priority"
                defaultValue="medium"
                className="appearance-none bg-gray-800 border border-gray-700 text-gray-300 text-xs rounded-md px-2 py-1 focus:outline-none"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
            <div className="flex items-center gap-1.5">
              <Calendar size={13} className="text-gray-500" />
              <input
                name="due_date"
                type="date"
                className="bg-gray-800 border border-gray-700 text-gray-300 text-xs rounded-md px-2 py-1 focus:outline-none"
              />
            </div>
            <div className="ml-auto flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="text-gray-500 hover:text-gray-300 text-sm transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium px-3 py-1 rounded-md transition-colors"
              >
                Add
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Task list */}
      {filtered.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-gray-600 text-sm">No tasks here.</p>
          <button
            onClick={() => setShowForm(true)}
            className="mt-3 text-indigo-400 hover:text-indigo-300 text-sm transition-colors"
          >
            + Add your first task
          </button>
        </div>
      ) : (
        <div className="space-y-1">
          {/* Pending tasks */}
          {pending.map(task => (
            <TaskRow
              key={task.id}
              task={task}
              onToggle={() => handleToggle(task)}
              onDelete={() => handleDelete(task.id)}
            />
          ))}

          {/* Divider when both sections exist */}
          {pending.length > 0 && completed.length > 0 && (
            <div className="flex items-center gap-3 py-3">
              <div className="h-px flex-1 bg-gray-800" />
              <span className="text-xs text-gray-600">Completed</span>
              <div className="h-px flex-1 bg-gray-800" />
            </div>
          )}

          {/* Completed tasks */}
          {completed.map(task => (
            <TaskRow
              key={task.id}
              task={task}
              onToggle={() => handleToggle(task)}
              onDelete={() => handleDelete(task.id)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function TaskRow({
  task,
  onToggle,
  onDelete,
}: {
  task: Task
  onToggle: () => void
  onDelete: () => void
}) {
  const pCfg = PRIORITY_CONFIG[task.priority]
  const done = !!task.completed_at
  const isOverdue = !done && task.due_date && new Date(task.due_date) < new Date()

  return (
    <div className={cn(
      'group flex items-start gap-3 px-3 py-2.5 rounded-lg transition-colors',
      done ? 'opacity-50' : 'hover:bg-gray-900'
    )}>
      <button
        onClick={onToggle}
        className="mt-0.5 flex-shrink-0 transition-colors text-gray-600 hover:text-indigo-400"
      >
        {done
          ? <CheckCircle2 size={18} className="text-indigo-500" />
          : <Circle size={18} />
        }
      </button>

      <div className="flex-1 min-w-0">
        <p className={cn('text-sm', done ? 'line-through text-gray-600' : 'text-white')}>
          {task.title}
        </p>
        {task.description && (
          <p className="text-xs text-gray-600 mt-0.5 truncate">{task.description}</p>
        )}
        <div className="flex items-center gap-2 mt-1">
          <span className={cn('flex items-center gap-1 text-xs', pCfg.color)}>
            <span className={cn('w-1.5 h-1.5 rounded-full', pCfg.dot)} />
            {pCfg.label}
          </span>
          {task.due_date && (
            <span className={cn('text-xs', isOverdue ? 'text-red-400' : 'text-gray-600')}>
              Due {new Date(task.due_date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              {isOverdue && ' · overdue'}
            </span>
          )}
        </div>
      </div>

      <button
        onClick={onDelete}
        className="opacity-0 group-hover:opacity-100 transition-opacity text-gray-700 hover:text-red-400 flex-shrink-0 mt-0.5"
        aria-label="Delete task"
      >
        <Trash2 size={14} />
      </button>
    </div>
  )
}
