"use client";

import { useState } from "react";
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
import { submitAdminChargesDataAPI } from "@/server/admincharges";
import toast from "react-hot-toast";
import { useSelector } from "react-redux";
import { RootState } from "../redux/store";
import { searchStudent } from "@/server/server";
import { StudentFormData } from "@/types/Student";

interface AddPaymentModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: {
    rollNo: number;
    amount: number;
    mode: string;
    UTR?: string;
    chargedFor: string;
  }) => Promise<void>;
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
  {
    value: "PHASE_CHANGE_EXTENDED",
    label: "Phase Change (Long Extend) - ₹5000",
    amount: 5000,
  },
  { value: "MODULE", label: "Module - ₹200", amount: 200 },
  { value: "BATCH_CHANGE", label: "Batch Change - ₹500", amount: 500 },
  {
    value: "DUPLICATE_ID_CARD",
    label: "Duplicate ID Card - ₹100",
    amount: 100,
  },
  {
    value: "CENTER_CHANGE",
    label: "Exam Center Change - ₹100",
    amount: 100,
  },
  {
    value: "DUPLICATE_FEE_RECEIPT",
    label: "Duplicate Fee Receipt - ₹100",
    amount: 100,
  },
  { value: "T_SHIRT_RECEIPT", label: "T-Shirt Receipt - ₹300", amount: 300 },
  { value: "Hoodie", label: "Hoodie - ₹500", amount: 500 },
  { value: "UMBRELLA_RECEIPT", label: "Umbrella Receipt - ₹300", amount: 300 },
  { value: "BAG", label: "Bag - ₹300", amount: 300 },
];

export const AddPaymentModal = ({
  isOpen,
  onOpenChange,
  onSubmit,
}: AddPaymentModalProps) => {
  const [rollNo, setRollNo] = useState("");
  const [amount, setAmount] = useState("");
  const [mode, setMode] = useState("");
  const [UTR, setUTR] = useState("");
  const [chargedFor, setChargedFor] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const EMAIL = useSelector((state: RootState) => state.auth.email);
  const [verifyingRollNo, setIsVerifyingRollNo] = useState<boolean>(false);
  const [student, setStudent] = useState<StudentFormData | null>(null);

  const isOnlineMode = mode !== "OFFLINE/CASH";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!rollNo || !amount || !mode || !chargedFor) {
      return;
    }

    if (isOnlineMode && !UTR.trim()) {
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: {
        rollNo: number;
        amount: number;
        mode: string;
        UTR?: string;
        chargedFor: string;
      } = {
        rollNo: parseInt(rollNo),
        amount: parseFloat(amount),
        mode,
        chargedFor,
      };

      if (isOnlineMode && UTR.trim()) {
        payload.UTR = UTR.trim();
      }

      const response = await submitAdminChargesDataAPI({
        ...payload,
        email: EMAIL,
      });
      console.log(response);

      // Success: Show toast, close modal and reset form
      toast.success("Payment added successfully!");

      // Call parent's onSubmit to trigger data refetch
      // await onSubmit(payload);

      onOpenChange(false); // Close the modal

      // Reset form
      setRollNo("");
      setAmount("");
      setMode("");
      setUTR("");
      setChargedFor("");
    } catch (error: any) {
      console.error("Error submitting payment:", error);
      toast.error(error?.response?.data?.message || "Failed to add payment");
    } finally {
      setIsSubmitting(false);
      setStudent(null);
    }
  };

  const handleOpenChange = (open: boolean) => {
    if (!open && !isSubmitting) {
      // Reset form when closing
      setRollNo("");
      setAmount("");
      setMode("");
      setUTR("");
      setChargedFor("");
      setStudent(null);
    }
    onOpenChange(open);
  };

  const handleVerifyStudent = async () => {
    try {
      if (!rollNo) {
        toast.error("Please Enter Roll Number");
        return;
      }
      setIsVerifyingRollNo(true);
      const response = await searchStudent(rollNo);

      if (Array.isArray(response) && response.length < 1) {
        toast.error("No Student Found With This Roll Number");
      }

      setStudent(response[0]);
    } catch (error: any) {
      toast.error(error?.reponse?.data?.merssage ?? "Unable to verify student");
    } finally {
      setIsVerifyingRollNo(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add New Payment</DialogTitle>
          <DialogDescription>
            Add a new administrative charge payment record.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2 flex flex-row gap-3 items-center justify-between">
            <div className="w-[80%]">
              <label htmlFor="rollNo" className="text-sm font-medium">
                Roll Number *
              </label>
              <Input
                id="rollNo"
                type="number"
                value={rollNo}
                onChange={(e) => setRollNo(e.target.value)}
                placeholder="Enter roll number"
                required
                disabled={isSubmitting}
              />
            </div>
            <Button
              type="button"
              className="bg-green-200 border-2 self-end border-green-400 hover:bg-green-300 hover:border-green-600 font-bold"
              variant={"outline"}
              color="green"
              onClick={handleVerifyStudent}
            >
              {verifyingRollNo ? "Verifying..." : "Verify"}
            </Button>
          </div>
          {student && (
            <div className="bg-white border-2 border-gray-300 p-4 rounded-xl w-full">
              {/* student details here */}
              <div>
                <h3 className="font-bold">
                  Student Details (Name/Batch/Course)
                </h3>
                <p className="ms-2  text-sm">
                  -{" "}
                  {`${
                    student?.name
                      ?.split(" ")
                      ?.splice(0, 2)
                      ?.join(" ")
                      .toUpperCase() ?? "-"
                  } / ${student?.batch?.toUpperCase() ?? "-"} / ${student?.course?.toUpperCase() ?? "-"}`}
                </p>
              </div>
              <div>
                <h3 className="font-bold">Parent Details (F.N./P.C.N/S.C.N)</h3>
                <p className="ms-2  text-sm">
                  -{" "}
                  {`${
                    student?.parent?.fatherName
                      ?.split(" ")
                      ?.splice(0, 2)
                      ?.join(" ")
                      .toUpperCase() ?? "-"
                  } / ${student?.parent?.parentContact ?? "-"} / ${student?.mobileNumber ?? "-"}`}
                </p>
              </div>
            </div>
          )}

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
                !rollNo ||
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
                  Adding...
                </>
              ) : (
                "Add Payment"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
