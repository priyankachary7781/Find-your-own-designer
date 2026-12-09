import { useEffect, useRef, useState } from "react";
import "./Messages.css";

const customers = [
  {
    id: 1,
    name: "Priya M.",
    lastMessage: "Can you review the drape design?",
    status: "Online",
    avatar: "PM",
    color: "#8b5cf6",
  },
  {
    id: 2,
    name: "Rahul S.",
    lastMessage: "The stitching looks great, thanks!",
    status: "Online",
    avatar: "RS",
    color: "#4f46e5",
  },
  {
    id: 3,
    name: "Neha K.",
    lastMessage: "Can we meet tomorrow?",
    status: "Offline",
    avatar: "NK",
    color: "#ec4899",
  },
];

const initialConversations = {
  1: [
    { sender: "customer", text: "Hi! Can you review the drape design before I place the order?" },
    { sender: "tailor", text: "Absolutely. I love the color choice and the pleats will look great." },
    { sender: "customer", text: "Thank you! Can you also suggest the finishing touches?" },
  ],
  2: [
    { sender: "customer", text: "The stitching looks great, thanks!" },
    { sender: "tailor", text: "Glad you liked it. I’ll pack it for delivery today." },
  ],
  3: [
    { sender: "customer", text: "Can we meet tomorrow to finalize the pattern?" },
    { sender: "tailor", text: "Yes, I’m available after 4 PM. Let me know what works best." },
  ],
};

export default function Messages() {
  const [searchText, setSearchText] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState(customers[0]);
  const [conversations, setConversations] = useState(initialConversations);
  const [messages, setMessages] = useState(initialConversations[selectedCustomer.id]);
  const [draftMessage, setDraftMessage] = useState("");
  const messagesEndRef = useRef(null);

  useEffect(() => {
    setMessages(conversations[selectedCustomer.id] ?? []);
  }, [selectedCustomer, conversations]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, selectedCustomer]);

  const filteredCustomers = customers.filter((customer) =>
    customer.name.toLowerCase().includes(searchText.toLowerCase())
  );

  const handleSelectCustomer = (customer) => {
    setSelectedCustomer(customer);
  };

  const handleSendMessage = () => {
    const trimmed = draftMessage.trim();
    if (!trimmed) return;

    const nextMessages = [...messages, { sender: "tailor", text: trimmed }];
    setMessages(nextMessages);
    setConversations((prev) => ({
      ...prev,
      [selectedCustomer.id]: nextMessages,
    }));
    setDraftMessage("");
  };

  const lastMessageFor = (customerId) => {
    const conversation = conversations[customerId] || [];
    return conversation.length ? conversation[conversation.length - 1].text : "No messages yet.";
  };

  return (
    <div className="page-content messages-page">
      <div className="messages-title">Messages</div>
      <div className="messages-shell">
        <section className="chat-list-panel">
          <div className="search-box">
            <input
              className="search-input"
              type="search"
              placeholder="Search Customers"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
            />
          </div>
          <div className="chat-list-scroll">
            {filteredCustomers.length > 0 ? (
              filteredCustomers.map((customer) => (
                <div
                  key={customer.id}
                  className={`chat-card ${customer.id === selectedCustomer.id ? "selected" : ""}`}
                  onClick={() => handleSelectCustomer(customer)}
                >
                  <div
                    className="chat-card-avatar"
                    style={{ backgroundColor: customer.color }}
                  >
                    {customer.avatar}
                  </div>
                  <div className="chat-card-body">
                    <div className="chat-card-name">{customer.name}</div>
                    <div className="chat-card-snippet">
                      {lastMessageFor(customer.id)}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="no-results">No customers found.</div>
            )}
          </div>
        </section>

        <section className="chat-panel">
          <div className="chat-header">
            <div className="chat-header-title">
              <h2>{selectedCustomer.name}</h2>
              <div className="chat-status">
                <span className="chat-status-dot"></span>
                {selectedCustomer.status}
              </div>
            </div>
          </div>

          <div className="chat-window">
            {messages.map((message, index) => (
              <div
                key={`${message.sender}-${index}`}
                className={`chat-message ${message.sender === "tailor" ? "tailor" : "customer"}`}
              >
                {message.text}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          <div className="message-input-row">
            <input
              className="message-input"
              type="text"
              placeholder="Type your message here..."
              value={draftMessage}
              onChange={(event) => setDraftMessage(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  handleSendMessage();
                }
              }}
            />
            <button className="attach-button" type="button" title="Attach Image">
              📎 Attach Image
            </button>
            <button className="send-button" type="button" onClick={handleSendMessage}>
              Send
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
