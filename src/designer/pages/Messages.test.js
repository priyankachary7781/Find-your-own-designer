import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Messages from "./Messages";
import api from "../../services/api";
import { connectSocket } from "../../services/socket";

jest.mock("../../services/api", () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn() },
}));

jest.mock("../../services/socket", () => ({
  connectSocket: jest.fn(),
  disconnectSocket: jest.fn(),
}));

const ME = "me1";
const NOW = new Date().toISOString();

const conversationsFixture = [
  {
    _id: "c1",
    id: "c1",
    customer: ME,
    tailor: "d1",
    lastMessage: "Hello from designer",
    lastMessageAt: NOW,
    unreadCount: 2,
    otherUser: { id: "d1", _id: "d1", name: "Naina", businessName: "Naina Studio", profileImage: "", role: "TAILOR" },
  },
  {
    _id: "c2",
    id: "c2",
    customer: ME,
    tailor: "d2",
    lastMessage: "Second designer preview",
    lastMessageAt: NOW,
    unreadCount: 0,
    otherUser: { id: "d2", _id: "d2", name: "Rhea", businessName: "Rhea Atelier", profileImage: "", role: "TAILOR" },
  },
];

const messagesFixture = {
  messages: [
    { _id: "m1", id: "m1", conversation: "c1", sender: "d1", text: "Hello from designer", readAt: null, createdAt: NOW },
    { _id: "m2", id: "m2", conversation: "c1", sender: ME, text: "Hi, thanks for replying", readAt: NOW, createdAt: NOW },
  ],
  pagination: { page: 1, limit: 30, total: 2, totalPages: 1, hasMore: false },
};

let socketHandlers;
let fakeSocket;

function setCurrentUser(role = "CUSTOMER") {
  localStorage.setItem(
    "authUser",
    JSON.stringify({ id: ME, _id: ME, role, name: "Test User", email: "test@example.com", isActive: true })
  );
}

function renderMessages(entry = "/customer/messages") {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <Messages />
    </MemoryRouter>
  );
}

beforeAll(() => {
  Element.prototype.scrollIntoView = jest.fn();
});

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  setCurrentUser();
  socketHandlers = {};
  fakeSocket = {
    on: jest.fn((event, handler) => { socketHandlers[event] = handler; }),
    off: jest.fn(),
    emit: jest.fn(),
  };
  connectSocket.mockReturnValue(fakeSocket);
  api.get.mockImplementation(async (path) => {
    if (path === "/conversations") return { conversations: conversationsFixture, totalUnread: 2 };
    if (path.startsWith("/conversations/c1/messages")) return messagesFixture;
    if (path.startsWith("/conversations/c2/messages")) {
      return { messages: [], pagination: { page: 1, limit: 30, total: 0, totalPages: 1, hasMore: false } };
    }
    throw new Error(`Unexpected GET ${path}`);
  });
  api.post.mockImplementation(async (path) => {
    if (path.endsWith("/read")) return { markedCount: 1 };
    if (path === "/conversations/c1/messages") {
      return {
        message: { _id: "m3", id: "m3", conversation: "c1", sender: ME, text: "My sent message", readAt: null, createdAt: NOW },
      };
    }
    return {};
  });
});

