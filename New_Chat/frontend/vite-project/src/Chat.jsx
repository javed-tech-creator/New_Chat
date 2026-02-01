import { useEffect, useState } from "react";
import axios from "axios";
import { socket } from "./socket";

const BACKEND = "http://localhost:5000";

//  DEMO USER (login ke baad ye real userId hoga)
const loggedInUser = {
  _id: "USER1_ID_FROM_DB",
  name: "Javed",
};

function Chat() {
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");

  useEffect(() => {
    socket.emit("register", loggedInUser._id);

    socket.on("receive_message", (msg) => {
      setMessages((prev) => [...prev, msg]);
    });

    return () => socket.off("receive_message");
  }, []);

  useEffect(() => {
    axios.get(`${BACKEND}/users`).then((res) => {
      setUsers(res.data.filter(u => u._id !== loggedInUser._id));
    });
  }, []);

  const openChat = async (user) => {
    setSelectedUser(user);
    const res = await axios.get(
      `${BACKEND}/messages/${loggedInUser._id}/${user._id}`
    );
    setMessages(res.data);
  };

  const sendMessage = () => {
    if (!text.trim()) return;

    const data = {
      sender: loggedInUser._id,
      receiver: selectedUser._id,
      text,
    };

    socket.emit("send_message", data);
    setMessages((prev) => [...prev, data]);
    setText("");
  };

  return (
    <div className="flex h-screen">

      {/* 👤 USERS */}
      <div className="w-1/4 border-r p-4">
        <h3 className="font-semibold mb-3">Users</h3>
        {users.map((u) => (
          <div
            key={u._id}
            onClick={() => openChat(u)}
            className={`p-2 cursor-pointer rounded ${
              selectedUser?._id === u._id ? "bg-gray-200" : ""
            }`}
          >
            {u.name}
          </div>
        ))}
      </div>

      {/* 💬 CHAT */}
      <div className="flex-1 flex flex-col p-4">
        {selectedUser ? (
          <>
            <h3 className="font-semibold mb-2">{selectedUser.name}</h3>

            <div className="flex-1 overflow-y-auto border p-3 mb-3">
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={`mb-2 ${
                    m.sender === loggedInUser._id
                      ? "text-right"
                      : "text-left"
                  }`}
                >
                  <span className="bg-gray-200 px-3 py-1 rounded">
                    {m.text}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                className="flex-1 border px-3 py-2 rounded"
              />
              <button
                onClick={sendMessage}
                className="bg-black text-white px-4 rounded"
              >
                Send
              </button>
            </div>
          </>
        ) : (
          <p>Select a user to start chat</p>
        )}
      </div>
    </div>
  );
}

export default Chat;
