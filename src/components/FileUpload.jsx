import { useState, useRef, useCallback } from "react";
import {
  UploadCloud,
  FileText,
  X,
  Image as ImageIcon,
  FileType2,
} from "lucide-react";
import { isSupportedFile, formatFileSize } from "../services/fileParser";
import "./FileUpload.css";

function fileKind(file) {
  const ext = file.name.split(".").pop().toLowerCase();
  if (ext === "pdf") return "pdf";
  if (["png", "jpg", "jpeg", "webp"].includes(ext)) return "image";
  return "text";
}

const KIND_ICON = {
  pdf: FileType2,
  image: ImageIcon,
  text: FileText,
};

export default function FileUpload({
  files,
  setFiles,
  label,
  hint,
  accept = ".pdf,.txt,.md,.markdown,.png,.jpg,.jpeg,.webp",
}) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [warnings, setWarnings] = useState([]);
  const fileInputRef = useRef(null);

  const handleFiles = useCallback(
    (fileList) => {
      const rejected = [];
      const accepted = Array.from(fileList).filter((file) => {
        if (!isSupportedFile(file)) {
          rejected.push(file.name);
          return false;
        }
        if (files.some((f) => f.name === file.name && f.size === file.size)) {
          return false;
        }
        return true;
      });
      if (accepted.length > 0) setFiles([...files, ...accepted]);
      if (rejected.length > 0) {
        setWarnings((w) => [
          ...w,
          `Unsupported file type: ${rejected.join(", ")}`,
        ]);
        // auto-dismiss after a short period
        setTimeout(() => setWarnings((w) => w.slice(1)), 4000);
      }
    },
    [files, setFiles],
  );

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };
  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragOver(false);
  };
  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    handleFiles(e.dataTransfer.files);
  };

  const handleRemove = (index) => setFiles(files.filter((_, i) => i !== index));

  return (
    <div className="file-upload">
      {label && <label className="label">{label}</label>}

      <div
        className={`dropzone ${isDragOver ? "drag-over" : ""} ${files.length ? "has-files" : ""}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
      >
        <span className="dropzone-mark">
          <UploadCloud size={22} />
        </span>
        <span className="dropzone-text">
          Drop files or <strong>browse</strong>
        </span>
        {hint && <span className="dropzone-hint">{hint}</span>}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        className="file-upload-hidden"
        accept={accept}
        multiple
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = "";
        }}
      />

      {warnings.length > 0 && (
        <div className="file-upload-warning" role="status">
          {warnings.map((w, i) => (
            <div key={i} className="file-upload-warning-item">
              {w}
            </div>
          ))}
        </div>
      )}

      {files.length > 0 && (
        <ul className="file-list">
          {files.map((file, index) => {
            const Kind = KIND_ICON[fileKind(file)];
            return (
              <li key={`${file.name}-${file.size}`} className="file-item">
                <span className="file-item-glyph">
                  <Kind size={15} />
                </span>
                <span className="file-item-name" title={file.name}>
                  {file.name}
                </span>
                <span className="file-item-size">
                  {formatFileSize(file.size)}
                </span>
                <button
                  className="file-item-remove"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemove(index);
                  }}
                  title="Remove"
                  aria-label={`Remove ${file.name}`}
                >
                  <X size={14} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
