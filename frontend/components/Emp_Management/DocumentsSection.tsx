import React from "react";
import {
  FileText,
  Upload,
  X,
  Check,
  LoaderCircle,
  Trash2,
  Plus,
} from "lucide-react";
import { SectionHeader } from "./FormFields";
import { DocImage, DOC_TYPES } from "./emp-types";

interface DocumentsSectionProps {
  docImages: DocImage[];
  isExpanded: boolean;
  onToggle: () => void;
  onAddDoc: () => void;
  onRemoveDoc: (index: number) => void;
  onDocFileSelect: (index: number, e: React.ChangeEvent<HTMLInputElement>) => void;
  onDocFieldChange: (index: number, field: string, value: string) => void;
  onDocUpload: (index: number) => void;
  isUploadingDoc: number | null;
  docInputRefs: React.MutableRefObject<(HTMLInputElement | null)[]>;
}

export const DocumentsSection: React.FC<DocumentsSectionProps> = ({
  docImages,
  isExpanded,
  onToggle,
  onAddDoc,
  onRemoveDoc,
  onDocFileSelect,
  onDocFieldChange,
  onDocUpload,
  isUploadingDoc,
  docInputRefs,
}) => (
  <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
    <SectionHeader
      icon={FileText}
      title="Documents"
      isExpanded={isExpanded}
      onToggle={onToggle}
    />
    {isExpanded && (
      <div className="p-5 pt-4 animate-fadeIn">
        {docImages.length === 0 && (
          <div className="text-center py-6 text-gray-400">
            <FileText className="w-10 h-10 mx-auto mb-2 opacity-40" />
            <p className="text-sm">
              No documents added yet. Click below to add.
            </p>
          </div>
        )}

        <div className="space-y-4">
          {docImages.map((doc, index) => (
            <div
              key={index}
              className="p-4 rounded-xl border border-gray-100 bg-gray-50/50 animate-slideIn"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-semibold text-gray-700">
                  Document {index + 1}
                </span>
                <button
                  type="button"
                  onClick={() => onRemoveDoc(index)}
                  className="text-red-400 hover:text-red-600 transition-colors p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {/* Doc Type */}
                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-600">
                    Document Type <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={doc.doc_type}
                    onChange={(e) =>
                      onDocFieldChange(index, "doc_type", e.target.value)
                    }
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm outline-none focus:border-[#139bab] focus:ring-2 focus:ring-[#1cb7c9]/20 appearance-none cursor-pointer"
                  >
                    <option value="">Select type</option>
                    {DOC_TYPES.map((dt) => (
                      <option key={dt} value={dt}>
                        {dt}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Name in Document */}
                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-600">
                    Name in Document
                  </label>
                  <input
                    type="text"
                    value={doc.name_in_doc}
                    onChange={(e) =>
                      onDocFieldChange(index, "name_in_doc", e.target.value)
                    }
                    placeholder="Name as on document"
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 bg-white text-sm outline-none focus:border-[#139bab] focus:ring-2 focus:ring-[#1cb7c9]/20"
                  />
                </div>

                {/* File Select */}
                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-600">
                    File
                  </label>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    ref={(el) => {
                      docInputRefs.current[index] = el;
                    }}
                    onChange={(e) => onDocFileSelect(index, e)}
                    className="w-full text-sm text-gray-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-medium file:bg-[#0f7c89]/10 file:text-[#0f7c89] hover:file:bg-[#0f7c89]/20 cursor-pointer"
                  />
                </div>

                {/* Upload Button */}
                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-600">
                    &nbsp;
                  </label>
                  {doc.uploaded ? (
                    <div className="flex items-center gap-2 px-3 py-2 text-sm text-green-600 font-medium">
                      <Check className="w-4 h-4" /> Uploaded
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onDocUpload(index)}
                      disabled={
                        !doc.file || !doc.doc_type || isUploadingDoc === index
                      }
                      className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#0f7c89] text-white text-sm font-medium hover:bg-[#139bab] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {isUploadingDoc === index ? (
                        <>
                          <LoaderCircle className="w-3.5 h-3.5 animate-spin" />
                          Uploading
                        </>
                      ) : (
                        <>
                          <Upload className="w-3.5 h-3.5" />
                          Upload
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>

              {/* Preview */}
              {doc.preview && (
                <div className="mt-3">
                  <img
                    src={doc.preview}
                    alt="Document preview"
                    className="h-20 w-auto rounded-lg border border-gray-200 object-cover"
                  />
                </div>
              )}
            </div>
          ))}
        </div>

        {docImages.length < 4 && (
          <button
            type="button"
            onClick={onAddDoc}
            className="mt-4 w-full flex items-center justify-center gap-2 py-2.5 rounded-lg border-2 border-dashed border-[#1cb7c9]/30 text-[#0f7c89] text-sm font-medium hover:border-[#1cb7c9]/60 hover:bg-[#0f7c89]/5 transition-all duration-200"
          >
            <Plus className="w-4 h-4" />
            Add Document
          </button>
        )}
      </div>
    )}
  </div>
);
