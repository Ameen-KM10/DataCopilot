import React, { useState } from 'react';
import MessageList from './components/MessageList';
import InputForm from './components/InputForm';
import FileUploader from './components/FileUploader';
import './index.css'; // Make sure this is linked to your compiled Tailwind CSS file

function App() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [datasetUploaded, setDatasetUploaded] = useState(false);

  const handleUpload = async (file) => {
    setLoading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('http://localhost:5000/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await response.json();
      if (response.ok) {
        setMessages([
          { text: `Dataset uploaded successfully! Rows: ${data.rows}, Columns: ${data.columns.join(', ')}`, sender: 'bot' },
          { text: 'How can I help you analyze the data?', sender: 'bot' }
        ]);
        setDatasetUploaded(true);
      } else {
        setMessages([{ text: `Error: ${data.error}`, sender: 'bot' }]);
      }
    } catch (error) {
      setMessages([{ text: 'Connection failed. Is the server running?', sender: 'bot' }]);
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async (question) => {
    const userMessage = { text: question, sender: 'user' };
    setMessages((prevMessages) => [...prevMessages, userMessage]);
    setLoading(true);

    try {
      const response = await fetch('http://localhost:5000/ask', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ question }),
      });

      const data = await response.json();
      // The server response has a key called 'answer'
      const botMessage = { text: data.answer, sender: 'bot' };
      setMessages((prevMessages) => [...prevMessages, botMessage]);
    } catch (error) {
      const errorMessage = { text: 'Sorry, I couldn\'t get an answer. Please check the server.', sender: 'bot' };
      setMessages((prevMessages) => [...prevMessages, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-gray-100 dark:bg-gray-900">
      <header className="bg-white dark:bg-gray-800 p-4 shadow-sm text-center">
        <h1 className="text-xl font-bold text-gray-800 dark:text-gray-100">Data Assistant 📊</h1>
      </header>
      <MessageList messages={messages} loading={loading} />
      <div className="p-4 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
        {!datasetUploaded ? (
          <FileUploader onUpload={handleUpload} loading={loading} />
        ) : (
          <InputForm onSendMessage={handleSendMessage} loading={loading} />
        )}
      </div>
    </div>
  );
}

export default App;