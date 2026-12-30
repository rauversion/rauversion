import { useCallback, useEffect, useMemo, useState } from "react"
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query"
import { get, post, put } from "@rails/request.js"
import { useActionCable } from "@/hooks/useActionCable"
import useAuthStore from "@/stores/authStore"
import { mergeMessages } from "./messages"

const options = { gcTime: 0, retry: 1, staleTime: 15000 }
const inboxKey = userId => ["inbox", userId, window.ENV.TENANT_ID]

async function json(request) {
  const response = await request
  if (!response.ok) throw new Error("Conversation request failed")
  return response.json
}

export function useInbox(userId) {
  const inbox = useQuery({
    ...options,
    queryKey: inboxKey(userId),
    enabled: !!userId,
    queryFn: ({ signal }) => json(get("/conversations.json", { signal, responseKind: "json" })),
  })
  useEffect(() => {
    if (!inbox.data) return
    const count = inbox.data.reduce((total, thread) => total + (thread.unread_messages_count || 0), 0)
    useAuthStore.getState().updateUnreadMessagesCount(count)
  }, [inbox.data, inbox.dataUpdatedAt])
  return inbox
}

export function useThread(thread, userId) {
  const client = useQueryClient()
  const { subscribe, unsubscribe } = useActionCable()
  const [arrivals, setArrivals] = useState([])
  const id = thread.id
  const path = "/conversations/" + id
  const history = useInfiniteQuery({
    ...options,
    queryKey: ["messages", userId, window.ENV.TENANT_ID, id],
    initialPageParam: null,
    queryFn: ({ pageParam, signal }) => json(get(path + "/messages.json", {
      signal, responseKind: "json", query: pageParam ? { latest: true, before_id: pageParam } : { latest: true },
    })),
    getNextPageParam: page => page.metadata.next_page ? page.collection.at(-1)?.id : undefined,
  })

  const messages = useMemo(() => mergeMessages(id, history.data?.pages || [], arrivals), [id, history.data, arrivals])
  const refresh = useCallback(() => client.invalidateQueries({ queryKey: inboxKey(userId) }), [client, userId])
  const { refetch } = history

  // Reading a page only marks the messages actually returned in that page.
  useEffect(() => {
    if (history.data && thread.unread_messages_count) refresh()
  }, [history.data, thread.unread_messages_count, refresh])

  useEffect(() => {
    let connected = false
    subscribe("ConversationChannel", { conversation_id: id }, {
      connected() {
        if (connected) {
          refetch()
          refresh()
        }
        connected = true
      },
      received({ type, message }) {
        if (type !== "new_message" || message.conversation_id !== id) return
        setArrivals(previous => [...previous, message])
        if (message.user.id !== userId) {
          put(path + "/messages/" + message.id + "/mark_as_read.json", { responseKind: "json" })
            .then(response => response.ok ? refresh() : refetch())
            .catch(() => refetch())
        }
      },
    })
    return () => unsubscribe("ConversationChannel")
  }, [id, path, userId, subscribe, unsubscribe, refetch, refresh])

  async function send(body) {
    const data = await json(post(path + "/messages.json", {
      responseKind: "json", body: JSON.stringify({ message: { body } }),
    }))
    setArrivals(previous => [...previous, data.message])
    refresh()
  }

  async function setStatus(status) {
    const action = { active: "activate", archived: "archived", closed: "close" }[status]
    const data = await json(post(path + "/" + action + ".json", { responseKind: "json" }))
    client.setQueryData(inboxKey(userId), old => old?.map(item =>
      item.id === id ? { ...item, status: data.conversation.status } : item))
  }

  return { history, messages, send, setStatus }
}

export async function createThread(client, userId, { subject, message, participants }) {
  const data = await json(post("/conversations.json", {
    responseKind: "json",
    body: JSON.stringify({
      conversation: { subject: subject.trim() }, initial_message: message.trim(),
      participant_ids: participants.map(person => person.value),
    }),
  }))
  const thread = data.conversation
  client.setQueryData(inboxKey(userId), old =>
    [{ ...thread, unread_messages_count: 0 }, ...(old || []).filter(item => item.id !== thread.id)])
  client.invalidateQueries({ queryKey: inboxKey(userId) })
  return thread
}
