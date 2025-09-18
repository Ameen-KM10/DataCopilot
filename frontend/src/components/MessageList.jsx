import React, { useRef, useEffect } from "react";
import TableDisplay from "./TableDisplay";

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
      {messages.map((msg, index) =>
        msg.sender === "user" ? (
          <div key={index} className="flex justify-end">
            <div className="max-w-xl px-4 py-2 rounded-lg shadow-md bg-neutral-200 dark:bg-neutral-800 text-right text-gray-900 dark:text-gray-100">
              {msg.text}
            </div>
          </div>
        ) : (
          <div key={index} className="flex justify-start">
            <div className="max-w-2xl text-left text-gray-900 dark:text-gray-100 whitespace-pre-line">
              <div>{msg.text}</div>
              {msg.table && msg.columns && (
                <TableDisplay columns={msg.columns} data={msg.table} />
              )}
            </div>
          </div>
        )
      )}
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
