import React, { useRef, useEffect } from "react";

const MessageList = ({ messages, loading }) => {
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-4">
      {messages.map((msg, index) => (
        <div
          key={index}
          className={`flex ${
            msg.sender === "user" ? "justify-end" : "justify-start"
          }`}
        >
          <div
            className={`max-w-xl px-4 py-2 rounded-lg shadow-md
              ${
                msg.sender === "user"
                  ? "bg-blue-500 text-white"
                  : "bg-gray-300 dark:bg-gray-700 dark:text-gray-100"
              }`}
          >
            {msg.text}
          </div>
        </div>
      ))}
      {loading && (
        <div className="flex justify-start">
          <div className="max-w-xl px-4 py-2 rounded-lg bg-gray-300 dark:bg-gray-700">
            <span className="animate-pulse text-gray-800 dark:text-gray-100">
              Thinking...
            </span>
          </div>
        </div>
      )}
      <div ref={messagesEndRef} />
    </div>
  );
};

export default MessageList;
