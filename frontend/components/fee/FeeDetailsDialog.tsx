"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { CalendarClock, ChevronDown, ChevronUp, Loader2 } from "lucide-react";
import { FeeRecord } from "./fee-types";
import { getStatusBadge, calculateFeeStatus } from "./fee-status-utils";
import InstallmentInvoice from "../invoices/InstallmentInvoice";
import { Invoice } from "@/types/payment";
import { getStudentAddress } from "../../server/server";
import { updateDueDateAndInstallments } from "../../server/fee";
import { getIDCardInfoByRollNumber } from "../../server/confirmadmission";
import toast from "react-hot-toast";
import { useAppSelector } from "../redux/hooks";
import { RootState } from "../redux/store";

interface FeeDetailsDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  selectedStudent: FeeRecord | null;
  setSelectedStudent: React.Dispatch<React.SetStateAction<FeeRecord | null>>;
}

// Helper function to convert backend status to frontend status
const convertBackendStatus = (
  backendStatus: "PAID" | "UNPAID" | "PARTIAL",
): "paid" | "partial" | "pending" => {
  switch (backendStatus) {
    case "PAID":
      return "paid";
    case "PARTIAL":
      return "partial";
    case "UNPAID":
      return "pending";
    default:
      return "pending";
  }
};

const fmtDate = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString() : "—";

const toInputDate = (iso?: string | null) => {
  if (!iso) return "";
  try {
    return new Date(iso).toISOString().split("T")[0];
  } catch {
    return "";
  }
};

