import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Activity, X, DollarSign, Calendar } from "lucide-react";
import { format } from "date-fns";
import {
  cancelStudentAdmssion,
  getAdmissionCancellationDetailsByRollNumber,
} from "@/server/update-students";
import { AdmissionCancellation } from "@/types/AdmissionCancellation";
import toast from "react-hot-toast";
import { confirmAlert } from "react-confirm-alert";

type Props = {
  handleCancelForm: () => void;
  rollNumber: number;
  status: string;
};

const AdmissionCancelForm: React.FC<Props> = ({
  handleCancelForm,
  rollNumber,
  status,
}) => {
  const [reason, setReason] = useState("");
  // console.log(status);

  const [cancelationDate, setCancelationDate] = useState(
    format(new Date(), "yyyy-MM-dd")
  );
  const [refundOption, setRefundOption] = useState("Not Required");
  const [refundAmount, setRefundAmount] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [cancellationData, setCANCELLATION_DATA] =
    useState<any | null>(null);

  useEffect(() => {
    // If status is 'ADMISSION_CANCELLED', set refund option to 'Request Refund'
    const fetchData = async () => {
      // fetch the cancellation details from server if needed
      const DATA: any = await getAdmissionCancellationDetailsByRollNumber(
        rollNumber
      );
      console.log(DATA.data.CANCELLATION_DATA);

      setCANCELLATION_DATA(DATA.data.CANCELLATION_DATA);
    };
    if (status === "ADMISSION_CANCELLED") {
      fetchData();
    }
  }, [rollNumber, status]);

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const formData = {
        reason,
        rollNumber: rollNumber,
        cancelationDate: new Date(cancelationDate),
        refund: {
          isRequested: refundOption === "Request Refund",
          refundAmount: refundOption === "Request Refund" ? refundAmount : 0,
        },
      };
      // console.log("Form Submitted:", formData);
      const response = await cancelStudentAdmssion(formData);
      // console.log(response);
      setCANCELLATION_DATA(formData as any);
      toast.success("Admission cancelled successfully");
      // handleCancelForm();
    } catch (err) {
      console.error("Error cancelling admission:", err);
      // toast.error(err?.message || "Failed to cancel admission");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmCancel = () => {
    confirmAlert({
      title: "Confirm to submit",
      message: "Once canceled it cannot be revert.",
      buttons: [
        {
          label: "Yes",
          onClick: async () => await handleSubmit(),
        },
        {
          label: "No",
          onClick: () => toast("Cancellation aborted"),
        },
      ],
    });
  };

  const isRefundRequested = refundOption === "Request Refund";

  return (
    <div>
      <Card className="bg-gradient-to-r from-orange-50 to-red-50 border-orange-200 shadow-sm rounded-2xl">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2 text-lg text-orange-800">
            <Activity className="h-5 w-5" />
            <span>Admission Cancellation</span>
          </CardTitle>
        </CardHeader>

        {cancellationData ? (
          <CardContent className="space-y-6">
            {/* Reason */}
            <div className="space-y-2">
              <Label htmlFor="reason" className="text-sm font-medium">
                Reason for Cancellation
              </Label>
              <Textarea
                id="reason"
                placeholder="Enter the reason for cancellation..."
                value={cancellationData.reason ?? "N/A"}
                // onChange={(e) => setReason(e.target.value)}
                className="min-h-[100px]"
                disabled
              />
            </div>

            {/* Cancellation Date */}
            <div className="space-y-2">
              <Label htmlFor="cancelDate" className="text-sm font-medium">
                Cancellation Date
              </Label>
              <div className="relative">
                <Input
                  id="cancelDate"
                  type="date"
                  value={format(
                    new Date(cancellationData.cancelationDate),
                    "yyyy-MM-dd"
                  )}
                  // onChange={(e) => setCancelationDate(e.target.value)}
                  className="w-full pr-10"
                  disabled
                />
                <Calendar className="absolute right-3 top-2.5 h-5 w-5 text-gray-400" />
              </div>
            </div>

            {/* Refund Option */}
            {/* {cancellationData.refund.isRequested && ( */}
            <div className="space-y-2">
              <Label htmlFor="refund" className="text-sm font-medium">
                Refund Option
              </Label>
              <Input
                type="text"
                id="refund"
                disabled
                value={
                  cancellationData.refund.isRequested
                    ? "Refund Requested"
                    : "Refund Not Requested"
                }
                onChange={(e) => setRefundOption(e.target.value)}
                className="w-full border rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-orange-300"
              >
                {/* <option>Request Refund</option> */}
              </Input>
            </div>
            {/* )} */}

            {/* Refund Amount Section */}
            {cancellationData.refund.isRequested && (
              <Card className="bg-gradient-to-r from-orange-50 to-red-50 border-orange-200 mt-4">
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2 text-lg text-orange-800">
                    <DollarSign className="h-5 w-5" />
                    <span>Refund Information</span>
                  </CardTitle>
                </CardHeader>

                <CardContent>
                  <div className="space-y-2">
                    <Label
                      htmlFor="refundAmount"
                      className="text-sm font-medium"
                    >
                      Refund Amount
                    </Label>
                    <Input
                      id="refundAmount"
                      type="number"
                      min="0"
                      step="0.01"
                      value={cancellationData.refund.refundAmount || ""}
                      disabled
                      // onChange={(e) =>
                      //   setRefundAmount(parseFloat(e.target.value) || 0)
                      // }
                      placeholder="Enter refund amount"
                    />
                  </div>
                </CardContent>
              </Card>
            )}
          </CardContent>
        ) : (
          <CardContent className="space-y-6">
            {/* Reason */}
            <div className="space-y-2">
              <Label htmlFor="reason" className="text-sm font-medium">
                Reason for Cancellation
              </Label>
              <Textarea
                id="reason"
                placeholder="Enter the reason for cancellation..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="min-h-[100px]"
              />
            </div>

            {/* Cancellation Date */}
            <div className="space-y-2">
              <Label htmlFor="cancelDate" className="text-sm font-medium">
                Cancellation Date
              </Label>
              <div className="relative">
                <Input
                  id="cancelDate"
                  type="date"
                  value={cancelationDate}
                  onChange={(e) => setCancelationDate(e.target.value)}
                  className="w-full pr-10"
                />
                <Calendar className="absolute right-3 top-2.5 h-5 w-5 text-gray-400" />
              </div>
            </div>

            {/* Refund Option */}
            <div className="space-y-2">
              <Label htmlFor="refund" className="text-sm font-medium">
                Refund Option
              </Label>
              <select
                id="refund"
                value={refundOption}
                onChange={(e) => setRefundOption(e.target.value)}
                className="w-full border rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-orange-300"
              >
                <option>Request Refund</option>
                <option>Not Required</option>
              </select>
            </div>

            {/* Refund Amount Section */}
            {isRefundRequested && (
              <Card className="bg-gradient-to-r from-orange-50 to-red-50 border-orange-200 mt-4">
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2 text-lg text-orange-800">
                    <DollarSign className="h-5 w-5" />
                    <span>Refund Information</span>
                  </CardTitle>
                </CardHeader>

                <CardContent>
                  <div className="space-y-2">
                    <Label
                      htmlFor="refundAmount"
                      className="text-sm font-medium"
                    >
                      Refund Amount
                    </Label>
                    <Input
                      id="refundAmount"
                      type="number"
                      min="0"
                      step="0.01"
                      value={refundAmount || ""}
                      onChange={(e) =>
                        setRefundAmount(parseFloat(e.target.value) || 0)
                      }
                      placeholder="Enter refund amount"
                    />
                  </div>

                  <div className="flex justify-end space-x-2 pt-4 border-t mt-4">
                    <Button variant="outline" onClick={handleCancelForm}>
                      <X className="h-4 w-4" /> Cancel
                    </Button>
                    <Button
                      onClick={handleSubmit}
                      disabled={
                        isSubmitting ||
                        !reason.trim() ||
                        (isRefundRequested &&
                          (!refundAmount || refundAmount <= 0))
                      }
                      className="bg-orange-600 hover:bg-orange-700 flex items-center space-x-2"
                    >
                      <DollarSign className="h-4 w-4" />
                      {isSubmitting ? "Submitting..." : "Confirm Cancel"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Buttons if refund not requested */}
            {!isRefundRequested && (
              <div className="flex justify-end space-x-2 pt-4 border-t">
                <Button variant="outline" onClick={handleCancelForm}>
                  <X className="h-4 w-4" /> Cancel
                </Button>
                <Button
                  onClick={handleConfirmCancel}
                  disabled={isSubmitting || !reason.trim()}
                  className="bg-red-600 hover:bg-red-700 flex items-center space-x-2"
                >
                  <Activity className="h-4 w-4" />
                  {isSubmitting ? "Submitting..." : "Confirm Cancel"}
                </Button>
              </div>
            )}
          </CardContent>
        )}
      </Card>
    </div>
  );
};

export default AdmissionCancelForm;
