import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { UploadCloud, File, X, AlertCircle } from 'lucide-react';
import axios from 'axios';

const API_BASE_URL = '/api';

export default function UploadView() {
  const [files, setFiles] = useState([]);
  const [error, setError] = useState(null);
  const [uploading, setUploading] = useState(false);
  const navigate = useNavigate();

  const onDrop = useCallback((e) => {
    e.preventDefault();
    const droppedFiles = Array.from(e.dataTransfer.files);
    handleFiles(droppedFiles);
  }, [files]);

  const onFileSelect = (e) => {
    handleFiles(Array.from(e.target.files));
  };

  const handleFiles = (newFiles) => {
    setError(null);
    const validFiles = newFiles.filter(f => 
      ['application/pdf', 'image/jpeg', 'image/png'].includes(f.type)
    );
    
    if (validFiles.length !== newFiles.length) {
      setError("Only PDF, JPG, JPEG, and PNG files are allowed.");
    }
    
    if (files.length + validFiles.length > 5) {
      setError("Maximum 5 files allowed.");
      return;
    }
    
    setFiles(prev => [...prev, ...validFiles]);
  };

  const removeFile = (index) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleUpload = async () => {
    if (files.length === 0) return;
    
    setUploading(true);
    setError(null);
    
    const formData = new FormData();
    files.forEach(file => {
      formData.append('files', file);
    });

    try {
      const response = await axios.post(`${API_BASE_URL}/upload/`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      const { session_id } = response.data;
      navigate(`/processing/${session_id}`);
    } catch (err) {
      setError(err.response?.data?.detail || "Upload failed. Please try again.");
      setUploading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-100">
        <div className="p-8">
          <h2 className="text-3xl font-bold text-slate-800 mb-2">Upload Documents</h2>
          <p className="text-slate-500 mb-8">
            Upload up to 5 identity documents (ID, Passport, Utility Bill) for verification.
          </p>

          {error && (
            <div className="mb-6 bg-red-50 text-red-600 p-4 rounded-xl flex items-start border border-red-100">
              <AlertCircle className="w-5 h-5 mr-3 flex-shrink-0 mt-0.5" />
              <p className="font-medium">{error}</p>
            </div>
          )}

          <div 
            onDragOver={(e) => e.preventDefault()} 
            onDrop={onDrop}
            className="border-2 border-dashed border-slate-300 rounded-2xl p-10 text-center hover:bg-blue-50 hover:border-blue-400 transition-colors cursor-pointer group"
          >
            <input 
              type="file" 
              multiple 
              onChange={onFileSelect} 
              className="hidden" 
              id="file-upload"
              accept=".pdf,.jpg,.jpeg,.png"
            />
            <label htmlFor="file-upload" className="cursor-pointer flex flex-col items-center">
              <div className="w-20 h-20 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform shadow-inner">
                <UploadCloud className="w-10 h-10" />
              </div>
              <span className="text-xl font-semibold text-slate-700 mb-2">
                Click to upload or drag and drop
              </span>
              <span className="text-slate-500">
                PDF, JPG, JPEG, PNG (Max 5 files)
              </span>
            </label>
          </div>

          {files.length > 0 && (
            <div className="mt-8">
              <h3 className="text-lg font-medium text-slate-700 mb-4 flex items-center justify-between">
                <span>Selected Files ({files.length}/5)</span>
                <button 
                  onClick={() => setFiles([])}
                  className="text-sm font-medium text-slate-400 hover:text-red-500 transition-colors"
                >
                  Clear All
                </button>
              </h3>
              <div className="space-y-3">
                {files.map((file, idx) => (
                  <div key={idx} className="flex items-center justify-between p-4 bg-slate-50 border border-slate-200 rounded-xl group hover:shadow-md hover:border-slate-300 transition-all">
                    <div className="flex items-center overflow-hidden">
                      <div className="p-3 bg-white rounded-lg shadow-sm border border-slate-100 mr-4">
                        <File className="w-6 h-6 text-indigo-500" />
                      </div>
                      <div className="truncate">
                        <p className="font-medium text-slate-800 truncate">{file.name}</p>
                        <p className="text-xs text-slate-500 font-medium mt-0.5">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => removeFile(idx)}
                      className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors focus:outline-none"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        
        <div className="bg-slate-50 p-6 border-t border-slate-200 flex justify-end">
          <button
            onClick={handleUpload}
            disabled={files.length === 0 || uploading}
            className={`px-8 py-3.5 rounded-xl font-bold text-white transition-all ${
              files.length === 0 || uploading 
                ? 'bg-slate-300 cursor-not-allowed' 
                : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-blue-500/30'
            }`}
          >
            {uploading ? (
              <span className="flex items-center">
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Processing...
              </span>
            ) : 'Verify Documents'}
          </button>
        </div>
      </div>
    </div>
  );
}
