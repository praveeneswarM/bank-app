import React, { useState, useCallback } from 'react';
import PropTypes from 'prop-types';
import { useDropzone } from 'react-dropzone';
import { Upload, File, X, CheckCircle, AlertCircle } from 'lucide-react';
import cn from '@/utils/cn';

/**
 * Document upload component
 */
export function DocumentUpload({
  type,
  label,
  accept = 'image/*,application/pdf',
  maxSize = 5,
  onUpload,
  className,
}) {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const onDrop = useCallback(async (acceptedFiles, rejectedFiles) => {
    // Handle rejected files
    if (rejectedFiles.length > 0) {
      const rejection = rejectedFiles[0].errors[0];
      if (rejection.code === 'file-too-large') {
        setError(`File too large. Max size: ${maxSize}MB`);
      } else if (rejection.code === 'file-invalid-type') {
        setError('Invalid file type');
      } else {
        setError(rejection.message);
      }
      return;
    }

    const selectedFile = acceptedFiles[0];
    if (!selectedFile) return;

    setFile(selectedFile);
    setError(null);
    setUploading(true);

    // Simulate upload
    setTimeout(() => {
      setUploading(false);
      setSuccess(true);
      onUpload?.(selectedFile, type);
    }, 1500);
  }, [maxSize, onUpload, type]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: accept.split(',').reduce((acc, curr) => {
      acc[curr.trim()] = [];
      return acc;
    }, {}),
    maxFiles: 1,
    maxSize: maxSize * 1024 * 1024,
  });

  const removeFile = () => {
    setFile(null);
    setError(null);
    setSuccess(false);
  };

  return (
    <div className={cn('space-y-2', className)}>
      <label className="block text-sm font-medium text-ink-primary">
        {label}
      </label>

      <div
        {...getRootProps()}
        className={cn(
          'border-2 border-dashed rounded-lg p-6 transition-colors cursor-pointer',
          isDragActive
            ? 'border-brand-500 bg-brand-500/5'
            : error
            ? 'border-status-error/50 bg-status-error/5'
            : success
            ? 'border-status-success/50 bg-status-success/5'
            : 'border-surface-border hover:border-brand-500/50 hover:bg-surface-elevated/50'
        )}
      >
        <input {...getInputProps()} />

        {file ? (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <File size={24} className="text-brand-500" />
              <div>
                <p className="text-sm font-medium text-ink-primary">{file.name}</p>
                <p className="text-xs text-ink-secondary">
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {uploading && (
                <div className="w-5 h-5 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
              )}
              {success && !uploading && (
                <CheckCircle size={20} className="text-status-success" />
              )}
              {!uploading && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeFile();
                  }}
                  className="p-1 hover:bg-surface-elevated rounded-full"
                >
                  <X size={18} className="text-ink-tertiary hover:text-status-error" />
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="text-center">
            <Upload
              size={32}
              className={cn(
                'mx-auto mb-2',
                error ? 'text-status-error' : 'text-ink-tertiary'
              )}
            />
            <p className="text-sm text-ink-primary mb-1">
              {isDragActive
                ? 'Drop the file here'
                : 'Drag & drop or click to browse'}
            </p>
            <p className="text-xs text-ink-tertiary">
              Accepted: {accept} (Max: {maxSize}MB)
            </p>
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-center gap-1 text-status-error text-xs mt-1">
          <AlertCircle size={12} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <p className="text-status-success text-xs mt-1">
          ✓ Uploaded successfully
        </p>
      )}
    </div>
  );
}

DocumentUpload.propTypes = {
  type: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
  accept: PropTypes.string,
  maxSize: PropTypes.number,
  onUpload: PropTypes.func,
  className: PropTypes.string,
};