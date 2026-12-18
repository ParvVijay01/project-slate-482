"use client";

import React, { useEffect, useState } from "react";
import { Batch } from "@/types/Batch";
import { getAllBatches } from "@/server/server";
import { Button } from "@/components/ui/button";
import { X, Plus, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

interface BatchSelectorProps {
  selectedBatchIds: string[];
  onBatchesChange: (batchIds: string[]) => void;
  disabled?: boolean;
}

const BatchSelector: React.FC<BatchSelectorProps> = ({
  selectedBatchIds,
  onBatchesChange,
  disabled = false,
}) => {
  const [allBatches, setAllBatches] = useState<Batch[]>([]);
  const [loading, setLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  // Fetch all batches on mount
  useEffect(() => {
    fetchBatches();
  }, []);

  const fetchBatches = async () => {
    setLoading(true);
    try {
      const response = await getAllBatches();
      setAllBatches(response.batches || response || []);
    } catch (error: any) {
      console.error("Error fetching batches:", error);
      toast.error("Failed to load batches");
    } finally {
      setLoading(false);
    }
  };

  // Get selected batch objects
  const selectedBatches = allBatches.filter((batch) =>
    selectedBatchIds.includes(batch._id || ""),
  );

  // Get available batches (not selected)
  const availableBatches = allBatches.filter(
    (batch) => !selectedBatchIds.includes(batch._id || ""),
  );

  // Add batch
  const handleAddBatch = (batchId: string) => {
    if (!selectedBatchIds.includes(batchId)) {
      onBatchesChange([...selectedBatchIds, batchId]);
    }
    setShowDropdown(false);
  };

  // Remove batch
  const handleRemoveBatch = (batchId: string) => {
    onBatchesChange(selectedBatchIds.filter((id) => id !== batchId));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-4">
        <Loader2 className="h-5 w-5 animate-spin text-[#139bab]" />
        <span className="ml-2 text-sm text-gray-600">Loading batches...</span>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-semibold text-gray-700">
          Batches
        </label>
        <span className="text-xs text-gray-500">
          {selectedBatchIds.length} selected
        </span>
      </div>

      {/* Selected Batches */}
      {selectedBatches.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selectedBatches.map((batch) => (
            <div
              key={batch._id}
              className="flex items-center gap-2 px-3 py-2 bg-[#139bab]/10 text-[#139bab] rounded-lg border border-[#139bab]/30 text-sm font-medium"
            >
              <span className="uppercase">{batch.name}</span>
              {!disabled && (
                <button
                  type="button"
                  onClick={() => handleRemoveBatch(batch._id!)}
                  className="hover:bg-[#139bab]/20 rounded-full p-0.5 transition-colors"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Add Batch Dropdown */}
      {!disabled && availableBatches.length > 0 && (
        <div className="relative">
          <Button
            type="button"
            onClick={() => setShowDropdown(!showDropdown)}
            variant="outline"
            className="w-full border-2 border-dashed border-[#139bab]/30 hover:border-[#139bab] hover:bg-[#139bab]/5 text-[#139bab]"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Batch
          </Button>

          {showDropdown && (
            <>
              {/* Backdrop */}
              <div
                className="fixed inset-0 z-10"
                onClick={() => setShowDropdown(false)}
              />

              {/* Dropdown */}
              <div className="absolute z-20 mt-2 w-full bg-white rounded-xl border-2 border-[#139bab]/20 shadow-xl max-h-60 overflow-y-auto">
                {availableBatches.map((batch) => (
                  <button
                    key={batch._id}
                    type="button"
                    onClick={() => handleAddBatch(batch._id!)}
                    className="w-full px-4 py-3 text-left hover:bg-[#139bab]/10 transition-colors border-b border-gray-100 last:border-b-0"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-800 uppercase">
                        {batch.name}
                      </span>
                      <div className="flex gap-2 flex-wrap">
                        <span
                          className={`text-xs px-2 py-1 rounded-full ${
                            batch.timing === "MORNING"
                              ? "bg-blue-100 text-blue-700"
                              : "bg-orange-100 text-orange-700"
                          }`}
                        >
                          {batch.timing}
                        </span>
                        {batch.medium && (
                          <span className="text-xs px-2 py-1 rounded-full bg-purple-100 text-purple-700">
                            {batch.medium}
                          </span>
                        )}
                        {batch.gender && (
                          <span className="text-xs px-2 py-1 rounded-full bg-pink-100 text-pink-700">
                            {batch.gender}
                          </span>
                        )}
                        <span
                          className={`text-xs px-2 py-1 rounded-full ${
                            batch.isAdmissionOpen
                              ? "bg-green-100 text-green-700"
                              : "bg-gray-100 text-gray-700"
                          }`}
                        >
                          {batch.isAdmissionOpen ? "Open" : "Closed"}
                        </span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Empty State */}
      {selectedBatches.length === 0 && (
        <p className="text-sm text-gray-500 italic">
          No batches selected. Click "Add Batch" to assign batches to this
          course.
        </p>
      )}

      {/* All batches selected */}
      {!disabled && availableBatches.length === 0 && allBatches.length > 0 && (
        <p className="text-sm text-green-600 italic">
          All available batches have been added to this course.
        </p>
      )}
    </div>
  );
};

export default BatchSelector;
