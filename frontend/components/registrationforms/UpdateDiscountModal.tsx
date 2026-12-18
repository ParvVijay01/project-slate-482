"use client";

import React, { useEffect, useState } from "react";
import { Loader2, Tag } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import toast from "react-hot-toast";
import { IAdmissionRequests } from "@/types/payment";
import {
  getCWSATDiscount,
  updateDiscountByHOD,
  updateDiscountOnForm,
} from "@/server/server";
import { useAppSelector } from "../redux/hooks";
import { BaseDiscount } from "@/types/Admission";
import { CWSAT_DISCOUNT, ExtraDiscount, OTP_DISCOUNT } from "@/types/Discount";

// ============================================================
// ✏️  CUSTOMIZABLE APPROVER LIST
// Add, remove, or edit entries here. Each entry has:
//   - name  : display name shown in the dropdown
//   - email : email sent to the API
// ============================================================
export const DISCOUNT_APPROVERS = [
  { name: "AS Sir", email: "[EMAIL_ADDRESS]" },
  { name: "BRY Sir", email: "[EMAIL_ADDRESS]" },
  { name: "DA Sir", email: "[EMAIL_ADDRESS]" },
  { name: "DJ Sir", email: "[EMAIL_ADDRESS]" },
  { name: "DN Sir", email: "[EMAIL_ADDRESS]" },
  { name: "DP Sir", email: "[EMAIL_ADDRESS]" },
  { name: "JT Sir", email: "[EMAIL_ADDRESS]" },
  { name: "MJ Sir", email: "[EMAIL_ADDRESS]" },
  { name: "MKG Sir", email: "[EMAIL_ADDRESS]" },
  { name: "PMP Sir", email: "[EMAIL_ADDRESS]" },
  { name: "RKJ Sir", email: "[EMAIL_ADDRESS]" },
  { name: "VJ Sir", email: "[EMAIL_ADDRESS]" },
  { name: "EX. CW Student", email: "[EMAIL_ADDRESS]" },
  { name: "Defense Discount", email: "[EMAIL_ADDRESS]" },
  { name: "Police Discount", email: "[EMAIL_ADDRESS]" },
  { name: "RE-NEET SCORE BASE", email: "[EMAIL_ADDRESS]" },
  { name: "Dinesh Yadav Sir", email: "[EMAIL_ADDRESS]" },
  { name: "Priyank Vijay Sir", email: "[EMAIL_ADDRESS]" },
  { name: "Sanjeev Kumar Sir", email: "[EMAIL_ADDRESS]" },
  { name: "Shubham Bansal Sir", email: "[EMAIL_ADDRESS]" },
];

interface UpdateDiscountModalProps {
  isOpen: boolean;
  onClose: (open: boolean) => void;
  request: IAdmissionRequests | null;
  loggedInEmail: string;
  selectedRequestForDiscountUpdate: IAdmissionRequests | null;
  setSelectedRequestForDiscountUpdate: React.Dispatch<
    React.SetStateAction<IAdmissionRequests | null>
  >;
  onSuccess: () => void;
}

