import React, { useState } from "react";
import MessageList from "./components/MessageList";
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
      const botMessage = { text: data.answer, sender: "bot" };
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
    <div className="flex flex-col h-screen bg-gray-100 dark:bg-gray-900">
      {!datasetUploaded ? (
        <div className="flex flex-1 items-center justify-center min-h-screen">
          <div className="w-full max-w-4xl min-h-96 border border-dashed bg-white dark:bg-black border-neutral-200 dark:border-neutral-800 rounded-lg flex flex-col items-center justify-center p-8">
            <FileUpload onChange={handleFileUpload} />
            {loading && (
              <div className="mt-4 text-center text-gray-500">Uploading...</div>
            )}
          </div>
        </div>
      ) : (
        <>
          <MessageList messages={messages} loading={loading} />
          <div className="p-4 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
            <InputForm onSendMessage={handleSendMessage} loading={loading} />
          </div>
        </>
      )}
    </div>
  );
}

export default App;
