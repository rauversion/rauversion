// Booking notices still contain HTML line breaks. Treat everything else as text.
export function messageText(body) {
  return (body || "").replace(/\s*<br\s*\/?>\s*/gi, "\n").trim()
}

export function messageParts(body) {
  return messageText(body).split(/(https?:\/\/[^\s<>"']+[^\s<>"'.,!?;)])/gi)
}

export function otherUsers(thread, userId) {
  return thread.participants.map(p => p.user).filter(user => user && user.id !== userId)
}

export function threadTime(thread) {
  return thread.last_message?.created_at || thread.updated_at
}

function normalize(value) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
}

export function filterThreads(threads, query, filter, userId) {
  const needle = normalize(query.trim())
  return threads.filter(thread => {
    if (filter === "unread" && !thread.unread_messages_count) return false
    if (!["all", "unread"].includes(filter) && thread.status !== filter) return false
    if (!needle) return true
    const people = otherUsers(thread, userId).flatMap(user => ["@" + user.username, user.display_name, user.full_name])
    return normalize([thread.subject, messageText(thread.last_message?.body), ...people].join(" ")).includes(needle)
  }).sort((a, b) => Date.parse(threadTime(b)) - Date.parse(threadTime(a)))
}

// HTTP replies and Action Cable can deliver the same message in either order.
export function mergeMessages(threadId, pages, arrivals) {
  const byId = new Map()
  for (const group of [...pages.map(page => page.collection), arrivals]) {
    for (const message of group) {
      if (message.conversation_id === threadId) byId.set(message.id, message)
    }
  }
  return [...byId.values()].sort((a, b) => a.id - b.id)
}
