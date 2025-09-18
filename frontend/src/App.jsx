import React, { useState, useEffect } from "react";
// Theme toggle button component
function ThemeToggle() {
  const [isDark, setIsDark] = useState(() => true);

  // On mount, force dark mode if no theme is set
  useEffect(() => {
    const theme = localStorage.getItem("theme");
    if (!theme) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
      setIsDark(true);
    }
  }, []);

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [isDark]);

  useEffect(() => {
    // On mount, check localStorage, prefer dark if not set
    const theme = localStorage.getItem("theme");
    if (theme === "dark" || !theme) setIsDark(true);
    if (theme === "light") setIsDark(false);
  }, []);

  return (
    <button
      className="absolute top-4 right-4 z-50 p-2 rounded-full bg-gray-200 dark:bg-neutral-800 text-gray-700 dark:text-gray-200 shadow hover:bg-gray-300 dark:hover:bg-neutral-700 transition"
      onClick={() => setIsDark((d) => !d)}
      aria-label="Toggle theme"
    >
      {isDark ? (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-6 w-6"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21 12.79A9 9 0 1111.21 3a7 7 0 109.79 9.79z"
          />
        </svg>
      ) : (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-6 w-6"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <circle cx="12" cy="12" r="5" />
          <path d="M12 1v2m0 18v2m11-11h-2M3 12H1m16.95 6.95l-1.41-1.41M6.34 6.34L4.93 4.93m12.02 0l-1.41 1.41M6.34 17.66l-1.41 1.41" />
        </svg>
      )}
    </button>
  );
}
import MessageList from "./components/MessageList";
import TableDisplay from "./components/TableDisplay";
import InputForm from "./components/InputForm";
// Removed old FileUploader import
import { FileUpload } from "@/components/ui/file-upload";
import "./index.css"; // Make sure this is linked to your compiled Tailwind CSS file

function App() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [datasetUploaded, setDatasetUploaded] = useState(false);

  // Handler for shadcn/ui FileUpload
  const handleFileUpload = async (files) => {
    if (!files || files.length === 0) return;
    setLoading(true);
    const file = files[0];
    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch("http://localhost:5000/upload", {
        method: "POST",
        body: formData,
      });
      const data = await response.json();
      if (response.ok) {
        setMessages([
          {
            text: `Dataset uploaded successfully! Rows: ${
              data.rows
            }, Columns: ${data.columns.join(", ")}`,
            sender: "bot",
          },
          { text: "How can I help you analyze the data?", sender: "bot" },
        ]);
        setDatasetUploaded(true);
      } else {
        setMessages([{ text: `Error: ${data.error}`, sender: "bot" }]);
      }
    } catch (error) {
      setMessages([
        { text: "Connection failed. Is the server running?", sender: "bot" },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async (question) => {
    const userMessage = { text: question, sender: "user" };
    setMessages((prevMessages) => [...prevMessages, userMessage]);
    setLoading(true);

    try {
      const response = await fetch("http://localhost:5000/ask", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ question }),
      });

      const data = await response.json();
      // If table is present, pass it to MessageList
      const botMessage = {
        text: data.answer,
        sender: "bot",
        table: data.table || null,
        columns: data.columns || null,
      };
      setMessages((prevMessages) => [...prevMessages, botMessage]);
    } catch (error) {
      const errorMessage = {
        text: "Sorry, I couldn't get an answer. Please check the server.",
        sender: "bot",
      };
      setMessages((prevMessages) => [...prevMessages, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-gray-100 dark:bg-neutral-900 relative">
      <ThemeToggle />
      {!datasetUploaded ? (
        <div className="flex flex-1 items-center justify-center min-h-screen">
          <div className="w-full max-w-4xl min-h-96 border border-dashed bg-white dark:bg-neutral-950 border-neutral-200 dark:border-neutral-800 rounded-lg flex flex-col items-center justify-center p-8">
            <FileUpload onChange={handleFileUpload} />
            {loading && (
              <div className="mt-4 text-center text-gray-500">Uploading...</div>
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center w-full h-screen">
          <div
            className="w-full max-w-3xl mx-auto flex-1 flex flex-col pb-28"
            style={{ height: "100vh", overflowY: "auto" }}
          >
            <MessageList messages={messages} loading={loading} />
          </div>
          <div className="w-full max-w-3xl mx-auto fixed bottom-0 left-1/2 -translate-x-1/2 bg-transparent z-40 mb-4">
            <InputForm onSendMessage={handleSendMessage} loading={loading} />
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
