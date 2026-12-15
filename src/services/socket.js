import { io } from "socket.io-client";
import { API_BASE_URL } from "./api";
import { getStoredToken } from "../auth/authSession";

const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || API_BASE_URL.replace(/\/api\/?$/, "");

let socket = null;
let socketToken = null;

export function connectSocket() {
  const token = getStoredToken();
  if (!token) {
    disconnectSocket();
    return null;
  }
  if (socket && socketToken === token) {
    return socket;
  }
  if (socket) {
    socket.disconnect();
    socket = null;
    socketToken = null;
  }
  socketToken = token;
  socket = io(SOCKET_URL, {
    auth: { token },
    transports: ["websocket", "polling"],
    autoConnect: true,
  });
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
  }
  socket = null;
  socketToken = null;
}

export default connectSocket;
