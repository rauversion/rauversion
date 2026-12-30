import assert from "node:assert/strict"
import { test } from "node:test"
import { filterThreads, mergeMessages, messageParts, messageText, otherUsers } from "../../app/javascript/components/messaging/messages.js"

const me = { id: 1, username: "studio" }
const artist = { id: 2, username: "osc", display_name: "Óscar Sáez" }
const group = {
  participants: [{ user: me }, { user: artist }, { user: { id: 3, username: "radio" } }],
  subject: "Sesión de estudio",
  last_message: { body: "Confirmado para el miércoles", created_at: "2026-03-25T10:00:00Z" },
  unread_messages_count: 2,
  status: "active",
}
const archived = {
  participants: [{ user: artist }, { user: me }],
  updated_at: "2026-03-24T12:00:00Z",
  subject: "Otra fecha",
  status: "archived",
}

test("the inbox identifies the other participants regardless of who started a thread", () => {
  assert.deepEqual(otherUsers(group, me.id).map(person => person.id), [2, 3])
  assert.deepEqual(otherUsers(archived, me.id), [artist])
})

test("search matches people, subjects and the last preview without case or accent sensitivity", () => {
  for (const term of ["OSCAR saez", " @radio ", "sesion", "miercoles"]) {
    assert.deepEqual(filterThreads([group], term, "all", me.id), [group])
  }
  assert.deepEqual(filterThreads([group], "@studio", "all", me.id), [])
})

test("filters apply alongside search and sorting does not change the source array", () => {
  const threads = [archived, group]
  assert.deepEqual(filterThreads(threads, "", "all", me.id), [group, archived])
  assert.deepEqual(filterThreads(threads, "osc", "unread", me.id), [group])
  assert.deepEqual(filterThreads(threads, "", "archived", me.id), [archived])
  assert.deepEqual(filterThreads(threads, "sesion", "archived", me.id), [])
  assert.deepEqual(threads, [archived, group])
})

test("older pages, replies and live events form a chronological list for just the open thread", () => {
  const message = id => ({ id, conversation_id: 7 })
  const pages = [{ collection: [message(4), message(3)] }, { collection: [message(2), message(1)] }]
  const events = [message(4), message(5), { id: 6, conversation_id: 9 }, message(5)]
  assert.deepEqual(mergeMessages(7, pages, events).map(item => item.id), [1, 2, 3, 4, 5])
})

test("booking notices retain line breaks, and only web URLs become links", () => {
  assert.equal(messageText(" Hora <br /> 18:00\n <BR> Estudio "), "Hora\n18:00\nEstudio")
  assert.deepEqual(messageParts("Demo https://example.test/set. Fin"), ["Demo ", "https://example.test/set", ". Fin"])
  assert.deepEqual(messageParts("<b>hola</b> javascript:alert(1)"), ["<b>hola</b> javascript:alert(1)"])
})
