import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import api from "../../services/api";
import { connectSocket, disconnectSocket } from "../../services/socket";
import { getStoredUser } from "../../auth/authSession";
import { toImageUrl } from "../../utils/imageAsset";
import "./Messages.css";

const MAX_MESSAGE_LENGTH = 2000;
const PAGE_SIZE = 30;

function conversationIdOf(conversation) {
  return conversation?._id || conversation?.id || null;
}

function messageIdOf(message) {
  return message?._id || message?.id || null;
}

function otherOf(conversation) {
  return conversation?.otherUser || {};
}

function displayNameOf(conversation) {
  const other = otherOf(conversation);
  return other.businessName || other.name || "Conversation";
}

function getInitials(name) {
  return (name || "?")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

function formatListTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();
  if (sameDay) return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString([], { month: "short", day: "numeric" });
}

function formatMessageTime(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export default function Messages() {
  const [searchParams] = useSearchParams();
  const currentUser = useMemo(() => getStoredUser() || {}, []);
  const currentUserId = currentUser.id || currentUser._id || null;
  const isDesigner = currentUser.role === "TAILOR";

  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [messagesError, setMessagesError] = useState(null);
  const [pagination, setPagination] = useState(null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [draftMessage, setDraftMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState(null);
  const [searchText, setSearchText] = useState("");
  const [threadOpen, setThreadOpen] = useState(false);

  const messagesEndRef = useRef(null);
  const socketRef = useRef(null);
  const selectedIdRef = useRef(null);
  const handledInitialRef = useRef(false);
  const initialConversationId = searchParams.get("conversationId");

  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  const selectedConversation = useMemo(
    () => conversations.find((conversation) => conversationIdOf(conversation) === selectedId) || null,
    [conversations, selectedId]
  );

  const loadConversations = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
      setLoadError(null);
    }
    try {
      const data = await api.get("/conversations");
      const list = data.conversations || [];
      setConversations(list);
      setLoadError(null);
      return list;
    } catch (error) {
      if (!silent) setLoadError(error);
      return null;
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  const markConversationRead = useCallback(async (conversationId) => {
    if (!conversationId) return;
    setConversations((prev) =>
      prev.map((conversation) =>
        conversationIdOf(conversation) === conversationId ? { ...conversation, unreadCount: 0 } : conversation
      )
    );
    try {
      await api.post(`/conversations/${conversationId}/read`, {});
    } catch {
      loadConversations({ silent: true });
    }
  }, [loadConversations]);

  const loadMessages = useCallback(async (conversationId, page = 1) => {
    if (!conversationId) return;
    if (page === 1) {
      setMessagesLoading(true);
      setMessagesError(null);
    } else {
      setLoadingOlder(true);
    }
    try {
      const data = await api.get(`/conversations/${conversationId}/messages?page=${page}&limit=${PAGE_SIZE}`);
      const incoming = data.messages || [];
      setPagination(data.pagination || null);
      setMessagesError(null);
      setMessages((prev) => {
        if (page === 1) return incoming;
        const existing = new Set(prev.map(messageIdOf));
        return [...incoming.filter((message) => !existing.has(messageIdOf(message))), ...prev];
      });
    } catch (error) {
      if (page === 1) setMessagesError(error);
      else toast.error(error.message || "Unable to load older messages");
    } finally {
      if (page === 1) setMessagesLoading(false);
      else setLoadingOlder(false);
    }
  }, []);

  const selectConversation = useCallback(
    (conversation, { loadThread = true } = {}) => {
      const conversationId = conversationIdOf(conversation);
      if (!conversationId) return;
      setSelectedId(conversationId);
      setThreadOpen(true);
      setSendError(null);
      setMessages([]);
      setPagination(null);
      if (loadThread) {
        loadMessages(conversationId, 1);
      }
      const socket = socketRef.current;
      if (socket) {
        socket.emit("conversation:join", { conversationId }, () => {});
      }
      if ((conversation.unreadCount || 0) > 0) {
        markConversationRead(conversationId);
      }
    },
    [loadMessages, markConversationRead]
  );

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (handledInitialRef.current || !initialConversationId || conversations.length === 0) return;
    const match = conversations.find((conversation) => conversationIdOf(conversation) === initialConversationId);
    if (match) {
      handledInitialRef.current = true;
      selectConversation(match);
    }
  }, [conversations, initialConversationId, selectConversation]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView?.({ behavior: "smooth" });
  }, [messages, selectedId]);

  useEffect(() => {
    const socket = connectSocket();
    socketRef.current = socket;
    if (!socket) return undefined;

    const appendMessage = (message) => {
      setMessages((prev) =>
        prev.some((existing) => messageIdOf(existing) === messageIdOf(message)) ? prev : [...prev, message]
      );
    };

    const handleNewMessage = (message) => {
      if (!message?.conversation) return;
      const isMine = message.sender === currentUserId;
      setConversations((prev) => {
        const existing = prev.find((conversation) => conversationIdOf(conversation) === message.conversation);
        if (!existing) return prev;
        const updated = {
          ...existing,
          lastMessage: message.text,
          lastMessageAt: message.createdAt,
          unreadCount:
            !isMine && message.conversation !== selectedIdRef.current
              ? (existing.unreadCount || 0) + 1
              : existing.unreadCount || 0,
        };
        return [updated, ...prev.filter((conversation) => conversationIdOf(conversation) !== message.conversation)];
      });
      if (message.conversation === selectedIdRef.current) {
        appendMessage(message);
        if (!isMine) markConversationRead(message.conversation);
      }
    };

    const handleUpdated = () => {
      loadConversations({ silent: true });
    };

    const handleRead = (payload) => {
      if (!payload || payload.conversationId !== selectedIdRef.current) return;
      setMessages((prev) =>
        prev.map((message) =>
          message.sender !== currentUserId && !message.readAt ? { ...message, readAt: payload.readAt } : message
        )
      );
    };

    socket.on("message:new", handleNewMessage);
    socket.on("conversation:updated", handleUpdated);
    socket.on("messages:read", handleRead);

    return () => {
      socket.off("message:new", handleNewMessage);
      socket.off("conversation:updated", handleUpdated);
      socket.off("messages:read", handleRead);
      disconnectSocket();
      socketRef.current = null;
    };
  }, [currentUserId, loadConversations, markConversationRead]);

  const filteredConversations = conversations.filter((conversation) =>
    displayNameOf(conversation).toLowerCase().includes(searchText.trim().toLowerCase())
  );

  const handleSendMessage = async () => {
    const trimmed = draftMessage.trim();
    if (!trimmed || !selectedId || sending) return;
    setSending(true);
    setSendError(null);
    try {
      const data = await api.post(`/conversations/${selectedId}/messages`, { text: trimmed });
      const saved = data.message;
      if (saved) {
        setMessages((prev) =>
          prev.some((existing) => messageIdOf(existing) === messageIdOf(saved)) ? prev : [...prev, saved]
        );
        setConversations((prev) => {
          const existing = prev.find((conversation) => conversationIdOf(conversation) === selectedId);
          if (!existing) return prev;
          const updated = { ...existing, lastMessage: saved.text, lastMessageAt: saved.createdAt };
          return [updated, ...prev.filter((conversation) => conversationIdOf(conversation) !== selectedId)];
        });
      }
      setDraftMessage("");
    } catch (error) {
      setSendError(error.message || "Unable to send message");
      toast.error(error.message || "Unable to send message");
    } finally {
      setSending(false);
    }
  };

  const renderAvatar = (conversation, sizeClass) => {
    const other = otherOf(conversation);
    const imageUrl = toImageUrl(other.profileImage);
    const name = displayNameOf(conversation);
    if (imageUrl) {
      return (
        <span className={`${sizeClass} ${sizeClass}--image`}>
          <img src={imageUrl} alt={name} onError={(event) => { event.currentTarget.style.display = "none"; }} />
        </span>
      );
    }
    return <span className={sizeClass}>{getInitials(name)}</span>;
  };

  return (
    <div className="messages-page">
      <header className="messages-header">
        <div className="messages-header-content">
          <h1 className="messages-title">Messages</h1>
          <p className="messages-subtitle">
            {isDesigner ? "Stay connected with your customers" : "Stay connected with your designers"}
          </p>
        </div>
      </header>

      <div className={`messages-shell${threadOpen ? " messages-shell--thread-open" : ""}`}>
        <aside className="chat-list-panel">
          <div className="chat-search">
            <input
              className="chat-search-input"
              type="search"
              placeholder="Search conversations"
              aria-label="Search conversations"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
            />
          </div>
          <div className="chat-list-scroll">
            {loading ? (
              <div className="chat-state" role="status">Loading conversations&hellip;</div>
            ) : loadError ? (
              <div className="chat-state chat-state--error" role="alert">
                <p>Couldn&rsquo;t load your conversations.</p>
                <p className="chat-state-detail">{loadError.message}</p>
                <button type="button" className="chat-retry-btn" onClick={() => loadConversations()}>Retry</button>
              </div>
            ) : conversations.length === 0 ? (
              <div className="chat-state">
                <p className="chat-state-title">No conversations yet</p>
                <p className="chat-state-detail">
                  {isDesigner
                    ? "New customer conversations will appear here."
                    : "Message a designer from their profile to start a conversation."}
                </p>
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="chat-no-results">No conversations found.</div>
            ) : (
              filteredConversations.map((conversation) => {
                const conversationId = conversationIdOf(conversation);
                const unreadCount = conversation.unreadCount || 0;
                return (
                  <button
                    key={conversationId}
                    type="button"
                    className={`chat-card${conversationId === selectedId ? " chat-card--active" : ""}`}
                    onClick={() => selectConversation(conversation)}
                  >
                    {renderAvatar(conversation, "chat-card-avatar")}
                    <span className="chat-card-body">
                      <span className="chat-card-header">
                        <span className="chat-card-name">{displayNameOf(conversation)}</span>
                        <span className="chat-card-time">{formatListTime(conversation.lastMessageAt)}</span>
                      </span>
                      <span className="chat-card-snippet-row">
                        <span className="chat-card-snippet">{conversation.lastMessage || "No messages yet."}</span>
                        {unreadCount > 0 && (
                          <span className="chat-unread-badge" aria-label={`${unreadCount} unread messages`}>{unreadCount}</span>
                        )}
                      </span>
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {selectedConversation ? (
          <section className="chat-panel">
            <div className="chat-header">
              <div className="chat-header-info">
                <button type="button" className="chat-back-btn" onClick={() => setThreadOpen(false)} aria-label="Back to conversations">
                  &#8592;
                </button>
                {renderAvatar(selectedConversation, "chat-header-avatar")}
                <div className="chat-header-details">
                  <h2 className="chat-header-name">{displayNameOf(selectedConversation)}</h2>
                </div>
              </div>
            </div>

            <div className="chat-window">
              {pagination?.hasMore && (
                <button
                  type="button"
                  className="chat-older-btn"
                  onClick={() => loadMessages(selectedId, (pagination.page || 1) + 1)}
                  disabled={loadingOlder}
                >
                  {loadingOlder ? "Loading\u2026" : "Load older messages"}
                </button>
              )}
              {messagesLoading ? (
                <div className="chat-state" role="status">Loading messages&hellip;</div>
              ) : messagesError ? (
                <div className="chat-state chat-state--error" role="alert">
                  <p>Couldn&rsquo;t load messages.</p>
                  <p className="chat-state-detail">{messagesError.message}</p>
                  <button type="button" className="chat-retry-btn" onClick={() => loadMessages(selectedId, 1)}>Retry</button>
                </div>
              ) : messages.length === 0 ? (
                <div className="chat-state">
                  <p className="chat-state-title">No messages yet</p>
                  <p className="chat-state-detail">Say hello to {displayNameOf(selectedConversation)}.</p>
                </div>
              ) : (
                messages.map((message) => {
                  const isMine = message.sender === currentUserId;
                  return (
                    <div
                      key={messageIdOf(message)}
                      className={`chat-message ${isMine ? "chat-message--designer chat-message--mine" : "chat-message--customer chat-message--theirs"}`}
                    >
                      <span className="chat-message-bubble">{message.text}</span>
                      <span className="chat-message-time">
                        {formatMessageTime(message.createdAt)}
                        {isMine && message.readAt ? " \u00B7 Read" : ""}
                      </span>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {sendError && (
              <div className="chat-send-error" role="alert">{sendError}</div>
            )}

            <div className="message-input-row">
              <div className="message-input-wrapper">
                <input
                  className="message-input"
                  type="text"
                  placeholder="Type a message&hellip;"
                  aria-label="Type a message"
                  maxLength={MAX_MESSAGE_LENGTH}
                  value={draftMessage}
                  onChange={(event) => setDraftMessage(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      handleSendMessage();
                    }
                  }}
                />
              </div>
              <button
                type="button"
                className="message-send-btn"
                onClick={handleSendMessage}
                disabled={!draftMessage.trim() || sending}
              >
                {sending ? "Sending\u2026" : "Send"}
              </button>
            </div>
          </section>
        ) : (
          <section className="chat-panel chat-panel--empty">
            <div className="chat-state">
              <p className="chat-state-title">Select a conversation</p>
              <p className="chat-state-detail">Choose a conversation to view your messages.</p>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
