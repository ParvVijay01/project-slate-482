import React, { useState } from "react";
import toast from "react-hot-toast";
import { useAppSelector } from "@/components/redux/hooks";
import {
  ChevronDown,
  ChevronUp,
  Tag,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  IndianRupee,
  Hash,
  Trash2,
} from "lucide-react";
import { checkAndSaveRollNumberDiscount, deleteRollNumberDiscount } from "@/server/confirmadmission";

interface RollNumberDiscountCheckerProps {
  formNumber: number | string;
}

interface DiscountResult {
  success: boolean;
  message: string;
  data?: {
    formNumber: number;
    rollNumber: number;
    oldStudentName: string;
    amount: number;
    updatedBy: string;
    _id: string;
    createdAt: string;
    updatedAt: string;
  };
}

const RollNumberDiscountChecker: React.FC<RollNumberDiscountCheckerProps> = ({
  formNumber,
}) => {
  const EMAIL = useAppSelector((state) => state.auth.email);

  const [isOpen, setIsOpen] = useState(false);
  const [rollNumber, setRollNumber] = useState<string>("");
  const [amount, setAmount] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [result, setResult] = useState<DiscountResult | null>(null);

  const handleDeleteDiscount = async () => {
    if (!result?.data?.formNumber || !result?.data?.rollNumber) {
      toast.error("Cannot determine form or roll number to delete.");
      return;
    }

    setDeleting(true);
    try {
      const response = await deleteRollNumberDiscount(
        result.data.formNumber,
        result.data.rollNumber
      );

      if (response.success) {
        toast.success(response.message || "Discount Deleted", { duration: 5000 });
        setResult(null);
        setRollNumber("");
        setAmount("");
      } else {
        toast.error(response.message || "Failed to delete discount", { duration: 5000 });
      }
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Something went wrong. Please try again.";
      toast.error(msg);
    } finally {
      setDeleting(false);
    }
  };

  const handleCheck = async () => {
    if (!rollNumber.trim()) {
      toast.error("Please enter a Roll Number.");
      return;
    }
    if (!amount.trim() || isNaN(Number(amount)) || Number(amount) <= 0) {
      toast.error("Please enter a valid discount amount.");
      return;
    }
    if (!EMAIL) {
      toast.error("User email not found. Please log in again.");
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const json: DiscountResult = await checkAndSaveRollNumberDiscount({
        formNumber: Number(formNumber),
        rollNumber: Number(rollNumber),
        amount: Number(amount),
        email: EMAIL,
      });

      setResult(json);

      if (json.success) {
        toast.success(json.message, { duration: 5000 });
      } else {
        toast.error(json.message, { duration: 5000 });
      }
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Something went wrong. Please try again.";
      toast.error(msg);
      setResult({ success: false, message: msg });
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setRollNumber("");
    setAmount("");
    setResult(null);
  };

  return (
    <div className="w-full mb-4 rounded-2xl border border-brand-l overflow-hidden shadow-sm">
      {/* Toggle Header */}
      <button
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full flex items-center justify-between px-5 py-3 bg-gradient-to-r from-brand-n/10 to-brand-l/10 hover:from-brand-n/20 hover:to-brand-l/20 transition-colors duration-200 group"
        aria-expanded={isOpen}
      >
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-full bg-brand-n/15 flex items-center justify-center">
            <Tag size={15} className="text-brand-n" />
          </span>
          <span className="text-sm font-semibold text-brand-d">
            Verify Roll Number Discount
          </span>
          <span className="text-xs text-gray-400 font-normal hidden sm:inline">
            — Check &amp; apply old student discount for Form #{formNumber}
          </span>
        </div>
        <span className="text-brand-n transition-transform duration-200">
          {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </span>
      </button>

      {/* Collapsible Body */}
      <div
        className={`transition-all duration-300 ease-in-out ${
          isOpen ? "max-h-[600px] opacity-100" : "max-h-0 opacity-0"
        } overflow-hidden`}
      >
        <div className="bg-white px-5 py-5 border-t border-brand-l/50">
          {/* Auto-filled form number info */}
          <div className="flex items-center gap-2 mb-4 px-3 py-2 rounded-lg bg-gray-50 border border-gray-200">
            <Hash size={14} className="text-gray-400" />
            <span className="text-xs text-gray-500">Form Number</span>
            <span className="ml-auto text-sm font-bold text-brand-n">
              #{formNumber}
            </span>
            <span className="text-[10px] text-gray-400 bg-gray-200 px-2 py-0.5 rounded-full">
              Auto-filled
            </span>
          </div>

          {/* Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
            {/* Roll Number */}
            <div className="flex flex-col gap-1">
              <label
                htmlFor="rdc-roll-number"
                className="text-xs font-semibold text-gray-500 uppercase tracking-wide"
              >
                Old Student Roll Number
              </label>
              <div className="flex items-center border border-gray-300 rounded-xl overflow-hidden focus-within:border-brand-n focus-within:ring-1 focus-within:ring-brand-n">
                <span className="px-3 py-2 bg-gray-50 border-r border-gray-200">
                  <Hash size={14} className="text-gray-400" />
                </span>
                <input
                  id="rdc-roll-number"
                  type="number"
                  placeholder="e.g. 1003"
                  value={rollNumber}
                  onChange={(e) => setRollNumber(e.target.value)}
                  className="flex-1 px-3 py-2 text-sm text-gray-800 outline-none bg-white"
                  disabled={loading}
                />
              </div>
            </div>

            {/* Amount */}
            <div className="flex flex-col gap-1">
              <label
                htmlFor="rdc-amount"
                className="text-xs font-semibold text-gray-500 uppercase tracking-wide"
              >
                Discount Amount (₹)
              </label>
              <div className="flex items-center border border-gray-300 rounded-xl overflow-hidden focus-within:border-brand-n focus-within:ring-1 focus-within:ring-brand-n">
                <span className="px-3 py-2 bg-gray-50 border-r border-gray-200">
                  <IndianRupee size={14} className="text-gray-400" />
                </span>
                <input
                  id="rdc-amount"
                  type="number"
                  placeholder="e.g. 4000"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="flex-1 px-3 py-2 text-sm text-gray-800 outline-none bg-white"
                  disabled={loading}
                />
              </div>
            </div>
          </div>

          {/* Email (read only) */}
          <div className="flex flex-col gap-1 mb-5">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              Updated By (Email)
            </label>
            <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden bg-gray-50">
              <input
                type="text"
                value={EMAIL || "Not logged in"}
                readOnly
                className="flex-1 px-3 py-2 text-sm text-gray-500 italic outline-none bg-transparent cursor-not-allowed"
              />
              <span className="text-[10px] text-gray-400 bg-gray-200 px-2 py-0.5 rounded-full mr-2">
                Auto
              </span>
            </div>
          </div>

          {/* Result Banner */}
          {result && (
            <div
              className={`mb-4 rounded-xl border px-4 py-3 flex gap-3 items-start ${
                result.success
                  ? "bg-green-50 border-green-300 text-green-800"
                  : "bg-amber-50 border-amber-300 text-amber-800"
              }`}
            >
              <span className="mt-0.5 shrink-0">
                {result.success ? (
                  <CheckCircle2 size={18} className="text-green-600" />
                ) : (
                  <AlertTriangle size={18} className="text-amber-500" />
                )}
              </span>
              <div className="flex-1">
                <p className="text-sm font-semibold mb-1">
                  {result.success
                    ? "Discount Applied!"
                    : "Already Applied / Error"}
                </p>
                <p className="text-xs leading-relaxed">{result.message}</p>
                {result.success && result.data && (
                  <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-green-700">
                    <span className="font-medium">Old Student:</span>
                    <span className="font-bold">
                      {result.data.oldStudentName}
                    </span>
                    <span className="font-medium">Roll No:</span>
                    <span className="font-bold">{result.data.rollNumber}</span>
                    <span className="font-medium">Amount:</span>
                    <span className="font-bold">₹{result.data.amount}</span>
                    <span className="font-medium">Applied By:</span>
                    <span className="font-bold truncate">
                      {result.data.updatedBy}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3">
            <button
              onClick={handleCheck}
              disabled={loading || deleting}
              className="flex items-center gap-2 bg-brand-n hover:bg-brand-d disabled:opacity-60 disabled:cursor-not-allowed text-white px-5 py-2 rounded-xl font-semibold transition active:scale-95 text-sm"
            >
              {loading ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  Checking...
                </>
              ) : (
                <>
                  <Tag size={15} />
                  Check &amp; Apply Discount
                </>
              )}
            </button>

            {result && result.success && (
              <button
                onClick={handleDeleteDiscount}
                disabled={deleting || loading}
                className="flex items-center gap-2 bg-red-50 hover:bg-red-100 text-red-600 px-4 py-2 rounded-xl font-medium transition text-sm disabled:opacity-60 disabled:cursor-not-allowed border border-red-200"
              >
                {deleting ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 size={15} />
                    Delete Discount
                  </>
                )}
              </button>
            )}

            {result && !result.success && (
              <button
                onClick={handleReset}
                disabled={loading || deleting}
                className="flex items-center gap-2 bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-xl font-medium transition text-sm disabled:opacity-60 disabled:cursor-not-allowed"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default RollNumberDiscountChecker;
