"use client";

import React from "react";
import { BadgeCheck } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { IAdmissionRequests } from "@/types/payment";

interface DiscountDetailsModalProps {
  isOpen: boolean;
  onClose: (open: boolean) => void;
  request: IAdmissionRequests | null;
}

const DiscountDetailsModal: React.FC<DiscountDetailsModalProps> = ({
  isOpen,
  onClose,
  request,
}) => {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md bg-white">
        <DialogHeader className="border-b border-gray-200 pb-4">
          <DialogTitle className="flex items-center gap-3 text-xl font-bold">
            <BadgeCheck className="h-5 w-5 text-green-600" />
            Discount Details
          </DialogTitle>
          <DialogDescription className="text-gray-500 text-sm">
            Discount applied for{" "}
            <span className="font-semibold text-gray-700">
              {request?.name || "this student"}
            </span>
          </DialogDescription>
        </DialogHeader>

        {request?.discount && (
          <div className="py-4 space-y-4">
            <div className="flex justify-between items-center bg-green-50 px-4 py-3 rounded-lg">
              <span className="text-sm text-gray-600 font-medium">
                Discount Amount
              </span>
              <span className="text-green-700 font-bold text-base">
                ₹{request.discount.amount ?? "N/A"}
              </span>
            </div>
            <div className="flex justify-between items-center bg-gray-50 px-4 py-3 rounded-lg">
              <span className="text-sm text-gray-600 font-medium">
                Approved By
              </span>
              <span className="text-gray-800 font-semibold">
                {request.discount.approvedby || "N/A"}
              </span>
            </div>
            <div className="bg-gray-50 px-4 py-3 rounded-lg">
              <span className="text-sm text-gray-600 font-medium block mb-1">
                Remarks
              </span>
              <p className="text-gray-800 text-sm">
                {request.discount.remarks || "No remarks provided."}
              </p>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default DiscountDetailsModal;
