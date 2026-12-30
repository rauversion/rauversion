import ConversationsIndex from '../components/messaging/ConversationsIndex'

const conversationRoutes = [
  {
    path: "conversations",
    children: [
      {
        index: true,
        element: <ConversationsIndex />
      },
      {
        path: "new",
        element: <ConversationsIndex composing />
      },
      {
        path: ":conversationId",
        element: <ConversationsIndex />
      }
    ]
  }
]

export default conversationRoutes
