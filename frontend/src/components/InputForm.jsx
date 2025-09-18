import React, { useState } from "react";

const InputForm = ({ onSendMessage, loading }) => {
  const [input, setInput] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (input.trim() && !loading) {
      onSendMessage(input);
      setInput("");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="relative w-full flex items-center">
      <input
        type="text"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder="Ask a question about your data..."
        className="flex-1 px-4 py-4 pr-12 rounded-md bg-white dark:bg-neutral-900 dark:text-gray-100 border border-gray-200 dark:border-neutral-800 focus:outline-none focus:ring-2 focus:ring-neutral-500 text-base min-h-[3rem]"
        style={{ minHeight: "3rem" }}
      />
      <button
        type="submit"
        disabled={!input.trim() || loading}
        className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-neutral-700 hover:bg-neutral-600 disabled:bg-gray-400 text-gray-100 flex items-center justify-center focus:outline-none"
        style={{ height: "2.5rem", width: "2.5rem" }}
        tabIndex={-1}
        aria-label="Send"
      >
        <svg
          width="32"
          height="32"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-6 h-6"
        >
          {/* <circle cx="12" cy="12" r="12" fill="#888888" /> */}
          <path
            d="M12 16V8"
            stroke="#fff"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M8 12l4-4 4 4"
            stroke="#fff"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </form>
  );
};

export default InputForm;
