export const taskKey = 'project-z.tasks.v2'
export const statuses = ['To do', 'In progress', 'Done']

export function readLegacyTasks(storage) {
  return JSON.parse(storage.getItem('project-z.tasks.v1') ?? '[]')
    .map(t => ({ id: String(t.id), title: t.text, status: t.done ? 'Done' : 'To do' }))
}
export function readTasks(storage) {
  const stored = storage.getItem(taskKey)
  if (stored) return JSON.parse(stored)
  const legacy = JSON.parse(storage.getItem('project-z.tasks.v1') ?? '[]')
  return legacy.map(t => ({ id: String(t.id), title: t.text, status: t.done ? 'Done' : 'To do' }))
}
export function filterTasks(tasks, query, status) {
  const needle = query.toLowerCase().trim()
  return tasks.filter(t => (status === 'All' || status === t.status) && t.title.toLowerCase().includes(needle))
}