export function FeeDetailsDialog({
  isOpen,
  onOpenChange,
  selectedStudent,
  setSelectedStudent,
}: FeeDetailsDialogProps) {
  const [activeInvoice, setActiveInvoice] = useState<Invoice | null>(null);
  const [studentDetails, setStudentDetails] = useState<{
    currentAddress: string;
    batch: string;
    sessionYear: string;
    course: string;
    image?: { url?: string; public_id?: string };
    medium?: string;
    examCenter?: { address?: string; city?: string };
    rollNoPrefix?: string;
    gender?: string;
  } | null>(null);

  const USER = useAppSelector((state: RootState) => state.auth);
  // ── Edit installment / due-date state ──────────────────────────────────
  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState({
    dueDate: "",
    firstAmount: "",
    firstDueDate: "",
    secondAmount: "",
    secondDueDate: "",
  });

  // Seed the edit form whenever the selected student changes
  useEffect(() => {
    if (selectedStudent) {
      setEditForm({
        dueDate: toInputDate(selectedStudent.dueDate),
        firstAmount: String(selectedStudent.installments?.first?.amount ?? ""),
        firstDueDate: toInputDate(selectedStudent.installments?.first?.dueDate),
        secondAmount: String(
          selectedStudent.installments?.second?.amount ?? "",
        ),
        secondDueDate: toInputDate(
          selectedStudent.installments?.second?.dueDate,
        ),
      });
    }
    // return () => {
    //   setSelectedStudent(null);
    // };
  }, [selectedStudent]);

  // Fetch student address + ID card details when dialog opens and student is selected
  useEffect(() => {
    const fetchDetails = async () => {
      if (selectedStudent && isOpen) {
        try {
          const [addressResponse, idCardResponse] = await Promise.allSettled([
            getStudentAddress(selectedStudent.studentRollNo),
            getIDCardInfoByRollNumber(selectedStudent.studentRollNo),
          ]);

          const addressData =
            addressResponse.status === "fulfilled" &&
            addressResponse.value?.success
              ? addressResponse.value.data
              : null;

          const idCardData =
            idCardResponse.status === "fulfilled"
              ? idCardResponse.value?.data
              : null;

          if (addressData || idCardData) {
            setStudentDetails({
              sessionYear: addressData?.sessionYear ?? "",
              batch: addressData?.batch ?? idCardData?.batch ?? "N/A",
              course: addressData?.course ?? idCardData?.course ?? "N/A",
              currentAddress: addressData?.currentAddress ?? "N/A",
              image: idCardData?.image ?? addressData?.image,
              medium: idCardData?.medium ?? addressData?.medium,
              examCenter: idCardData?.examCenter ?? addressData?.examCenter,
              rollNoPrefix:
                idCardData?.rollNoPrefix ?? addressData?.rollNoPrefix,
              gender: idCardData?.gender ?? addressData?.gender,
            });
          } else {
            setStudentDetails(null);
          }
        } catch (error) {
          console.error("Error fetching student details:", error);
          setStudentDetails(null);
        }
      }
    };
    fetchDetails();
  }, [selectedStudent, isOpen]);

  if (!selectedStudent) return null;

  const remainingAmount =
    selectedStudent.finalFees - selectedStudent.paidAmount;
  const status = selectedStudent.status
    ? convertBackendStatus(selectedStudent.status)
    : calculateFeeStatus(selectedStudent.finalFees, selectedStudent.paidAmount);

  // Helper function to convert submission to Invoice format with GST calculation
  const convertToInvoice = (
    submission: any,
    installmentNumber: number,
    rollNo: number,
  ): Invoice => {
    const amount = submission.amount || 0;

    let taxableValue, cgst, sgst, igst;

    if (submission?.GST_INFO && submission?.GST_INFO.TAXABLE_VALUE) {
      taxableValue = submission.GST_INFO.TAXABLE_VALUE;
      cgst = submission.GST_INFO.CGST || 0;
      sgst = submission.GST_INFO.SGST || 0;
      igst = submission?.GST_INFO?.IGST || 0;
    } else {
      taxableValue = amount / 1.18;
      cgst = taxableValue * 0.09;
      sgst = taxableValue * 0.09;
      igst = 0;
    }

    return {
      name:
        selectedStudent.studentName ||
        `Student ${selectedStudent.studentRollNo}`,
      invoiceNo: submission.receiptNumber || "N/A",
      rollNumber: String(selectedStudent.studentRollNo),
      paymentID: submission.UTR || "N/A",
      batch: studentDetails?.batch || "N/A",
      course: studentDetails?.course || "N/A",
      amount: String(amount),
      date: submission.dateOfReceipt || new Date().toISOString(),
      address: studentDetails?.currentAddress || "N/A",
      GST: {
        CGST: Number(cgst.toFixed(2)),
        SGST: Number(sgst.toFixed(2)),
        IGST: Number(igst.toFixed(2)),
        TAXABLE_VALUE: Number(taxableValue.toFixed(2)),
        TOTAL_AMT_BF_TAX: Number(igst.toFixed(2)),
      },
      mode: submission.mode || "CASH",
    };
  };

  // ── Save handler ────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!editForm.dueDate) {
      toast.error("Please set a due date.");
      return;
    }

    try {
      setSaving(true);
      const payload: any = {
        studentRollNo: selectedStudent.studentRollNo,
        dueDate: editForm.dueDate,
      };

      // Only include installments if at least one field is filled
      if (
        editForm.firstAmount ||
        editForm.firstDueDate ||
        editForm.secondAmount ||
        editForm.secondDueDate
      ) {
        payload.installments = {
          first: {
            amount: Number(editForm.firstAmount) || 0,
            dueDate: editForm.firstDueDate || undefined,
          },
          second: {
            amount: Number(editForm.secondAmount) || 0,
            dueDate: editForm.secondDueDate || undefined,
          },
        };
      }

      await updateDueDateAndInstallments(payload, USER.email);
      toast.success("Due date & installments updated successfully!");
      setEditOpen(false);
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message || "Failed to update. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            Fee Details -{" "}
            {selectedStudent.studentName ||
              `Student ${selectedStudent.studentRollNo}`}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Student Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Student Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-sm font-medium text-gray-600">
                    Student Name:
                  </span>
                  <p className="font-semibold">
                    {selectedStudent.studentName ||
                      `Student ${selectedStudent.studentRollNo}`}
                  </p>
                </div>
                <div>
                  <span className="text-sm font-medium text-gray-600">
                    Roll Number:{" "}
                  </span>
                  <p className="font-semibold">
                    {selectedStudent.studentRollNo}
                  </p>
                </div>
                
                {selectedStudent.approvedBy && (
                  <div>
                    <span className="text-sm font-medium text-gray-600">
                      Approved By:
                    </span>
                    <p className="font-semibold">
                      {selectedStudent.approvedBy}
                    </p>
                  </div>
                  
                )}
                
                <div>
                  <span className="text-sm font-medium text-gray-600">
                    Due Date:
                  </span>
                  <p className="font-semibold">
                    {new Date(selectedStudent.dueDate).toLocaleDateString()}
                  </p>
                </div>
                <div>
                  <span className="text-sm font-medium text-gray-600">
                    Remark:
                  </span>
                  <p className="font-semibold">
                    {selectedStudent.remarks || "—"}
                  </p>
                </div>

              </div>

              {/* Installments summary (read-only) */}
              {selectedStudent.installments && (
                <div className="mt-4 pt-4 border-t border-gray-100 grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-500 font-medium">
                      1st Installment
                    </span>
                    <p className="font-semibold">
                      ₹{selectedStudent.installments.first?.amount ?? "—"}{" "}
                      <span className="text-gray-400 font-normal">
                        · due{" "}
                        {fmtDate(selectedStudent.installments.first?.dueDate)}
                      </span>
                    </p>
                  </div>
                  <div>
                    <span className="text-gray-500 font-medium">
                      2nd Installment
                    </span>
                    <p className="font-semibold">
                      ₹{selectedStudent.installments.second?.amount ?? "—"}{" "}
                      <span className="text-gray-400 font-normal">
                        · due{" "}
                        {fmtDate(selectedStudent.installments.second?.dueDate)}
                      </span>
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* ── Edit Due Date & Installments ─────────────────────────── */}
          {selectedStudent.status === "PAID" ? (
            <Card className="border-gray-200 bg-gray-50 opacity-70">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2 text-gray-400">
                  <CalendarClock size={18} />
                  Update Due Date &amp; Installments
                  <span className="ml-auto text-xs font-normal bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                    Fees Fully Paid — No Updates Needed
                  </span>
                </CardTitle>
              </CardHeader>
            </Card>
          ) : (
            <Card className="border-brand-l">
              <CardHeader
                className="cursor-pointer select-none"
                onClick={() => setEditOpen((p) => !p)}
              >
                <CardTitle className="text-base flex items-center justify-between text-brand-n">
                  <span className="flex items-center gap-2">
                    <CalendarClock size={18} />
                    Update Due Date &amp; Installments
                  </span>
                  {editOpen ? (
                    <ChevronUp size={18} />
                  ) : (
                    <ChevronDown size={18} />
                  )}
                </CardTitle>
              </CardHeader>

              {editOpen && (
                <CardContent className="space-y-5">
                  {/* Overall due date — read-only, synced from 2nd installment */}
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                      Overall Due Date
                      <span className="ml-2 text-[10px] font-normal text-gray-400 normal-case tracking-normal">
                        (auto-synced from 2nd installment)
                      </span>
                    </label>
                    <input
                      type="date"
                      value={editForm.dueDate}
                      readOnly
                      disabled
                      className="border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-400 bg-gray-50 cursor-not-allowed max-w-xs"
                    />
                  </div>

                  <Separator />

                  {/* Installment grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* 1st Installment */}
                    <div className="space-y-3">
                      <h4 className="text-xs font-bold text-brand-n uppercase tracking-widest flex items-center gap-1">
                        <span className="w-1 h-4 rounded-full bg-brand-n inline-block" />
                        1st Installment
                      </h4>
                      <div className="flex flex-col gap-1">
                        <label className="text-xs text-gray-500 font-medium">
                          Amount (₹)
                        </label>
                        <input
                          type="number"
                          value={editForm.firstAmount}
                          onChange={(e) =>
                            setEditForm((p) => ({
                              ...p,
                              firstAmount: e.target.value,
                            }))
                          }
                          placeholder="e.g. 30000"
                          className="border border-brand-l rounded-xl px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-brand-n focus:ring-1 focus:ring-brand-n"
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-xs text-gray-500 font-medium">
                          Due Date
                        </label>
                        <input
                          type="date"
                          value={editForm.firstDueDate}
                          onChange={(e) =>
                            setEditForm((p) => ({
                              ...p,
                              firstDueDate: e.target.value,
                            }))
                          }
                          className="border border-brand-l rounded-xl px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-brand-n focus:ring-1 focus:ring-brand-n"
                        />
                      </div>
                    </div>

                    {/* 2nd Installment */}
                    <div className="space-y-3">
                      <h4 className="text-xs font-bold text-brand-d uppercase tracking-widest flex items-center gap-1">
                        <span className="w-1 h-4 rounded-full bg-brand-d inline-block" />
                        2nd Installment
                      </h4>
                      <div className="flex flex-col gap-1">
                        <label className="text-xs text-gray-500 font-medium">
                          Amount (₹)
                        </label>
                        <input
                          type="number"
                          value={editForm.secondAmount}
                          onChange={(e) =>
                            setEditForm((p) => ({
                              ...p,
                              secondAmount: e.target.value,
                            }))
                          }
                          placeholder="e.g. 20000"
                          className="border border-brand-l rounded-xl px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-brand-n focus:ring-1 focus:ring-brand-n"
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-xs text-gray-500 font-medium">
                          Due Date
                        </label>
                        <input
                          type="date"
                          value={editForm.secondDueDate}
                          onChange={(e) =>
                            setEditForm((p) => ({
                              ...p,
                              secondDueDate: e.target.value,
                              dueDate: e.target.value,
                            }))
                          }
                          className="border border-brand-l rounded-xl px-3 py-2 text-sm text-gray-700 focus:outline-none focus:border-brand-n focus:ring-1 focus:ring-brand-n"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-3 justify-end pt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setEditOpen(false)}
                      disabled={saving}
                    >
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      onClick={handleSave}
                      disabled={saving}
                      className="bg-brand-n hover:bg-brand-d text-white flex items-center gap-2"
                    >
                      {saving ? (
                        <>
                          <Loader2 size={14} className="animate-spin" />
                          Saving…
                        </>
                      ) : (
                        "Save Changes"
                      )}
                    </Button>
                  </div>
                </CardContent>
              )}
            </Card>
          )}

          {/* Fee Breakdown */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Fee Breakdown</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Total Fees:</span>
                    <span className="font-semibold">
                      ₹{selectedStudent.totalFees?.toLocaleString() || "N/A"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Discount:</span>
                    <span className="font-semibold text-green-600">
                      -₹{selectedStudent.discount?.toLocaleString() || "0"}
                    </span>
                  </div>
                </div>

                <Separator />

                <div className="flex justify-between text-lg">
                  <span className="font-medium">Final Fees:</span>
                  <span className="font-bold">
                    ₹{selectedStudent.finalFees.toLocaleString()}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Paid Amount:</span>
                    <span className="font-semibold text-green-600">
                      ₹{selectedStudent.paidAmount.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Remaining Amount:</span>
                    <span
                      className={`font-semibold ${
                        remainingAmount > 0 ? "text-red-600" : "text-green-600"
                      }`}
                    >
                      ₹{remainingAmount.toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Payment Status:</span>
                  <Badge className={getStatusBadge(status)}>
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Payment History */}
          {selectedStudent.submissions &&
            selectedStudent.submissions.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Payment History</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {selectedStudent.submissions.map((submission, index) => {
                      const installmentNumber = index + 1;
                      const invoice = convertToInvoice(
                        submission,
                        installmentNumber,
                        selectedStudent.studentRollNo,
                      );

                      return (
                        <div
                          key={index}
                          className="border rounded-lg p-4 bg-gray-50"
                        >
                          <div className="flex flex-col gap-4">
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                              <div>
                                <span className="text-gray-600">
                                  Installment:
                                </span>
                                <p className="font-semibold">
                                  #{installmentNumber}
                                </p>
                              </div>
                              <div>
                                <span className="text-gray-600">Amount:</span>
                                <p className="font-semibold">
                                  ₹{submission.amount.toLocaleString()}
                                </p>
                              </div>
                              <div>
                                <span className="text-gray-600">Mode:</span>
                                <p className="font-semibold">
                                  {submission.mode}
                                </p>
                              </div>
                              <div>
                                <span className="text-gray-600">Date:</span>
                                <p className="font-semibold">
                                  {new Date(
                                    submission.dateOfReceipt,
                                  ).toDateString()}
                                </p>
                              </div>
                              <div className="col-span-2">
                                <span className="text-gray-600">
                                  Receipt No:
                                </span>
                                <p className="font-semibold">
                                  {submission.receiptNumber || "N/A"}
                                </p>
                              </div>
                              {submission.UTR && (
                                <div className="col-span-2">
                                  <span className="text-gray-600">UTR:</span>
                                  <p className="font-semibold">
                                    {submission.UTR}
                                  </p>
                                </div>
                              )}<div>
                                <span className="text-gray-600">Remark:</span>
                                <p className="font-semibold">
                                  {selectedStudent.submissions[0]?.remarks || "—"}
                                </p>
                              </div>
                        

                            </div>

                            {/* Download Receipt Button */}
                            <div className="flex justify-end">
                              <InstallmentInvoice
                                invoice={invoice}
                                selectedStudent={selectedStudent}
                                desc={`Installment #${installmentNumber} - Fee Payment`}
                                extraStudentDetails={
                                  studentDetails
                                    ? {
                                        image: studentDetails.image,
                                        medium: studentDetails.medium,
                                        examCenter: studentDetails.examCenter,
                                        rollNoPrefix:
                                          studentDetails.rollNoPrefix,
                                        gender: studentDetails.gender,
                                      }
                                    : undefined
                                }
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}

          {/* No Payment History Message */}
          {(!selectedStudent.submissions ||
            selectedStudent.submissions.length === 0) && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Payment History</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-500 text-center py-4">
                  No payments recorded yet.
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
