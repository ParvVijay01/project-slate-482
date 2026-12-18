"use client";

import { useState, useEffect } from "react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../ui/dialog";
import { Loader2 } from "lucide-react";
import { updateAdminChargesDataAPI } from "@/server/admincharges";
import { RootState } from "../redux/store";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";

interface UpdatePaymentModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: {
    amount: number;
    mode: string;
    UTR?: string;
    chargedFor: string;
  }) => Promise<void>;
  selectedRecord: {
    _id: string;
    rollNo: number;
    qrCodeNumber: string;
    name: string;
    payment: {
      amount: number;
      mode: string;
      UTR?: string;
      chargedFor?: string;
    };
  } | null;
}

const paymentModes = [
  { value: "OFFLINE/CASH", label: "Cash" },
  { value: "OFFLINE/UPI", label: "Online/UPI" },
  { value: "OFFLINE/RTGS", label: "Online/RTGS" },
  { value: "OFFLINE/CARD", label: "Online/Card" },
  { value: "OFFLINE/CHEQUE", label: "Online/Cheque" },
];

const chargedForOptions = [
  { value: "PHASE_CHANGE", label: "Phase Change - ₹1000", amount: 1000 },
  { value: "BATCH_CHANGE", label: "Batch Change - ₹500", amount: 500 },
  {
    value: "DUPLICATE_ID_CARD",
    label: "Duplicate ID Card - ₹200",
    amount: 200,
  },
  {
    value: "DUPLICATE_FEE_RECEIPT",
    label: "Duplicate Fee Receipt - ₹200",
    amount: 200,
  },
  { value: "T_SHIRT_RECEIPT", label: "T-Shirt Receipt - ₹300", amount: 300 },
  { value: "UMBRELLA_RECEIPT", label: "Umbrella Receipt - ₹300", amount: 300 },
];

export const UpdatePaymentModal = ({
  isOpen,
  onOpenChange,
  onSubmit,
  selectedRecord,
}: UpdatePaymentModalProps) => {
  const [amount, setAmount] = useState("");
  const [mode, setMode] = useState("");
  const [UTR, setUTR] = useState("");
  const [chargedFor, setChargedFor] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isOnlineMode = mode !== "OFFLINE/CASH";
  const EMAIL = useSelector((state: RootState) => state.auth.email);
  // Populate form when record is selected
  useEffect(() => {
    if (selectedRecord && isOpen) {
      setAmount(selectedRecord.payment.amount.toString());
      setMode(selectedRecord.payment.mode);
      setUTR(selectedRecord.payment.UTR || "");
      setChargedFor(selectedRecord.payment.chargedFor || "");
    }
  }, [selectedRecord, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!amount || !mode || !chargedFor) {
      return;
    }

    if (isOnlineMode && !UTR.trim()) {
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: {
        amount: number;
        mode: string;
        UTR?: string;
        qrCodeNumber: string;
        chargedFor: string;
      } = {
        amount: parseFloat(amount),
        mode,
        chargedFor,
        qrCodeNumber: selectedRecord ? selectedRecord.qrCodeNumber : "",
      };

      if (isOnlineMode && UTR.trim()) {
        payload.UTR = UTR.trim();
      }

      const respone = await updateAdminChargesDataAPI({
        ...payload,
        email: EMAIL,
      });
      console.log(respone);

      // Success: Show toast and call parent to refetch data
      toast.success("Payment updated successfully!");

      // Call parent's onSubmit to trigger data refetch
      // await onSubmit({
      //   amount: payload.amount,
      //   mode: payload.mode,
      //   UTR: payload.UTR,
      //   chargedFor: payload.chargedFor,
      // });

      onOpenChange(false); // Close the modal

      // Form will be reset when modal closes
    } catch (error: any) {
      console.error("Error updating payment:", error);
      toast.error(error?.respone?.data?.message || "Failed to update payment");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenChange = (open: boolean) => {
    if (!open && !isSubmitting) {
      // Reset form when closing
      setAmount("");
      setMode("");
      setUTR("");
      setChargedFor("");
    }
    onOpenChange(open);
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Update Payment</DialogTitle>
          <DialogDescription>
            Update payment details for{" "}
            {selectedRecord ? (
              <>
                <span className="font-semibold">{selectedRecord.name}</span>{" "}
                (Roll No: {selectedRecord.rollNo})
              </>
            ) : (
              "selected record"
            )}
          </DialogDescription>
        </DialogHeader>

        {selectedRecord && (
          <div className="bg-gray-50 p-3 rounded-lg text-sm space-y-1 mb-4">
            <div className="flex justify-between">
              <span className="text-gray-600">QR Code:</span>
              <span className="font-mono text-xs">
                {selectedRecord.qrCodeNumber}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Roll Number:</span>
              <span className="font-semibold">{selectedRecord.rollNo}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Current Amount:</span>
              <span className="font-semibold">
                ₹{selectedRecord.payment.amount.toLocaleString()}
              </span>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="chargedFor" className="text-sm font-medium">
              Charged For *
            </label>
            <Select
              value={chargedFor}
              onValueChange={(value) => {
                setChargedFor(value);
                const selectedOption = chargedForOptions.find(
                  (option) => option.value === value,
                );
                if (selectedOption) {
                  setAmount(selectedOption.amount.toString());
                }
              }}
              required
              disabled={isSubmitting}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select what this charge is for" />
              </SelectTrigger>
              <SelectContent>
                {chargedForOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label htmlFor="amount" className="text-sm font-medium">
              Amount (₹) *
            </label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              min="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Enter amount"
              required
              disabled={isSubmitting}
              className="bg-gray-50"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="mode" className="text-sm font-medium">
              Payment Mode *
            </label>
            <Select
              value={mode}
              onValueChange={setMode}
              required
              disabled={isSubmitting}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select payment mode" />
              </SelectTrigger>
              <SelectContent>
                {paymentModes.map((paymentMode) => (
                  <SelectItem key={paymentMode.value} value={paymentMode.value}>
                    {paymentMode.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {isOnlineMode && (
            <div className="space-y-2">
              <label htmlFor="utr" className="text-sm font-medium">
                UTR/Transaction ID *
              </label>
              <Input
                id="utr"
                type="text"
                value={UTR}
                onChange={(e) => setUTR(e.target.value)}
                placeholder="Enter UTR/Transaction ID"
                required={isOnlineMode}
                disabled={isSubmitting}
              />
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={
                isSubmitting ||
                !amount ||
                !mode ||
                !chargedFor ||
                parseFloat(amount) <= 0 ||
                (isOnlineMode && !UTR.trim())
              }
              className="bg-blue-600 hover:bg-blue-700"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Updating...
                </>
              ) : (
                "Update Payment"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
