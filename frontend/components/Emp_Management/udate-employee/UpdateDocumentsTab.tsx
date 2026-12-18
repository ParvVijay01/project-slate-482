"use client";

import React, { useState, useRef } from "react";
import {
  FileText,
  Upload,
  X,
  Check,
  LoaderCircle,
  Trash2,
  Plus,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { uploadStudentImageFile } from "@/server/server";
import { addOrDeleteEmployeeDocument } from "@/server/updateEmployee";
import { DocImage, DOC_TYPES } from "../emp-types";
import { ExistingDocImage } from "./update-types";

interface UpdateDocumentsTabProps {
  initialDocs: ExistingDocImage[];
  empId: string;
}

const UpdateDocumentsTab: React.FC<UpdateDocumentsTabProps> = ({
  initialDocs,
  empId,
}) => {
  const [existingDocs, setExistingDocs] =
    useState<ExistingDocImage[]>(initialDocs);
  const [newDocs, setNewDocs] = useState<DocImage[]>([]);
  const [isUploadingDoc, setIsUploadingDoc] = useState<number | null>(null);
  const [isDeletingDoc, setIsDeletingDoc] = useState<string | null>(null);
  const docInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // ── Add new doc slot ──
  const addDocSlot = () => {
    if (newDocs.length + existingDocs.length >= 4) {
      toast.error("Maximum 4 documents allowed");
      return;
    }
    setNewDocs((prev) => [
      ...prev,
      {
        file: null,
        preview: "",
        name_in_doc: "",
        doc_type: "",
        uploaded: false,
        public_id: "",
        url: "",
      },
    ]);
  };

  const removeDocSlot = (index: number) => {
    setNewDocs((prev) => prev.filter((_, i) => i !== index));
  };

  const handleDocFileSelect = (
    index: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setNewDocs((prev) =>
      prev.map((doc, i) =>
        i === index
          ? {
              ...doc,
              file,
              preview: URL.createObjectURL(file),
              uploaded: false,
              public_id: "",
              url: "",
            }
          : doc
      )
    );
  };

  const handleDocFieldChange = (
    index: number,
    field: string,
    value: string
  ) => {
    setNewDocs((prev) =>
      prev.map((doc, i) => (i === index ? { ...doc, [field]: value } : doc))
    );
  };

  // ── Upload & add new doc ──
  const handleDocUpload = async (index: number) => {
    const doc = newDocs[index];
    if (!doc.file) {
      toast.error("Please select a file first");
      return;
    }
    if (!doc.doc_type) {
      toast.error("Please select document type");
      return;
    }

    setIsUploadingDoc(index);
    try {
      const uploadRes = await uploadStudentImageFile(doc.file);
      const uploadedData = uploadRes.data || uploadRes;
      const public_id = uploadedData.public_id || "";
      const url = uploadedData.url || "";

      await addOrDeleteEmployeeDocument({
        public_id,
        url,
        name_in_doc: doc.name_in_doc,
        doc_type: doc.doc_type.toLowerCase(),
        emp_id: empId,
        task: "ADD",
      });

      // Move to existing docs
      setExistingDocs((prev) => [
        ...prev,
        {
          public_id,
          url,
          name_in_doc: doc.name_in_doc,
          doc_type: doc.doc_type.toUpperCase(),
          _id: Date.now().toString(),
        },
      ]);
      setNewDocs((prev) => prev.filter((_, i) => i !== index));
      toast.success(`${doc.doc_type} added successfully!`);
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        `Failed to add ${doc.doc_type}`;
      toast.error(msg);
    } finally {
      setIsUploadingDoc(null);
    }
  };

  // ── Delete existing doc ──
  const handleDeleteDoc = async (doc: ExistingDocImage) => {
    setIsDeletingDoc(doc._id);
    try {
      await addOrDeleteEmployeeDocument({
        public_id: doc.public_id,
        url: doc.url,
        name_in_doc: doc.name_in_doc,
        doc_type: doc.doc_type.toLowerCase(),
        emp_id: empId,
        task: "DELETE",
      });
      setExistingDocs((prev) => prev.filter((d) => d._id !== doc._id));
      toast.success("Document deleted successfully!");
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to delete document";
      toast.error(msg);
    } finally {
      setIsDeletingDoc(null);
    }
  };

  return (
    <div className="animate-fadeIn space-y-5">
      {/* ── Existing Documents ── */}
      {existingDocs.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-[#0f7c89] mb-3 border-b border-gray-100 pb-2">
            Existing Documents ({existingDocs.length})
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {existingDocs.map((doc) => (
              <div
                key={doc._id}
                className="relative rounded-xl border border-gray-100 overflow-hidden shadow-sm group"
              >
                <a href={doc.url} target="_blank" rel="noreferrer">
                  <img
                    src={doc.url}
                    alt={doc.name_in_doc}
                    className="w-full h-28 object-cover hover:opacity-90 transition-opacity"
                  />
                </a>
                <div className="px-3 py-2 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-gray-700 truncate">
                      {doc.name_in_doc || "—"}
                    </p>
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-[#0f7c89]/10 text-[#0f7c89] uppercase mt-0.5">
                      {doc.doc_type}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteDoc(doc)}
                    disabled={isDeletingDoc === doc._id}
                    className="p-1.5 rounded-lg text-red-400 hover:text-red-600 hover:bg-red-50 transition-all disabled:opacity-50"
                    title="Delete document"
                  >
                    {isDeletingDoc === doc._id ? (
                      <LoaderCircle className="w-4 h-4 animate-spin" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Add New Documents ── */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-[#0f7c89] mb-3 border-b border-gray-100 pb-2">
          Add New Documents
        </p>

        {newDocs.length === 0 && existingDocs.length === 0 && (
          <div className="text-center py-6 text-gray-400">
            <FileText className="w-10 h-10 mx-auto mb-2 opacity-40" />
            <p className="text-sm">
              No documents found. Click below to add.
            </p>
          </div>
        )}

        <div className="space-y-4">
          {newDocs.map((doc, index) => (
            <div
              key={index}
              className="p-4 rounded-xl border border-gray-100 bg-gray-50/50"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-semibold text-gray-700">
                  New Document {index + 1}
                </span>
                <button
                  type="button"
                  onClick={() => removeDocSlot(index)}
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
                      handleDocFieldChange(index, "doc_type", e.target.value)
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
                      handleDocFieldChange(index, "name_in_doc", e.target.value)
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
                    onChange={(e) => handleDocFileSelect(index, e)}
                    className="w-full text-sm text-gray-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-medium file:bg-[#0f7c89]/10 file:text-[#0f7c89] hover:file:bg-[#0f7c89]/20 cursor-pointer"
                  />
                </div>

                {/* Upload Button */}
                <div className="space-y-1">
                  <label className="text-xs font-medium text-gray-600">
                    &nbsp;
                  </label>
                  <button
                    type="button"
                    onClick={() => handleDocUpload(index)}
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
                        Upload & Add
                      </>
                    )}
                  </button>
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

        {newDocs.length + existingDocs.length < 4 && (
          <button
            type="button"
            onClick={addDocSlot}
            className="mt-4 w-full flex items-center justify-center gap-2 py-2.5 rounded-lg border-2 border-dashed border-[#1cb7c9]/30 text-[#0f7c89] text-sm font-medium hover:border-[#1cb7c9]/60 hover:bg-[#0f7c89]/5 transition-all duration-200"
          >
            <Plus className="w-4 h-4" />
            Add Document
          </button>
        )}
      </div>
    </div>
  );
};

export default UpdateDocumentsTab;
