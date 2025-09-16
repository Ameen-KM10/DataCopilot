import React, { useState } from 'react';

const FileUploader = ({ onUpload, loading }) => {
  const [file, setFile] = useState(null);

  const handleFileChange = (e) => {
    if (e.target.files) {
      setFile(e.target.files[0]);
    }
  };

  const handleUploadClick = () => {
    if (file) {
      onUpload(file);
    }
  };

  return (
    <div className="flex items-center space-x-2">
      <input
        type="file"
        onChange={handleFileChange}
        className="block w-full text-sm text-gray-500
          file:mr-4 file:py-2 file:px-4
          file:rounded-full file:border-0
          file:text-sm file:font-semibold
          file:bg-blue-50 file:text-blue-700
          hover:file:bg-blue-100"
      />
      <button
        onClick={handleUploadClick}
        disabled={!file || loading}
        className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg
          hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500
          disabled:bg-gray-400"
      >
        {loading ? 'Uploading...' : 'Upload'}
      </button>
    </div>
  );
};

export default FileUploader;