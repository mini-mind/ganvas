// 操作计数（localStorage，非后端）
const KEY = 'ganvas.timings'

export function mark(cat) {
  try {
    const arr = JSON.parse(localStorage.getItem(KEY) || '[]')
    arr.push({ cat, t: Date.now() })
    localStorage.setItem(KEY, JSON.stringify(arr.slice(-300)))
  } catch {
    /* demo 仪器，失败静默 */
  }
}

export function summary() {
  let arr = []
  try {
    arr = JSON.parse(localStorage.getItem(KEY) || '[]')
  } catch {
    /* ignore */
  }
  const by = {}
  for (const e of arr) {
    by[e.cat] = by[e.cat] || { count: 0, last: 0 }
    by[e.cat].count += 1
    by[e.cat].last = e.t
  }
  return { total: arr.length, by, recent: arr.slice(-12).reverse() }
}

export function clearTimings() {
  localStorage.removeItem(KEY)
}
