"use client";

import React from "react";
import { Loader2, CreditCard, Banknote } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import toast from "react-hot-toast";
import { IAdmissionRequests } from "@/types/payment";
import { updateAdmissionPayment } from "@/server/sessions";

interface PaymentModalProps {
  isOpen: boolean;
  onClose: (open: boolean) => void;
  request: IAdmissionRequests | null;
  mail: string;
  onSuccess: () => void;
}

const PaymentModal: React.FC<PaymentModalProps> = ({
  isOpen,
  onClose,
  request,
  mail,
  onSuccess,
}) => {
  const [paymentMode, setPaymentMode] = React.useState<
    "offline" | "online" | null
  >(null);
  const [paymentAmount, setPaymentAmount] = React.useState("");
  const [utrNumber, setUtrNumber] = React.useState("");
  const [onlinePaymentMethod, setOnlinePaymentMethod] = React.useState("");
  const [processing, setProcessing] = React.useState(false);

  const reset = () => {
    setPaymentMode(null);
    setPaymentAmount("");
    setUtrNumber("");
    setOnlinePaymentMethod("");
  };

  const handleClose = (open: boolean) => {
    if (!open) reset();
    onClose(open);
  };

  const handleConfirmPayment = async () => {
    if (!request || !paymentMode) return;

    if (!paymentAmount || parseFloat(paymentAmount) <= 0) {
      toast.error("Please enter a valid amount");
      return;
    }

    if (paymentMode === "online") {
      if (!onlinePaymentMethod) {
        toast.error("Please select payment method");
        return;
      }
      if (!utrNumber.trim()) {
        toast.error("Please enter UTR number for online payment");
        return;
      }
    }

    setProcessing(true);
    try {
      await updateAdmissionPayment({
        formNumber: request.formNumber,
        amount: parseFloat(paymentAmount),
        mode:
          paymentMode === "offline"
            ? "OFFLINE/CASH"
            : `OFFLINE/${onlinePaymentMethod}`.toUpperCase(),
        utr: paymentMode === "online" ? utrNumber : undefined,
        mail,
      });

      toast.success(
        `Payment of ₹${parseFloat(paymentAmount).toFixed(2)} processed successfully`,
      );
      reset();
      onClose(false);
      onSuccess();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to process payment");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px] bg-gradient-to-br from-white to-gray-50">
        <DialogHeader className="border-b border-gray-200 pb-4">
          <DialogTitle className="flex items-center gap-3 text-xl font-bold">
            <CreditCard className="h-6 w-6 text-[#139bab]" />
            Process Payment
          </DialogTitle>
          <DialogDescription>
            {request && (
              <div className="mt-2">
                <p className="font-semibold">{request.name}</p>
                <span className="text-sm">Form: {request.formNumber}</span>
              </div>
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {!paymentMode ? (
            <div className="grid grid-cols-2 gap-4">
              <Button
                variant="outline"
                className="h-24 flex flex-col gap-2 border-2 border-gray-200 hover:border-[#139bab] hover:bg-blue-50"
                onClick={() => setPaymentMode("offline")}
              >
                <Banknote className="h-8 w-8 text-[#139bab]" />
                <span className="font-semibold">Pay Offline</span>
              </Button>
              <Button
                variant="outline"
                className="h-24 flex flex-col gap-2 border-2 border-gray-200 hover:border-[#139bab] hover:bg-blue-50"
                onClick={() => setPaymentMode("online")}
              >
                <CreditCard className="h-8 w-8 text-[#139bab]" />
                <span className="font-semibold">Pay Online</span>
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-lg border border-blue-100">
                <h3 className="font-bold text-lg text-gray-900">
                  {paymentMode === "offline"
                    ? "💳 Offline Payment"
                    : "🌐 Online Payment"}
                </h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setPaymentMode(null);
                    setPaymentAmount("");
                    setUtrNumber("");
                    setOnlinePaymentMethod("");
                  }}
                  className="text-[#139bab] hover:bg-white"
                >
                  Change
                </Button>
              </div>

              <div className="space-y-2">
                <Label htmlFor="amount">Amount *</Label>
                <Input
                  id="amount"
                  type="number"
                  placeholder="Enter amount"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  disabled={processing}
                />
              </div>

              {paymentMode === "online" && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="paymentMethod">Payment Method *</Label>
                    <Select
                      value={onlinePaymentMethod}
                      onValueChange={setOnlinePaymentMethod}
                      disabled={processing}
                    >
                      <SelectTrigger id="paymentMethod">
                        <SelectValue placeholder="Select payment method" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="UPI">UPI</SelectItem>
                        <SelectItem value="CHEQUE">CHEQUE</SelectItem>
                        <SelectItem value="CARD">CARD</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="utr">UTR Number *</Label>
                    <Input
                      id="utr"
                      type="text"
                      placeholder="Enter UTR number"
                      value={utrNumber}
                      onChange={(e) => setUtrNumber(e.target.value)}
                      disabled={processing}
                    />
                  </div>
                </>
              )}

              <Button
                className="w-full bg-gradient-to-r from-[#139bab] to-[#0d7a8a] hover:from-[#0d7a8a] hover:to-[#065d6c] text-white font-bold py-2 shadow-md"
                onClick={handleConfirmPayment}
                disabled={processing}
              >
                {processing ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  "✓ Confirm Payment"
                )}
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PaymentModal;