describe("Messages (real API)", () => {
  it("shows a loading state while conversations load", () => {
    api.get.mockImplementation(() => new Promise(() => {}));
    renderMessages();
    expect(screen.getByText(/Loading conversations/)).toBeInTheDocument();
  });

  it("loads the conversation list with names, previews, and unread badges", async () => {
    renderMessages();

    expect(await screen.findByText("Naina Studio")).toBeInTheDocument();
    expect(screen.getByText("Rhea Atelier")).toBeInTheDocument();
    expect(screen.getAllByText("Hello from designer").length).toBeGreaterThan(0);
    expect(screen.getByLabelText("2 unread messages")).toHaveTextContent("2");
    expect(api.get).toHaveBeenCalledWith("/conversations");
  });

  it("opens a conversation, loads its history, joins the socket room, and marks it read", async () => {
    renderMessages();
    fireEvent.click(await screen.findByText("Naina Studio"));

    expect(await screen.findByText("Hi, thanks for replying")).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith("/conversations/c1/messages?page=1&limit=30");
    await waitFor(() => expect(api.post).toHaveBeenCalledWith("/conversations/c1/read", {}));
    expect(fakeSocket.emit).toHaveBeenCalledWith("conversation:join", { conversationId: "c1" }, expect.any(Function));
    await waitFor(() => expect(screen.queryByLabelText("2 unread messages")).not.toBeInTheDocument());
  });

  it("sends a message through the API and appends the saved message", async () => {
    renderMessages();
    fireEvent.click(await screen.findByText("Naina Studio"));
    expect(await screen.findByText("Hi, thanks for replying")).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText(/Type a message/), { target: { value: "My sent message" } });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));

    await waitFor(() => expect(screen.getAllByText("My sent message").length).toBeGreaterThanOrEqual(2));
    expect(api.post).toHaveBeenCalledWith("/conversations/c1/messages", { text: "My sent message" });
    expect(screen.getByPlaceholderText(/Type a message/)).toHaveValue("");
  });

  it("keeps the draft and shows an error when sending fails", async () => {
    api.post.mockImplementation(async (path) => {
      if (path.endsWith("/read")) return { markedCount: 0 };
      throw new Error("Network down");
    });
    renderMessages();
    fireEvent.click(await screen.findByText("Naina Studio"));
    expect(await screen.findByText("Hi, thanks for replying")).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText(/Type a message/), { target: { value: "Will fail" } });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Network down");
    expect(screen.getByPlaceholderText(/Type a message/)).toHaveValue("Will fail");
  });

  it("appends a received socket message to the open conversation without refetching", async () => {
    renderMessages();
    fireEvent.click(await screen.findByText("Naina Studio"));
    expect(await screen.findByText("Hi, thanks for replying")).toBeInTheDocument();

    act(() => {
      socketHandlers["message:new"]({
        _id: "m9",
        id: "m9",
        conversation: "c1",
        sender: "d1",
        text: "Live incoming message",
        readAt: null,
        createdAt: NOW,
      });
    });

    await waitFor(() => expect(screen.getAllByText("Live incoming message").length).toBeGreaterThanOrEqual(2));
  });

  it("updates the preview and unread badge for a socket message in another conversation", async () => {
    renderMessages();
    expect(await screen.findByText("Rhea Atelier")).toBeInTheDocument();

    act(() => {
      socketHandlers["message:new"]({
        _id: "m10",
        id: "m10",
        conversation: "c2",
        sender: "d2",
        text: "Fresh preview text",
        readAt: null,
        createdAt: NOW,
      });
    });

    await waitFor(() => expect(screen.getByText("Fresh preview text")).toBeInTheDocument());
    expect(screen.getByLabelText("1 unread messages")).toHaveTextContent("1");
  });

  it("shows the empty conversations state when the user has none", async () => {
    api.get.mockResolvedValue({ conversations: [], totalUnread: 0 });
    renderMessages();

    expect(await screen.findByText("No conversations yet")).toBeInTheDocument();
    expect(screen.getByText(/Message a designer/)).toBeInTheDocument();
  });

  it("shows the empty thread state for a conversation without messages", async () => {
    renderMessages();
    fireEvent.click(await screen.findByText("Rhea Atelier"));

    expect(await screen.findByText("No messages yet")).toBeInTheDocument();
  });

  it("shows an error state and recovers via Retry", async () => {
    api.get
      .mockRejectedValueOnce(new Error("Backend unavailable"))
      .mockResolvedValue({ conversations: conversationsFixture, totalUnread: 2 });
    renderMessages();

    expect(await screen.findByText(/load your conversations/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(await screen.findByText("Naina Studio")).toBeInTheDocument();
  });

  it("opens the conversation named by the conversationId query parameter (designer entry point)", async () => {
    setCurrentUser("TAILOR");
    renderMessages("/messages?conversationId=c1");

    expect(await screen.findByText("Hi, thanks for replying")).toBeInTheDocument();
  });
});
