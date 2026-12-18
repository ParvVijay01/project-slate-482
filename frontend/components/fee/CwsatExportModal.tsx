"use client";

import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Download, X } from "lucide-react";

interface CwsatExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  totalPaidForms: number;
  onDownload: (rangeStart: number, rangeEnd: number) => void;
}

export default function CwsatExportModal({
  isOpen,
  onClose,
  totalPaidForms,
  onDownload,
}: CwsatExportModalProps) {
  const BATCH_SIZE = 2000;

  // Calculate number of batches
  const numberOfBatches = Math.ceil(totalPaidForms / BATCH_SIZE);

  // Generate batch ranges
  const generateBatches = () => {
    const batches = [];
    for (let i = 0; i < numberOfBatches; i++) {
      const start = i * BATCH_SIZE + 1;
      const end = Math.min((i + 1) * BATCH_SIZE, totalPaidForms);
      batches.push({ start, end });
    }
    return batches;
  };

  const batches = generateBatches();

  const handleDownload = (start: number, end: number) => {
    onDownload(start, end);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-gray-800">
            Export CWSAT Paid Data
          </DialogTitle>
          <DialogDescription className="text-lg text-gray-600 mt-2">
            Total Paid Forms:{" "}
            <span className="font-semibold text-blue-600">
              {totalPaidForms}
            </span>
          </DialogDescription>
        </DialogHeader>

        <div className="py-6">
          {totalPaidForms === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p className="text-lg">No paid forms available to export</p>
            </div>
          ) : (
            <>
              <div className="mb-4">
                <p className="text-sm text-gray-600">
                  Select a range to download Excel data (Maximum 1000 records
                  per file):
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {batches.map((batch, index) => (
                  <Button
                    key={index}
                    onClick={() => handleDownload(batch.start, batch.end)}
                    variant="outline"
                    className="h-auto py-4 flex flex-col items-center gap-2 hover:bg-blue-50 hover:border-blue-500 transition-all"
                  >
                    <Download className="h-5 w-5 text-blue-600" />
                    <div className="text-center">
                      <div className="text-xs text-gray-500 font-medium">
                        Batch {index + 1}
                      </div>
                      <div className="text-sm font-semibold text-gray-800">
                        {batch.start}–{batch.end}
                      </div>
                    </div>
                  </Button>
                ))}
              </div>
            </>
          )}
        </div>

        <DialogFooter className="flex items-center justify-end gap-2">
          <Button
            onClick={onClose}
            variant="outline"
            className="flex items-center gap-2"
          >
            <X className="h-4 w-4" />
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