const UpdateDiscountModal: React.FC<UpdateDiscountModalProps> = ({
  isOpen,
  onClose,
  request,
  loggedInEmail,
  selectedRequestForDiscountUpdate,
  setSelectedRequestForDiscountUpdate,
  onSuccess,
}) => {
  const [amount, setAmount] = useState("");
  const [remark, setRemark] = useState("");
  const [selectedApprover, setSelectedApprover] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [CWSAT_DISCOUNT, setCWSATDiscount] = useState<CWSAT_DISCOUNT | null>(
    null,
  );
  const [gettingCWSATDetails, setGettingCWSATDetails] =
    useState<boolean>(false);
  const [OTP_DISC, setOTPDiscount] = useState<OTP_DISCOUNT | null>(null);
  const [EXTRA_DISCOUNT, setEXTRADiscount] = useState<ExtraDiscount | null>(
    null,
  );

  const handleClose = (open: boolean) => {
    if (!open) {
      setAmount("");
      setRemark("");
      setSelectedApprover("");
    }
    onClose(open);
    setCWSATDiscount(null);
    setEXTRADiscount(null);
    setOTPDiscount(null);
    // console.log("Closing");
  };

  const BASE_DISCOUNTS = useAppSelector(
    (state) => state.enrollment.baseDiscounts,
  );
  const SESSION_DATABASE_MANAGER = useAppSelector(
    (state) => state.sessionDatabaseManager,
  );

  // const getSelectedEmail = (): string => {
  //   const approver = DISCOUNT_APPROVERS.find(
  //     (a) => a.name === selectedApprover,
  //   );
  //   return approver?.email || loggedInEmail;
  // };

  const getCWSATDiscountDetails = async () => {
    try {
      if (!selectedRequestForDiscountUpdate?.CWSAT?.formNumber) {
        toast.error("Invalid CWSAT Form Number");
        return;
      }
      setGettingCWSATDetails(true);
      const response: any = await getCWSATDiscount(
        selectedRequestForDiscountUpdate?.CWSAT?.formNumber,
      );
      // console.log(response);

      if (!response.success) {
        toast.error("No Details Found");
        setSelectedRequestForDiscountUpdate((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            CWSAT: {
              percentage: 0,
              formNumber: 0,
              scholarship: 0,
              isGiven: false,
            },
          };
        });
      }

      setSelectedRequestForDiscountUpdate((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          CWSAT: {
            ...prev.CWSAT,
            percentage: response?.data?.RESULT?.percentile,
            scholarship: response?.data?.DISCOUNT,
            isGiven: true,
          },
        };
      });

      setCWSATDiscount({
        amount: response?.data?.DISCOUNT,
        formNumber: selectedRequestForDiscountUpdate?.CWSAT?.formNumber,
        isGiven: true,
        marks: response?.data?.RESULT?.percentile,
      });
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Error Getting Result");
      setSelectedRequestForDiscountUpdate((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          CWSAT: {
            percentage: 0,
            formNumber: 0,
            scholarship: 0,
            isGiven: false,
          },
        };
      });
    } finally {
      setGettingCWSATDetails(false);
    }
  };

  useEffect(() => {
    // check is cwsat already availed or not ?
    const IS_CWSAT_GIVEN =
      selectedRequestForDiscountUpdate?.CWSAT?.isGiven ?? false;
    const SCHOLARSHIP_ALREADY_AVAILED =
      selectedRequestForDiscountUpdate?.CWSAT?.scholarship ?? null;
    if (
      IS_CWSAT_GIVEN &&
      SCHOLARSHIP_ALREADY_AVAILED &&
      SCHOLARSHIP_ALREADY_AVAILED > 1
    ) {
      setCWSATDiscount({
        amount: SCHOLARSHIP_ALREADY_AVAILED,
        formNumber: selectedRequestForDiscountUpdate?.CWSAT?.formNumber ?? 0,
        isGiven: true,
        marks: selectedRequestForDiscountUpdate?.CWSAT?.percentage ?? 0,
      });
    }

    // check one time payment already availed or not
    const OT_PAY =
      selectedRequestForDiscountUpdate?.one_time_pay_discount?.amount ?? 0;
    const OT_APPROVER =
      selectedRequestForDiscountUpdate?.one_time_pay_discount?.approver?.toUpperCase() ??
      "";

    if (OT_PAY && OT_PAY > 0) {
      setOTPDiscount({
        amount: OT_PAY,
        approver: OT_APPROVER,
      });
    }

    // check extra discount
    const isExtraDiscounted =
      selectedRequestForDiscountUpdate?.discount?.isAlreadyDiscounted ?? false;
    const EXTRA_DISC_AMOUNT =
      selectedRequestForDiscountUpdate?.discount?.amount ?? 0;

    if (EXTRA_DISC_AMOUNT && EXTRA_DISC_AMOUNT > 0) {
      setEXTRADiscount({
        isAlreadyDiscounted: true,
        amount: EXTRA_DISC_AMOUNT,
        approvedby:
          selectedRequestForDiscountUpdate?.discount?.approvedby ?? "",
        references:
          selectedRequestForDiscountUpdate?.discount?.references ?? "",
        remarks: selectedRequestForDiscountUpdate?.discount?.remarks ?? "",
      });
    }

    return () => {
      setCWSATDiscount(null);
      setEXTRADiscount(null);
      setOTPDiscount(null);
    };
  }, []);

  // const updateOneTimePaymentDiscount = async () => {
  //   try {
  //   } catch (error: any) {
  //     toast.error(
  //       error?.response?.data?.message ||
  //         "Error Updating One Time Payment Discount",
  //     );
  //   }
  // };
  // const updateExtraDiscount = async () => {
  //   try {
  //   } catch (error: any) {
  //     toast.error(
  //       error?.response?.data?.message || "Error Updating Extra Discount",
  //     );
  //   }
  // };

  const handleSubmit = async () => {
    console.log(selectedRequestForDiscountUpdate);

    // return;
    // if (!selectedRequestForDiscountUpdate) return;

    if (!selectedRequestForDiscountUpdate) {
      toast.error("Please select an approver");
      return;
    }

    // // const approverEmail = getSelectedEmail();

    try {
      setSubmitting(true);
      const response = await updateDiscountOnForm({
        form: selectedRequestForDiscountUpdate,
      });
      console.log(response);

      onClose(false);
      onSuccess();
      setCWSATDiscount(null);
      setEXTRADiscount(null);
      setOTPDiscount(null);
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message || "Failed to update discount",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-md bg-white">
        <DialogHeader className="border-b border-gray-200 pb-4">
          <DialogTitle className="flex items-center gap-3 text-xl font-bold">
            <Tag className="h-5 w-5 text-orange-500" />
            Update Discount
          </DialogTitle>
          <DialogDescription className="text-gray-500 text-sm">
            Apply a discount for{" "}
            <span className="font-semibold text-gray-700">
              {request?.name || "this student"}
            </span>{" "}
            — Form No.{" "}
            <span className="font-semibold text-gray-700">
              {request?.formNumber}
            </span>
          </DialogDescription>
          <div>
            <div className="flex flex-row gap-4">
              <span className=" px-2 py-2 rounded-lg border-2 border-red-500  text-black">
                <b>Total Fees:</b>
                <span className="line-through">
                  {"  ₹"}
                  {request?.course === "cw-nts"
                    ? (SESSION_DATABASE_MANAGER?.CURRENT_SESSION
                        ?.receiptCounters?.nts?.counter ?? 10000)
                    : "120000"}
                </span>
              </span>
              <span className=" px-2 py-2 rounded-lg border-2 border-yellow-500 text-black">
                <b>
                  Base Discount: <br />
                </b>{" "}
                ₹
                <span className="">
                  {" "}
                  {request?.course === "cw-nts"
                    ? BASE_DISCOUNTS.find(
                        (d: BaseDiscount) => d.key === "BD_NTS",
                      )?.seq || 0
                    : BASE_DISCOUNTS.find(
                        (d: BaseDiscount) => d.key === "BD_REGULAR",
                      )?.seq || 0}
                </span>
              </span>
              <span className=" px-2 py-2 rounded-lg border-2 border-green-500 text-black">
                <b>Final Fees:</b> ₹
                {request?.course === "cw-nts"
                  ? (SESSION_DATABASE_MANAGER?.CURRENT_SESSION?.receiptCounters
                      ?.nts?.counter ?? 10000) -
                      BASE_DISCOUNTS.find(
                        (d: BaseDiscount) => d.key === "BD_NTS",
                      )?.seq || 0
                  : 120000 -
                      BASE_DISCOUNTS.find(
                        (d: BaseDiscount) => d.key === "BD_REGULAR",
                      )?.seq || 0}
              </span>
            </div>
          </div>
        </DialogHeader>
        <div className="max-h-96 overflow-auto">
          {/* cwsat */}
          <div>
            <div>
              <h1 className="text-lg font-bold">CWSAT Scholarship</h1>
            </div>
            <div className="flex flex-col gap-2 my-2">
              <div className="flex flex-row items-center justify-between gap-4 text-sm">
                <div className="flex flex-col gap-2">
                  Test Attended:{" "}
                  <input
                    type="checkbox"
                    disabled={
                      CWSAT_DISCOUNT != null ||
                      (selectedRequestForDiscountUpdate?.CWSAT?.scholarship &&
                        selectedRequestForDiscountUpdate?.CWSAT?.scholarship >
                          0)
                        ? true
                        : false
                    }
                    className="outline-2   w-full h-4
                rounded-lg border border-gray-300 bg-white
                px-3 text-sm text-gray-800
                shadow-sm
                focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200
                hover:border-gray-400
                disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400"
                    checked={selectedRequestForDiscountUpdate?.CWSAT?.isGiven}
                    onChange={(e) => {
                      setSelectedRequestForDiscountUpdate((prev) => {
                        if (!prev) return prev;
                        return {
                          ...prev,
                          CWSAT: {
                            ...prev.CWSAT,
                            percentage: 0,
                            formNumber: 0,
                            scholarship: 0,
                            isGiven: e.target.checked,
                          },
                        };
                      });
                    }}
                  />
                </div>
                <div className="flex flex-col gap-2 w-fit">
                  Form Number{" "}
                  <input
                    type="number"
                    disabled={
                      gettingCWSATDetails ||
                      CWSAT_DISCOUNT != null ||
                      (selectedRequestForDiscountUpdate?.CWSAT?.scholarship &&
                        selectedRequestForDiscountUpdate?.CWSAT?.scholarship >
                          0)
                        ? true
                        : false
                    }
                    className="w-fit outline-2  h-10
                rounded-lg border border-gray-300 bg-white
                px-3 text-sm text-gray-800
                shadow-sm
                focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200
                hover:border-gray-400
                disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400"
                    value={selectedRequestForDiscountUpdate?.CWSAT?.formNumber}
                    onChange={(e) => {
                      setSelectedRequestForDiscountUpdate((prev) => {
                        if (!prev) return prev;
                        return {
                          ...prev,
                          CWSAT: {
                            ...prev.CWSAT,
                            percentage: 0,
                            formNumber: e.target.valueAsNumber,
                            scholarship: 0,
                            isGiven: prev.CWSAT?.isGiven ?? false,
                          },
                        };
                      });
                    }}
                  />
                </div>
              </div>
              <div className="flex flex-row items-center justify-between gap-2 text-sm">
                <div className="flex flex-col gap-2">
                  Percentile:{" "}
                  <p
                    className="outline-2 flex items-center justify-center  w-full h-10
                rounded-lg border border-gray-300 bg-white
                px-3 text-sm text-gray-800
                shadow-sm
                focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200
                hover:border-gray-400
                disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400"
                  >
                    {selectedRequestForDiscountUpdate?.CWSAT?.percentage?.toFixed(
                      2,
                    )}
                    %
                  </p>{" "}
                </div>
                <div className="flex flex-col gap-2">
                  Scholarship:{" "}
                  <input
                    value={selectedRequestForDiscountUpdate?.CWSAT?.scholarship}
                    disabled
                    type="number"
                    className=" outline-2   w-full h-10
                rounded-lg border border-gray-300 bg-white
                px-3 text-sm text-gray-800
                shadow-sm
                focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200
                hover:border-gray-400
                disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400"
                  />
                </div>
              </div>
              <div className="flex flex-row justify-between">
                <button
                  disabled={gettingCWSATDetails || CWSAT_DISCOUNT != null}
                  onClick={getCWSATDiscountDetails}
                  className="p-2 bg-orange-600 text-white rounded-xl"
                >
                  {gettingCWSATDetails
                    ? "Getting Discount..."
                    : "Get CWSAT Discount"}
                </button>
                {/* <button className="p-2 bg-green-600 text-white rounded-xl">
                  Save CWSAT Discount
                </button> */}
              </div>
            </div>
          </div>
          <hr />
          {/* otp */}
          <div>
            <div>
              <h1 className="text-lg font-bold">One Time Payment</h1>
            </div>
            <div className="flex flex-col gap-2 my-2">
              <div className="flex flex-row items-start justify-start gap-4 text-sm">
                <div className="flex flex-col gap-2">
                  Approver:{" "}
                  <div>
                    <select
                      id="approverSelect"
                      value={
                        selectedRequestForDiscountUpdate?.one_time_pay_discount
                          ?.approver
                      }
                      onChange={(e) => {
                        setSelectedRequestForDiscountUpdate((prev) => {
                          if (!prev) return prev;
                          return {
                            ...prev,
                            one_time_pay_discount: {
                              ...prev.one_time_pay_discount,
                              approver: e.target.value,
                            },
                          };
                        });
                      }}
                      disabled={
                        submitting || (OTP_DISC && OTP_DISC?.amount > 0)
                          ? true
                          : false
                      }
                      className="
                w-full h-10
                rounded-lg border border-gray-300 bg-white
                px-3 text-sm text-gray-800
                shadow-sm
                focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200
                hover:border-gray-400
                disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400
              "
                    >
                      <option value="">— Select Approver —</option>
                      <option key={"One Time Payment"} value={"ONE_TIME_PAY"}>
                        {"One Time Payment"?.toUpperCase()}
                      </option>
                      {DISCOUNT_APPROVERS.map((approver) => (
                        <option key={approver.name} value={approver.name}>
                          {approver.name?.toUpperCase()}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  Amount:{" "}
                  <input
                    type="number"
                    disabled={
                      submitting || (OTP_DISC && OTP_DISC?.amount > 0)
                        ? true
                        : false
                    }
                    className=" w-full h-10
                rounded-lg border border-gray-300 bg-white
                px-3 text-sm text-gray-800
                shadow-sm
                focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200
                hover:border-gray-400
                disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400"
                    value={
                      selectedRequestForDiscountUpdate?.one_time_pay_discount
                        ?.amount
                    }
                    onChange={(e) => {
                      setSelectedRequestForDiscountUpdate((prev) => {
                        if (!prev) return prev;
                        return {
                          ...prev,
                          one_time_pay_discount: {
                            ...prev.one_time_pay_discount,
                            amount: e.target.valueAsNumber,
                          },
                        };
                      });
                    }}
                  />
                </div>
              </div>
              <div className="flex flex-row items-center justify-between gap-2 text-sm">
                {/* <button className="p-2 bg-green-600 text-white rounded-xl">
                  Save OTP Discount
                </button> */}
              </div>
            </div>
          </div>
          <hr />
          {/* Extra Discount */}
          <div>
            <div>
              <h1 className="text-lg font-bold">Extra Discount</h1>
            </div>
            <div className="flex flex-col gap-2 my-2">
              <div className="flex flex-row items-center justify-between gap-4 text-sm">
                <div className="flex flex-col gap-2">
                  Approver:{" "}
                  <select
                    id="approverSelect"
                    value={
                      selectedRequestForDiscountUpdate?.discount?.approvedby ??
                      ""
                    }
                    onChange={(e) => {
                      setSelectedRequestForDiscountUpdate((prev) => {
                        if (!prev) return prev;
                        return {
                          ...prev,
                          discount: {
                            ...prev.discount,
                            amount: prev?.discount?.amount ?? 0,
                            isAlreadyDiscounted:
                              prev?.discount?.isAlreadyDiscounted ?? false,
                            approvedby: e.target.value ?? "",
                            remarks: prev?.discount?.remarks ?? "",
                          },
                        };
                      });
                    }}
                    disabled={
                      submitting ||
                      (EXTRA_DISCOUNT?.amount && EXTRA_DISCOUNT?.amount > 0)
                        ? true
                        : false
                    }
                    className="
                w-full h-10
                rounded-lg border border-gray-300 bg-white
                px-3 text-sm text-gray-800
                shadow-sm
                focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200
                hover:border-gray-400
                disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400
              "
                  >
                    <option value="">— Select Approver —</option>
                    <option key={"One Time Payment"} value={"ONE_TIME_PAY"}>
                      {"One Time Payment"?.toUpperCase()}
                    </option>
                    {DISCOUNT_APPROVERS.map((approver) => (
                      <option key={approver.name} value={approver.name}>
                        {approver.name?.toUpperCase()}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-2">
                  Amount:{" "}
                  <input
                    type="number"
                    disabled={
                      submitting ||
                      (EXTRA_DISCOUNT?.amount && EXTRA_DISCOUNT?.amount > 0)
                        ? true
                        : false
                    }
                    className=" w-full h-10
                rounded-lg border border-gray-300 bg-white
                px-3 text-sm text-gray-800
                shadow-sm
                focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200
                hover:border-gray-400
                disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400"
                    value={
                      selectedRequestForDiscountUpdate?.discount?.amount ?? ""
                    }
                    onChange={(e) => {
                      setSelectedRequestForDiscountUpdate((prev) => {
                        if (!prev) return prev;
                        return {
                          ...prev,
                          discount: {
                            ...prev.discount,
                            amount: e.target.valueAsNumber ?? 0,
                            isAlreadyDiscounted:
                              prev?.discount?.isAlreadyDiscounted ?? false,
                            approvedby: prev?.discount?.approvedby ?? "",
                            remarks: prev?.discount?.remarks ?? "",
                          },
                        };
                      });
                    }}
                  />
                </div>
              </div>
              <div className="">
                <div className="flex flex-col text-sm">
                  <label htmlFor="remarks">Remarks</label>
                  <textarea
                    cols={2}
                    disabled={
                      submitting ||
                      (EXTRA_DISCOUNT?.amount && EXTRA_DISCOUNT?.amount > 0)
                        ? true
                        : false
                    }
                    className="outline-2   w-full h-10
                rounded-lg border border-gray-300 bg-white
                px-3 text-sm text-gray-800
                shadow-sm
                focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200
                hover:border-gray-400
                disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400"
                    value={
                      selectedRequestForDiscountUpdate?.discount?.remarks ?? ""
                    }
                    onChange={(e) => {
                      setSelectedRequestForDiscountUpdate((prev) => {
                        if (!prev) return prev;
                        return {
                          ...prev,
                          discount: {
                            ...prev.discount,
                            amount: prev.discount?.amount ?? 0,
                            isAlreadyDiscounted:
                              prev?.discount?.isAlreadyDiscounted ?? false,
                            approvedby: prev?.discount?.approvedby ?? "",
                            remarks: e.target.value ?? "",
                          },
                        };
                      });
                    }}
                  />
                </div>
                <div className="flex flex-col text-sm">
                  <label htmlFor="references">References</label>
                  <textarea
                    cols={2}
                    disabled={
                      submitting ||
                      (EXTRA_DISCOUNT?.amount && EXTRA_DISCOUNT?.amount > 0)
                        ? true
                        : false
                    }
                    value={
                      selectedRequestForDiscountUpdate?.discount?.references ??
                      ""
                    }
                    onChange={(e) => {
                      setSelectedRequestForDiscountUpdate((prev) => {
                        if (!prev) return prev;
                        return {
                          ...prev,
                          discount: {
                            ...prev.discount,
                            amount: prev?.discount?.amount ?? 0,
                            isAlreadyDiscounted:
                              prev?.discount?.isAlreadyDiscounted ?? false,
                            approvedby: prev?.discount?.approvedby ?? "",
                            references: e.target.value ?? "",
                            remarks: prev?.discount?.remarks ?? "",
                          },
                        };
                      });
                    }}
                    className="outline-2  w-full h-10
                rounded-lg border border-gray-300 bg-white
                px-3 text-sm text-gray-800
                shadow-sm
                focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200
                hover:border-gray-400
                disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400"
                  />
                </div>
              </div>
              <div className="flex flex-row items-center justify-between gap-2 text-sm">
                <Button
                  className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold"
                  onClick={handleSubmit}
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    "Apply Discount"
                  )}
                </Button>
              </div>
            </div>
          </div>
          <hr />
        </div>

        {/* <div className="py-4 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="discountAmount">
              Discount Amount (₹) <span className="text-red-500">*</span>
            </Label>
            <Input
              id="discountAmount"
              type="number"
              min={1}
              placeholder="Enter discount amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              disabled={submitting}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="discountRemark">
              Remark <span className="text-red-500">*</span>
            </Label>
            <Input
              id="discountRemark"
              type="text"
              placeholder="Enter reason / remark for discount"
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              disabled={submitting}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="approverSelect">
              Approved By <span className="text-red-500">*</span>
            </Label>
            <select
              id="approverSelect"
              value={selectedApprover}
              onChange={(e) => setSelectedApprover(e.target.value)}
              disabled={submitting}
              className="
                w-full h-10
                rounded-lg border border-gray-300 bg-white
                px-3 text-sm text-gray-800
                shadow-sm
                focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200
                hover:border-gray-400
                disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400
              "
            >
              <option value="">— Select Approver —</option>
              {DISCOUNT_APPROVERS.map((approver) => (
                <option key={approver.name} value={approver.name}>
                  {approver.name?.toUpperCase()}
                </option>
              ))}
            </select>
          </div>

          {selectedApprover && (
            <div className="bg-blue-50 px-4 py-3 rounded-lg text-sm text-gray-600">
              <span className="font-medium">Approved By:</span>{" "}
              <span className="text-gray-800">{selectedApprover}</span>
            </div>
          )}

          <Button
            className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold"
            onClick={handleSubmit}
            disabled={submitting}
          >
            {submitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Updating...
              </>
            ) : (
              "Apply Discount"
            )}
          </Button>
        </div> */}
      </DialogContent>
    </Dialog>
  );
};

export default UpdateDiscountModal;
