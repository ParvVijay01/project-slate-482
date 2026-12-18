import React, { useState, useEffect } from "react";
// import { FeesDetails } from "@/types/Fees";
import {
  DollarSign,
  User,
  Calendar,
  Plus,
  Trash2,
  Bookmark,
} from "lucide-react";
import { FeesDetails, Invoice } from "@/types/payment";
import { Batch, ConfirmAdmission, Phase } from "@/types/ConfirmAdmission";
import {
  AdmissionConfirmation,
  defaultFeesDetails,
  dummyAdmission,
} from "./dummy";
import toast from "react-hot-toast";
import {
  confirmAdmissionOffline,
  getAdmissionPhasesOffline,
} from "@/server/confirmadmission";
import InvoiceModal from "@/components/invoices/InvoiceModal";
import { useAppSelector } from "@/components/redux/hooks";
import { BaseDiscount } from "@/types/Admission";
import { FaRupeeSign } from "react-icons/fa";
import { DISCOUNT_APPROVERS } from "@/components/registrationforms/UpdateDiscountModal";
import RollNumberDiscountChecker from "./RollNumberDiscountChecker";
import ChangeBatch from "./ChangeBatch";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { getCWSATDiscount } from "@/server/server";

interface Props {
  data: ConfirmAdmission;
  setFormDetails: React.Dispatch<React.SetStateAction<ConfirmAdmission>>;
  setFound: React.Dispatch<React.SetStateAction<boolean>>;
}

const theme = "#139bab";

const FeesForm: React.FC<Props> = ({ setFormDetails, setFound, data }) => {
  const [form, setForm] = useState<AdmissionConfirmation>(defaultFeesDetails);
  const [isConfirmed, setIsConfirmed] = useState<boolean>(false);
  const [onlyFees, setOnlyFees] = useState<boolean>(true);
  const [batchTiming, setBatchTiming] = useState<"MORNING" | "EVENING">();
  const [paymentType, setPaymentType] = useState<
    "full" | "more_than_50" | "less_than_50"
  >("more_than_50");
  const [showSaveConfirm, setShowSaveConfirm] = useState<boolean>(false);
  const [responseData, setResponseData] = useState<any>(null);
  const MAIL = useAppSelector((state) => state.auth.email);
  const [selectedBatchValue, setSelectedBatchValue] = useState("");
  const [loadingFormConfigs, setLoadingFormConfigs] = useState<boolean>(false);
  const [invoiceDetails, setInvoiceDetails] = useState<Invoice>({
    address: "",
    amount: "",
    date: "",
    invoiceNo: "",
    mode: "",
    name: "",
    rollNumber: "",
    batch: "",
    paymentID: "",
    GST: {
      CGST: 0,
      SGST: 0,
      IGST: 0,
      TAXABLE_VALUE: 0,
      TOTAL_AMT_BF_TAX: 0,
    },
  });
  const [selectedBatch, setSelectedBatch] = useState<Batch>();

  // const [gettingCWSATDetails, setGettingCWSATDetails] =
  //   useState<boolean>(false);
  const [availablePhases, setAvailablePhases] = useState<Phase[]>([]);

  const SESSION_DATABASE_MANAGER = useAppSelector(
    (state) => state.sessionDatabaseManager,
  );

  // console.log(SESSION_DATABASE_MANAGER);

  const ROUTER = useRouter();
  const PATH_NAME = usePathname();
  const SEARCH_PARAMS = useSearchParams();

  const BASE_DISCOUNTS = useAppSelector(
    (state) => state.enrollment.baseDiscounts,
  );

  const [BD, setBD] = useState<number>(0);
  const isAchieverMale = data?.gender === "MALE";
  // console.log("BASE DSC: ", BD);

  // ── Auto-set fees based on course ──────────────────────────────────────
  useEffect(() => {
    const course = data?.course?.trim().toLowerCase();
    // console.log(data?.discount?.remarks);

    // console.log("DATAAAAAAAAAA.....................\n", data);

    if (!course) {
      toast.error("Course not available for this student.");
      return;
    }

    let totalFees: number;
    let BD: number = 0;
    if (course === "cw-nts") {
      totalFees =
        SESSION_DATABASE_MANAGER?.CURRENT_SESSION?.receiptCounters?.nts
          ?.counter ?? 10000;
      BD =
        BASE_DISCOUNTS.find((d: BaseDiscount) => d.key === "BD_NTS")?.seq || 0;

      // BD = SESSION_DATABASE_MANAGER?.ba;
      setBD(BD);
    } else {
      totalFees =
        SESSION_DATABASE_MANAGER?.CURRENT_SESSION?.totalFees?.[data?.course] ||
        120000;
      const COURSE_WISE_BD =
        SESSION_DATABASE_MANAGER?.CURRENT_SESSION?.baseDiscounts;
      // const
      const COURSE_BD = COURSE_WISE_BD[data?.course];

      BD = COURSE_BD || 20000;
      setBD(BD);
    }

    let TOTAL_DISCOUNT = BD || 0;
    if (data?.CWSAT?.scholarship && data?.CWSAT?.scholarship > 0) {
      TOTAL_DISCOUNT += data?.CWSAT?.scholarship;
    }

    if (
      data?.one_time_pay_discount?.amount &&
      data?.one_time_pay_discount?.amount > 0
    ) {
      TOTAL_DISCOUNT += data?.one_time_pay_discount?.amount;
    }

    if (data?.discount?.amount && data?.discount?.amount > 0) {
      TOTAL_DISCOUNT += data?.discount?.amount;
    }

    setForm((prev) => ({
      ...prev,
      totalFees,
      finalFees: totalFees - TOTAL_DISCOUNT, // discount is 0 on init
      discount: TOTAL_DISCOUNT,
      baseDiscount: BD,
      cwsat: {
        amount: data?.CWSAT?.scholarship ?? 0,
        marks: data?.CWSAT?.percentage ?? 0,
        rollNumber: data?.CWSAT?.formNumber ?? "",
      },
      one_time_pay_discount: {
        amount: data?.one_time_pay_discount?.amount ?? 0,
        approver: data?.one_time_pay_discount?.approver ?? "",
      },
      other_discount: {
        amount: data?.discount?.amount ?? 0,
        approver: data?.discount?.approvedby ?? "-",
        reason: data?.discount?.remarks ?? "-",
        references: data?.discount?.references ?? "-",
      },
      approvedBy: data?.discount?.approvedby ?? "",
      pendingAmount: totalFees - TOTAL_DISCOUNT,
      remarks: data?.discount?.remarks || "",
    }));
  }, [data?.course, data?.formNumber]);

  // ──────────────────────────────────────────────────────── ──────────────

  // Fetch Phases
  useEffect(() => {
    // fetcg admission configuration details

    const fetchAdmissionConfigs = async () => {
      try {
        setLoadingFormConfigs(true);
        // const response = await fetchSessionAndSettingData();
        const [phases] = await Promise.allSettled([
          getAdmissionPhasesOffline(),
        ]);

        if (phases.status === "rejected") {
          toast.error("Error While Fetching Session Details");
        }

        const PHASES = phases.status === "fulfilled" ? phases.value : [];

        if (data?.course && Array.isArray(PHASES?.data)) {
          const PHASES_AVAIALBLE: Phase[] = PHASES?.data;
          const possible_phases = PHASES_AVAIALBLE.filter(
            (p) => p.course.name?.toLowerCase() === data?.course?.toLowerCase(),
          );
          setAvailablePhases(possible_phases);
          // console.log(possible_phases);
        } else {
          setAvailablePhases([]);
        }

        // setAvailablePhases(PHASES?.data);
      } catch (error: any) {
        toast.error(
          error?.response?.data?.message ??
            "Error While Fetching Session Details",
        );
      } finally {
        setLoadingFormConfigs(false);
      }
    };
    fetchAdmissionConfigs();

    return () => {
      setSelectedBatch(undefined);
      setSelectedBatchValue("");
    };
  }, []);

  // console.log(form);

  const update = (key: keyof FeesDetails, value: any) => {
    setForm((prev) => {
      const updated = { ...prev, [key]: value };

      // If totalFees changed and discount is 0, auto-set finalFees
      if (key === "totalFees") {
        const newTotal = Number(value);
        if (Number(prev.discount) === 0) {
          const pendingAmount = newTotal - prev.paidAmount;
          const status =
            prev.paidAmount === 0
              ? "UNPAID"
              : prev.paidAmount >= newTotal
                ? "PAID"
                : "PARTIAL";
          return {
            ...updated,
            finalFees: newTotal,
            pendingAmount,
            status,
          };
        }
        // If discount exists, recalculate
        const finalFeesAmount = newTotal - Number(prev.discount);
        const pendingAmount = finalFeesAmount - prev.paidAmount;
        const status =
          prev.paidAmount === 0
            ? "UNPAID"
            : prev.paidAmount >= finalFeesAmount
              ? "PAID"
              : "PARTIAL";
        return {
          ...updated,
          finalFees: finalFeesAmount,
          pendingAmount,
          status,
        };
      }

      // If finalFees changed, recalculate
      if (key === "finalFees") {
        const totalPaidAmount = prev.submissions.reduce((sum, submission) => {
          return sum + Number(submission.amount || 0);
        }, 0);
        const finalFeesAmount = Number(value);
        const pendingAmount = finalFeesAmount - totalPaidAmount;
        const status =
          totalPaidAmount === 0
            ? "UNPAID"
            : totalPaidAmount >= finalFeesAmount
              ? "PAID"
              : "PARTIAL";
        return {
          ...updated,
          paidAmount: totalPaidAmount,
          pendingAmount,
          status,
        };
      }

      return updated;
    });
  };

  const updateSubmission = (
    index: number,
    key: keyof FeesDetails["submissions"][0],
    value: any,
  ) => {
    setForm((prev) => {
      const updatedSubmissions = [...prev.submissions];
      updatedSubmissions[index] = {
        ...updatedSubmissions[index],
        [key]: value,
      };

      // Recalculate totals to ensure consistency
      const totalPaidAmount = updatedSubmissions.reduce((sum, submission) => {
        return sum + Number(submission.amount || 0);
      }, 0);

      const final = Number(prev.finalFees);
      const pendingAmount = final - totalPaidAmount;
      const status =
        totalPaidAmount === 0
          ? "UNPAID"
          : totalPaidAmount >= final
            ? "PAID"
            : "PARTIAL";

      return {
        ...prev,
        submissions: updatedSubmissions,
        paidAmount: totalPaidAmount,
        pendingAmount: pendingAmount,
        status: status,
      };
    });
  };
  // Helper: compute installments based on paid amount vs final fees
  // const computeInstallments = (
  //   totalPaidAmount: number,
  //   final: number,
  //   submissionDate?: Date,
  //   pType?: "full" | "more_than_50" | "less_than_50",
  //   prevRegAmount?: { amount: number; dueDate: Date | undefined },
  // ) => {
  //   const today = new Date();
  //   today.setHours(0, 0, 0, 0);
  //   const regAmount = prevRegAmount ?? {
  //     amount: 0,
  //     dueDate: undefined as Date | undefined,
  //   };

  //   // Full payment — no installments needed
  //   if (pType === "full" || final <= 0 || totalPaidAmount >= final) {
  //     return {
  //       regAmount,
  //       first: { amount: 0, dueDate: today as Date | undefined },
  //       second: { amount: 0, dueDate: new Date()?.toLocaleDateString() },
  //     };
  //   }

  //   const halfFees = final / 2;
  //   const baseDate = submissionDate ?? new Date();
  //   const pendingAmount = final - totalPaidAmount;

  //   if (pType === "more_than_50" || totalPaidAmount >= halfFees) {
  //     // Paid > 50%: single installment for remaining balance, due 45 days from submission
  //     const dueDate = new Date("2026-09-07");
  //     // dueDate.setDate(dueDate.getDate() + 45);
  //     return {
  //       regAmount,
  //       first: { amount: pendingAmount, dueDate },
  //       second: { amount: 0, dueDate: dueDate },
  //     };
  //   } else {
  //     // Paid < 50%: two installments
  //     const firstInstallmentAmount = Number(
  //       (halfFees - totalPaidAmount).toFixed(2),
  //     ); // amount to reach 50%
  //     const secondInstallmentAmount = Number((final - halfFees).toFixed(2)); // remaining after 50%

  //     const firstDueDate = new Date(baseDate);
  //     // firstDueDate.setDate(firstDueDate.getDate() + 30); // due in 30 days

  //     // 2nd installment is always 45 days after the 1st installment due date
  //     const secondDueDate = new Date("2026-09-07");
  //     // secondDueDate.setDate(secondDueDate.getDate() + 45);

  //     return {
  //       regAmount,
  //       first: { amount: firstInstallmentAmount, dueDate: firstDueDate },
  //       second: { amount: secondInstallmentAmount, dueDate: secondDueDate },
  //     };
  //   }
  // };

  // Update first installment manually (amount or dueDate)
  // Validation is deferred to validateForm() on Save — no toasts while typing.
  const updateFirstInstallment = (
    field: "amount" | "dueDate",
    value: string | number,
  ) => {
    if (field === "amount") {
      const amt = Number(value);
      const final = Number(form.finalFees);

      // Hard clamp: never allow more than total fees (silent, no toast)
      if (amt > final) return;

      // Auto-recalculate 2nd installment when 1st amount changes
      const paidAmount = form.paidAmount;
      const totalCovered = paidAmount + amt;
      const secondAmt = Math.max(0, Number((final - totalCovered).toFixed(2)));

      setForm((prev) => ({
        ...prev,
        installments: {
          ...prev.installments,
          first: {
            ...prev.installments.first,
            amount: amt,
          },
          second: {
            ...prev.installments.second,
            amount:
              form?.finalFees -
              ((form?.installments?.regAmount?.amount || 0) + (amt || 0)),
          },
        },
      }));
      return;
    }

    // For dueDate field — update 1st due date and auto-set 2nd = 1st + 45 days
    // const firstDueDate = value as Date;
    // const secondDueDate = new Date(firstDueDate);
    // secondDueDate.setDate(secondDueDate.getDate() + 45);

    setForm((prev) => ({
      ...prev,
      installments: {
        ...prev.installments,
        first: { ...prev.installments.first, dueDate: value as string },
      },
    }));
  };

  // Update second installment manually (amount or dueDate)
  // Validation is deferred to validateForm() on Save — no toasts while typing.
  const updateSecondInstallment = (
    field: "amount" | "dueDate",
    value: number | string,
  ) => {
    if (field === "amount") {
      const amt = Number(value);
      const final = Number(form.finalFees);

      // Hard clamp: cannot exceed final fees (silent)
      if (amt > final) return;

      setForm((prev) => ({
        ...prev,
        installments: {
          ...prev.installments,
          second: { ...prev.installments.second, amount: amt },
        },
      }));
      return;
    }

    // dueDate field
    setForm((prev) => ({
      ...prev,
      dueDate: value as string,
      installments: {
        ...prev.installments,
        second: {
          ...prev.installments.second,
          dueDate: value as string,
        },
      },
    }));
  };

  const updateRegAmountInstallment = (
    field: "amount" | "dueDate",
    value: number | string,
  ) => {
    if (field === "dueDate") {
      setForm((prev) => ({
        ...prev,
        installments: {
          ...prev.installments,
          regAmount: {
            ...prev.installments.regAmount,
            dueDate: value as string,
          },
        },
      }));
      return;
    }

    // field === "amount" — recalculate first & second after regAmount changes
    const regAmt = Number(value);
    // const today = new Date();
    // today.setHours(0, 0, 0, 0);

    // Set first installment due date based on course
    // const course = data?.course?.trim()?.toLowerCase();
    // let firstDueDate: Date;
    // if (course === "achiever") {
    //   // May 13 of current year
    //   firstDueDate = new Date("2026-08-16"); // Month is 0-indexed, so 4 = May
    //   firstDueDate.setHours(0, 0, 0, 0);
    // } else {
    //   // Default: 30 days from today
    //   firstDueDate = new Date(today);
    //   // firstDueDate.setDate(firstDueDate.getDate() + 30);
    // }

    // // Calculate second due date: 45 days after first
    // const secondDueDate = new Date(2026, 8, 7);
    // secondDueDate.setHours(0, 0, 0, 0);
    // secondDueDate.setDate(secondDueDate.getDate() + 45);

    setForm((prev) => {
      const final = Number(prev.finalFees);
      const half = final / 2;
      const remaining = Math.max(0, Number((final - regAmt).toFixed(2)));

      let firstAmt: number;
      let secondAmt: number;
      const firstDueDate = new Date(selectedBatch?.startDate ?? "")
        .toISOString()
        ?.split("T")[0];
      const secondDueDate = new Date(selectedBatch?.feeDueDateMaxLimit ?? "")
        .toISOString()
        ?.split("T")[0];
      const today = new Date()?.toISOString()?.split("T")[0];

      // if (paymentType === "full" || remaining <= 0) {
      //   firstAmt = 0;
      //   secondAmt = 0;
      // } else if (regAmt > half) {
      //   // If registration amount is more than 50%, keep only one remaining installment.
      //   firstAmt = remaining;
      //   secondAmt = 0;
      // } else {
      //   // Base rule: 1st = final/2 - reg, 2nd = final/2
      //   firstAmt = Math.max(0, Number((half - regAmt).toFixed(2)));
      //   secondAmt = Number(half.toFixed(2));
      // }
      // let isOTPBenifit = 0;
      // // const T_D = form?.cwsat?.amount ?? 0 + form.e
      // if (regAmt < form.finalFees && !form.isInstallmentExtraApplied) {
      //   // console.log("Hello");

      //   isOTPBenifit =
      //     SESSION_DATABASE_MANAGER.CURRENT_SESSION?.one_time_pay || 5000;
      return {
        ...prev,
        dueDate: secondDueDate || today,
        finalFees: prev.finalFees,
        discount: prev.discount,
        isInstallmentExtraApplied: true,
        installments: {
          ...prev.installments,
          regAmount: {
            ...prev.installments.regAmount,
            amount: regAmt,
            dueDate: today,
          },
          first: {
            ...prev.installments.first,
            amount:
              regAmt >= form.finalFees / 2 ? 0 : form.finalFees / 2 - regAmt,
            dueDate: firstDueDate || today,
          },
          second: {
            ...prev.installments.second,
            amount:
              regAmt >= form.finalFees / 2
                ? form.finalFees - regAmt
                : form.finalFees / 2,
            dueDate: secondDueDate || today,
          },
        },
      };
      // } else if (
      //   (SESSION_DATABASE_MANAGER?.CURRENT_SESSION?.totalFees?.[data?.course] ||
      //     120000) -
      //     (BD +
      //       (prev.cwsat?.amount ?? 0) +
      //       (prev.other_discount?.amount ?? 0)) ===
      //   regAmt
      // ) {
      //   const OTP_DISCOUNT = prev?.isInstallmentExtraApplied
      //     ? SESSION_DATABASE_MANAGER.CURRENT_SESSION?.one_time_pay || 5000
      //     : 0;
      //   return {
      //     ...prev,
      //     finalFees: prev.finalFees - OTP_DISCOUNT,
      //     discount: prev.discount + OTP_DISCOUNT,
      //     isInstallmentExtraApplied: false,
      //     dueDate: secondDueDate || today,
      //     installments: {
      //       ...prev.installments,
      //       regAmount: {
      //         ...prev.installments.regAmount,
      //         amount: regAmt,
      //         dueDate: today,
      //       },
      //       first: {
      //         ...prev.installments.first,
      //         amount:
      //           regAmt >= form.finalFees / 2 ? 0 : form.finalFees / 2 - regAmt,
      //         dueDate: firstDueDate || today,
      //       },
      //       second: {
      //         ...prev.installments.second,
      //         amount: prev.finalFees - regAmt - OTP_DISCOUNT,
      //         dueDate: secondDueDate || today,
      //       },
      //     },
      //   };
      // } else {
      //   return {
      //     ...prev,
      //     dueDate: secondDueDate || today,
      //     installments: {
      //       ...prev.installments,
      //       regAmount: {
      //         ...prev.installments.regAmount,
      //         amount: regAmt,
      //         dueDate: today,
      //       },
      //       first: {
      //         ...prev.installments.first,
      //         amount:
      //           (regAmt >= form.finalFees / 2
      //             ? 0
      //             : form.finalFees / 2 - regAmt) + isOTPBenifit,
      //         dueDate: firstDueDate || today,
      //       },
      //       second: {
      //         ...prev.installments.second,
      //         amount:
      //           regAmt >= form.finalFees / 2
      //             ? form.finalFees - regAmt
      //             : form.finalFees / 2,
      //         dueDate: secondDueDate || today,
      //       },
      //     },
      //   };
      // }
    });
  };

  // const getCWSATDiscountDetails = async () => {
  //   try {
  //     if (!form?.cwsat?.rollNumber) {
  //       toast.error("Invalid CWSAT Roll Number");
  //       return;
  //     }
  //     setGettingCWSATDetails(true);
  //     const response: any = await getCWSATDiscount(
  //       Number(form?.cwsat?.rollNumber),
  //     );
  //     // console.log(response);

  //     if (!response.success) {
  //       toast.error("No Details Found");
  //       setForm((prev) => {
  //         if (!prev) return prev;
  //         return {
  //           ...prev,
  //           cwsat: {
  //             ...prev.cwsat,
  //             marks: 0,
  //             rollNumber: "",
  //             amount: 0,
  //           },
  //         };
  //       });
  //     }

  //     setForm((prev) => {
  //       if (!prev) return prev;
  //       return {
  //         ...prev,
  //         finalFees: prev.finalFees - response?.data?.DISCOUNT,
  //         pendingAmount: prev.pendingAmount - response?.data?.DISCOUNT,
  //         discount: prev.discount + response?.data?.DISCOUNT,
  //         cwsat: {
  //           ...prev.cwsat,
  //           marks: response?.data?.RESULT?.percentile,
  //           amount: response?.data?.DISCOUNT,
  //         },
  //       };
  //     });

  //     setForm((prev) => {
  //       if (!prev) return prev;
  //       return {
  //         ...prev,
  //         cwsat: {
  //           ...prev.cwsat,
  //           amount: response?.data?.DISCOUNT,
  //           marks: response?.data?.RESULT?.percentile,
  //         },
  //       };
  //     });
  //   } catch (error: any) {
  //     toast.error(error?.response?.data?.message || "Error Getting Result");
  //     setForm((prev) => {
  //       if (!prev) return prev;
  //       return {
  //         ...prev,
  //         cwsat: {
  //           ...prev.cwsat,
  //           marks: 0,
  //           rollNumber: "",
  //           amount: 0,
  //         },
  //       };
  //     });
  //   } finally {
  //     setGettingCWSATDetails(false);
  //   }
  // };

  /**
   * Auto-fill the submission amount based on the selected payment type,
   * then recalculate GST, totals, and installments.
   *
   * less_than_50 → submission reset to 0; 1st installment pre-fills to halfFees (editable)
   * more_than_50 → submission set to ceil(half); 1st installment pre-fills to remaining (editable)
   * full        → submission set to finalFees; both installments zeroed
   */
  // const applyPaymentTypeToForm = (
  //   pType: "full" | "more_than_50" | "less_than_50",
  // ) => {
  //   const final = Number(form.finalFees);
  //   if (!final) return; // no fees set yet — nothing to auto-fill

  //   const half = final / 2;

  //   let autoAmount: number;
  //   if (pType === "full") {
  //     autoAmount = final; // 100%
  //   } else if (pType === "more_than_50") {
  //     // Start exactly at the 50% threshold — user can raise this amount
  //     autoAmount = Number(Math.ceil(half).toFixed(2));
  //   } else {
  //     // less_than_50: reset submission to 0
  //     // → 1st installment will be pre-filled to half (amount to reach 50%), editable
  //     autoAmount = 0;
  //   }

  //   const TAXABLE_VALUE = Number((autoAmount / 1.18).toFixed(2));
  //   const TOTAL_GST = Number((autoAmount - TAXABLE_VALUE).toFixed(2));
  //   const CGST = Number((TOTAL_GST / 2).toFixed(2));
  //   const SGST = Number((TOTAL_GST / 2).toFixed(2));
  //   const GST_OBJ = {
  //     CGST: autoAmount > 0 && data?.examCenter?.city === "patna" ? 0 : CGST,
  //     SGST: autoAmount > 0 && data?.examCenter?.city === "patna" ? 0 : SGST,
  //     IGST:
  //       autoAmount > 0 && data?.examCenter?.city === "patna" ? TOTAL_GST : 0,
  //     TAXABLE_VALUE: autoAmount > 0 ? TAXABLE_VALUE : 0,
  //     TOTAL_AMT_BF_TAX: autoAmount > 0 ? TAXABLE_VALUE : 0,
  //   };

  //   const today = new Date();

  //   setForm((prev) => {
  //     const updatedSubmissions = [...prev.submissions];
  //     updatedSubmissions[0] = {
  //       ...updatedSubmissions[0],
  //       amount: autoAmount,
  //       GST_INFO: GST_OBJ,
  //     };

  //     const pendingAmount = final - autoAmount;
  //     const status =
  //       autoAmount === 0 ? "UNPAID" : autoAmount >= final ? "PAID" : "PARTIAL";

  //     const submissionDate = updatedSubmissions[0]?.dateOfReceipt
  //       ? new Date(updatedSubmissions[0].dateOfReceipt)
  //       : today;

  //     // computeInstallments will auto-fill:
  //     //   less_than_50 → 1st = half (amount to reach 50%), 2nd = half
  //     //   more_than_50 → 1st = remaining balance, 2nd = 0
  //     //   full         → 1st = 0, 2nd = 0
  //     const installments = computeInstallments(
  //       autoAmount,
  //       final,
  //       submissionDate,
  //       pType,
  //       prev.installments.regAmount,
  //     );

  //     return {
  //       ...prev,
  //       paidAmount: autoAmount,
  //       pendingAmount,
  //       status,
  //       submissions: updatedSubmissions,
  //       installments,
  //     };
  //   });
  // };

  const updateAmount = (value: string, index: number) => {
    const amount = Number(value);

    if (!form.totalFees || !form.finalFees) {
      return; // silently skip — validated on Save
    }

    // GST calculations for this submission
    const AMOUNT = Number(amount);

    const TAXABLE_VALUE = Number((AMOUNT / 1.18).toFixed(2));
    const TOTAL_GST = Number((AMOUNT - TAXABLE_VALUE).toFixed(2));
    const CGST = Number((TOTAL_GST / 2).toFixed(2));
    const SGST = Number((TOTAL_GST / 2).toFixed(2));

    // console.log(data);
    let isIGSTreq = false;

    if (data?.examCenter?.city === "") {
      isIGSTreq = false;
    } else {
      if (data?.examCenter?.city === "kota") {
        isIGSTreq = false;
      } else {
        isIGSTreq = true;
      }
    }

    const GST_OBJ = {
      CGST: isIGSTreq ? 0 : CGST,
      SGST: isIGSTreq ? 0 : SGST,
      IGST: isIGSTreq ? TOTAL_GST : 0,
      TAXABLE_VALUE,
      TOTAL_AMT_BF_TAX: TAXABLE_VALUE,
    };

    console.log(GST_OBJ);

    setForm((prev) => {
      const updatedSubmissions = [...prev.submissions];
      updatedSubmissions[index] = {
        ...updatedSubmissions[index],
        amount: amount,
        GST_INFO: GST_OBJ,
      };

      // Calculate total paid amount from all submissions
      const totalPaidAmount = updatedSubmissions.reduce((sum, submission) => {
        return sum + Number(submission.amount || 0);
      }, 0);

      const final = Number(prev.finalFees);

      // Silently block if paid exceeds final fees — error shown on Save
      if (totalPaidAmount > final) {
        return prev;
      }

      // Payment-type mismatch: silently allow — validated on Save

      const pendingAmount = final - totalPaidAmount;
      const status =
        totalPaidAmount === 0
          ? "UNPAID"
          : totalPaidAmount >= final
            ? "PAID"
            : "PARTIAL";

      return {
        ...prev,
        paidAmount: totalPaidAmount,
        pendingAmount: pendingAmount,
        status: status,
        submissions: updatedSubmissions,
      };
    });
  };

  const updateDiscount = (value: string) => {
    const total = Number(form.totalFees);
    const discount = Number(value);

    if (total < 1) {
      return; // silently skip — validated on Save
    }

    if (discount > total) {
      return; // silently skip — validated on Save
    }

    setForm((prev) => {
      const newFinalFees = total - discount;

      // Recalculate totals based on existing submissions
      const totalPaidAmount = prev.submissions.reduce((sum, submission) => {
        return sum + Number(submission.amount || 0);
      }, 0);

      const pendingAmount = newFinalFees - totalPaidAmount;
      const status =
        totalPaidAmount === 0
          ? "UNPAID"
          : totalPaidAmount >= newFinalFees
            ? "PAID"
            : "PARTIAL";

      return {
        ...prev,
        finalFees: newFinalFees,
        discount: discount,
        paidAmount: totalPaidAmount,
        pendingAmount: pendingAmount,
        status: status,
      };
    });
  };

  const validateForm = () => {
    const final = Number(form.finalFees);
    const half = final / 2;
    const paid = Number(form.paidAmount);
    const firstAmt = Number(form.installments.first.amount);
    const secondAmt = Number(form.installments.second.amount);

    if (!selectedBatch) {
      toast.error("Invalid Batch Selection");
      return;
    }

    // ── Base required fields ──────────────────────────────────────────
    if (!form.totalFees || !form.finalFees) {
      toast.error("Please enter Total Fees and Final Fees.");
      return false;
    }
    if (!form.approvedBy || form.approvedBy.trim() === "") {
      toast.error("Please enter who approved this admission.");
      return false;
    }
    if (!form.dueDate) {
      toast.error("Please select a Due Date.");
      return false;
    }

    // ── Submission payment mode ───────────────────────────────────────
    if (
      !onlyFees &&
      form.submissions[0].mode !== "CASH" &&
      !form.submissions[0].UTR
    ) {
      toast.error("Please add a UTR number for non-cash payments.");
      return false;
    }

    // ── Payment type + amount consistency (skip for onlyFees) ─────────
    if (!onlyFees) {
      if (paymentType === "full") {
        if (paid + firstAmt + secondAmt !== final) {
          toast.error(
            `Full payment selected — paid amount must equal ₹${final}. Currently ₹${paid}.`,
          );
          return false;
        }
      } else if (paymentType === "more_than_50") {
        if (paid + firstAmt < half) {
          toast.error(
            `"More than 50%" selected — paid amount must be ≥ ₹${half.toFixed(2)}. Currently ₹${paid}.`,
          );
          return false;
        }
      } else if (paymentType === "less_than_50") {
        if (paid + firstAmt > half) {
          toast.error(
            `"Less than 50%" selected — paid amount must be < ₹${half.toFixed(2)}. Currently ₹${paid}.`,
          );
          return false;
        }
      }
    }

    // ── Installment validation (applies to all, including onlyFees) ───
    if (paymentType === "less_than_50") {
      // 1st installment must bring total to at least 50%
      if (firstAmt < 0) {
        toast.error("Please enter a valid 1st installment amount.");
        return false;
      }
      // if (paid + firstAmt < half) {
      //   toast.error(
      //     `1st installment (₹${firstAmt}) must bring total to at least 50% of ₹${final} (i.e., ≥ ₹${half.toFixed(2)}).`,
      //   );
      //   return false;
      // }
      if (!form.installments.first.dueDate) {
        toast.error("Please set a due date for the 1st installment.");
        return false;
      }
      // 2nd installment must cover the rest
      if (secondAmt < 0) {
        toast.error(
          "Please ensure the 2nd installment amount is calculated correctly.",
        );
        return false;
      }
      if (!form.installments.second.dueDate) {
        toast.error("Please set a due date for the 2nd installment.");
        return false;
      }
      // Total must add up
      // const total = paid + firstAmt + secondAmt;
      // // console.log(firstAmt, secondAmt, total, final);
      // if (total - final > 1) {
      //   // allow ₹1 rounding tolerance
      //   toast.error(
      //     `Amounts don't add up: paid ₹${paid} + 1st ₹${firstAmt} + 2nd ₹${secondAmt} = ₹${total}, expected ₹${final}.`,
      //   );
      //   return false;
      // }
    } else if (paymentType === "more_than_50") {
      if (firstAmt < 0) {
        toast.error("Please enter a valid 1st installment amount.");
        return false;
      }
      if (!form.installments.first.dueDate) {
        toast.error("Please set a due date for the 1st installment.");
        return false;
      }
      // // Total must add up
      // const total = paid + firstAmt + secondAmt;
      // if (Math.abs(total - final) > 1) {
      //   toast.error(
      //     `Amounts don't add up: paid ₹${paid} + 1st installment ₹${firstAmt} = ₹${total}, expected ₹${final}.`,
      //   );
      //   return false;
      // }
    }
    // paymentType === "full" → no installment validation needed

    return true;
  };

  const submitForm = async () => {
    // onSubmit(form);
    // console.log(form);
    if (!validateForm()) {
      return;
    }

    if (data.course !== "cw-nts" && !selectedBatch) {
      toast.error("Please Select a batch");
      return;
    }

    if (selectedBatch !== undefined && !selectedBatch._id) {
      toast.error("Invalid Batch");
      return;
    }

    // if (
    //   data.course !== "cw-nts" &&
    //   data.gender === "MALE" &&
    //   !["MORNING", "EVENING"].includes(batchTiming ?? "")
    // ) {
    //   toast.error("Please select a batch timing");
    //   return;
    // }
    const AMOUNT = Number(form.submissions[0].amount);
    // console.log(AMOUNT);

    const TAXABLE_VALUE = Number((AMOUNT / 1.18).toFixed(2));
    const TOTAL_GST = Number((AMOUNT - TAXABLE_VALUE).toFixed(2));
    const CGST = Number((TOTAL_GST / 2).toFixed(2));
    const SGST = Number((TOTAL_GST / 2).toFixed(2));

    // console.log(data);

    // const GST_OBJ = {
    //   CGST: data.examCenter.city === "kota" ? CGST : 0,
    //   SGST: data.examCenter.city === "kota" ? SGST : 0,
    //   IGST: data.examCenter.city === "kota" ? 0 : TOTAL_GST,
    //   TAXABLE_VALUE,
    //   TOTAL_AMT_BF_TAX: TAXABLE_VALUE,
    // };
    // console.log(GST_OBJ);

    let isIGSTreq = false;

    if (data?.examCenter?.city === "") {
      isIGSTreq = false;
    } else {
      if (data?.examCenter?.city === "kota") {
        isIGSTreq = false;
      } else {
        isIGSTreq = true;
      }
    }

    // console.log(
    //   data?.examCenter?.city !== "" ||
    //     data?.examCenter?.city.toLowerCase() === "kota",
    // );

    // if (
    //   data?.examCenter?.city !== "" ||
    //   data?.examCenter?.city.toLowerCase() === "kota"
    // ) {
    //   isIGSTreq = true;
    // }

    // const GST_OBJ = {
    //   CGST: isIGSTreq ? 0 : CGST,
    //   SGST: isIGSTreq ? 0 : SGST,
    //   IGST: isIGSTreq ? TOTAL_GST : 0,
    //   TAXABLE_VALUE,
    //   TOTAL_AMT_BF_TAX: TAXABLE_VALUE,
    // };

    // return;
    setForm((prev) => {
      const updatedSubmissions = [...prev.submissions];
      updatedSubmissions[0] = {
        ...updatedSubmissions[0],
        GST_INFO: {
          CGST: isIGSTreq ? 0 : CGST,
          SGST: isIGSTreq ? 0 : SGST,
          IGST: isIGSTreq ? TOTAL_GST : 0,
          TAXABLE_VALUE,
          TOTAL_AMT_BF_TAX: TAXABLE_VALUE,
        },
      };

      return {
        ...prev,
        // baseDiscount: BD,
        submissions: updatedSubmissions,
      };
    });
    // console.log(form);
    // return;

    try {
      if (!MAIL) {
        toast.error("Invalid email address");
        return;
      }
      // console.log(form);

      // return;
      const response = await confirmAdmissionOffline(
        data.formNumber,
        form,
        onlyFees,
        MAIL,
        isAchieverMale ? batchTiming : undefined,
        selectedBatch?._id,
      );
      // console.log(response);

      // setFormDetails(dummyAdmission);
      // setFound(false);

      // setForm(defaultFeesDetails);
      setIsConfirmed(true);
      setResponseData(response);
      setInvoiceDetails({
        address: response?.student?.currentAddress ?? "N/A",
        name: response?.student?.name ?? "N/A",
        rollNumber: response?.student?.rollNo ?? "N/A",
        batch: response?.student?.batch ?? "N/A",
        date: response?.fees?.submissions[0]?.dateOfReceipt ?? "N/A",
        mode: response?.fees?.submissions[0]?.mode ?? "N/A",
        invoiceNo: response?.fees?.submissions[0]?.receiptNumber ?? "N/A",
        paymentID: response?.fees?.submissions[0]?.paymentId ?? "N/A",
        amount: response?.fees?.submissions[0]?.amount ?? 0,
        GST: {
          CGST: response?.fees?.submissions[0]?.GST_INFO?.CGST ?? "N/A",
          SGST: response?.fees?.submissions[0]?.GST_INFO?.SGST ?? "N/A",
          IGST: response?.fees?.submissions[0]?.GST_INFO?.IGST ?? "N/A",
          TAXABLE_VALUE:
            response?.fees?.submissions[0]?.GST_INFO.TAXABLE_VALUE ?? "N/A",
          TOTAL_AMT_BF_TAX:
            response?.fees?.submissions[0]?.GST_INFO?.TOTAL_AMT_BF_TAX ?? "N/A",
        },
      });
      // console.log(response);
    } catch (error: any) {
      console.log(error);
      if (Array.isArray(error?.response?.data?.errors)) {
        toast.error(error?.response?.data?.errors[0] || "Unable to confirm");
      }
      toast.error(error?.response?.data?.message || "Unable to confirm");
    }
  };

  return (
    <div>
      {isConfirmed ? (
        <div>
          {!onlyFees ? (
            <>
              <div className="w-full max-w-xl p-4 rounded-lg border bg-white shadow-sm">
                <h2 className="text-lg font-semibold text-green-700">
                  Admission Confirmed
                </h2>

                <p className="mt-2 text-gray-700">
                  The admission for this student has been successfully
                  confirmed.
                </p>

                <div className="mt-4 space-y-1">
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-600">
                      Roll Number:
                    </span>
                    <span className="font-semibold text-gray-900">
                      {invoiceDetails.rollNumber}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="font-medium text-gray-600">
                      Batch Name:
                    </span>
                    <span className="font-semibold text-gray-900">
                      {invoiceDetails.batch}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 mt-4">
                {/* Multiple Invoice Buttons for each submission */}
                {responseData?.fees?.submissions?.map(
                  (submission: any, index: number) => {
                    const submissionInvoice = {
                      address: responseData?.student?.currentAddress ?? "N/A",
                      name: responseData?.student?.name ?? "N/A",
                      rollNumber: responseData?.student?.rollNo ?? "N/A",
                      batch: responseData?.student?.batch ?? "N/A",
                      date: submission?.dateOfReceipt ?? "N/A",
                      mode: submission?.mode ?? "N/A",
                      invoiceNo: submission?.receiptNumber ?? "N/A",
                      paymentID: submission?.paymentId ?? "N/A",
                      amount: submission?.amount ?? 0,
                      GST: {
                        CGST: submission?.GST_INFO?.CGST ?? "N/A",
                        SGST: submission?.GST_INFO?.SGST ?? "N/A",
                        IGST: submission?.GST_INFO?.IGST ?? "N/A",
                        TAXABLE_VALUE:
                          submission?.GST_INFO?.TAXABLE_VALUE ?? "N/A",
                        TOTAL_AMT_BF_TAX:
                          submission?.GST_INFO?.TOTAL_AMT_BF_TAX ?? "N/A",
                      },
                    };

                    return (
                      <InvoiceModal
                        feeDetails={form}
                        key={index}
                        data={data}
                        invoice={submissionInvoice}
                      />
                    );
                  },
                ) ?? (
                  <InvoiceModal
                    feeDetails={form}
                    data={data}
                    invoice={invoiceDetails}
                  />
                )}

                <button
                  onClick={() => {
                    setFormDetails(dummyAdmission);
                    setFound(false);
                    setForm(defaultFeesDetails);
                    setIsConfirmed(false);
                    setOnlyFees(false);
                    setResponseData(null);
                  }}
                  className="px-4 py-2 rounded-md bg-gray-200 text-gray-800 font-medium hover:bg-gray-300 transition"
                >
                  Go Back
                </button>
              </div>
            </>
          ) : (
            <div>
              <div className="w-full max-w-xl p-4 rounded-lg border bg-white shadow-sm">
                <h2 className="text-lg font-semibold text-green-700">
                  Fee Details Saved Successfully
                </h2>

                <p className="mt-2 text-gray-700">
                  The fee details have been saved successfully.
                </p>

                {responseData?.student?.rollNo && (
                  <div className="mt-4 p-3 bg-blue-50 rounded-lg border">
                    <div className="flex justify-start gap-4 items-center">
                      <span className=" text-gray-600 font-bold">
                        Generated Roll Number & Batch:
                      </span>
                      {/* <span className="font-bold text-blue-800 text-lg">
                        {responseData.student.rollNo}
                      </span> */}
                    </div>
                    <div>
                      <ChangeBatch
                        course={responseData?.student?.course}
                        batch={responseData.student.batch}
                        response={setResponseData}
                        rollNo={responseData.student.rollNo}
                      />
                    </div>
                  </div>
                )}

                <div className="flex gap-3 mt-4">
                  <button
                    onClick={() => {
                      setForm(defaultFeesDetails);
                      setIsConfirmed(false);
                      setOnlyFees(false);
                      setResponseData(null);
                      toast.success("Form reset successfully!");
                    }}
                    className="px-4 py-2 rounded-md bg-blue-600 text-white font-medium hover:bg-blue-700 transition"
                  >
                    Add Another Fee
                  </button>
                  <button
                    onClick={() => {
                      // const router
                      // ROUTER.set("parent", "fees_admissions");
                      const PARAMS = new URLSearchParams(
                        SEARCH_PARAMS.toString(),
                      );
                      PARAMS.set("parent", "fees_admissions");
                      PARAMS.set("child", "fees");
                      PARAMS.set(
                        "find-fees",
                        `rn:${responseData.student.rollNo}`,
                      );

                      ROUTER.push(`${PATH_NAME}?${PARAMS.toString()}`);
                    }}
                    className="px-4 py-2 rounded-md bg-green-600 text-white font-medium hover:bg-green-700 transition"
                  >
                    Submit Fees
                  </button>
                  <button
                    onClick={() => {
                      setFormDetails(dummyAdmission);
                      setFound(false);
                      setForm(defaultFeesDetails);
                      setIsConfirmed(false);
                      setOnlyFees(false);
                      setResponseData(null);
                    }}
                    className="px-4 py-2 rounded-md bg-gray-200 text-gray-800 font-medium hover:bg-gray-300 transition"
                  >
                    Go Back
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="w-full max-w-7xl mx-auto bg-white shadow-sm rounded-2xl p-6 border border-gray-200">
          {/* Roll Number Discount Checker */}
          <div className="hidden">
            <RollNumberDiscountChecker formNumber={data.formNumber} />
          </div>

          <div>
            <h2 className="text-xl font-bold mb-4 text-brand-n">
              Edit Fees Details
            </h2>

            {/* Only Fees Toggle */}
            <div className="hidden items-center gap-3 mb-2 p-3 rounded-lg bg-gray-50 border border-gray-200">
              <input
                type="checkbox"
                id="only-fee"
                disabled={true}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                  const isChecked = e.target.checked;
                  setOnlyFees(isChecked);
                  if (isChecked) {
                    setForm((prev) => ({
                      ...prev,
                      paidAmount: 0,
                      pendingAmount: prev.finalFees || 0,
                      status: "UNPAID",
                      submissions: [
                        {
                          amount: 0,
                          mode: "CASH" as const,
                          UTR: "",
                          paymentId: "",
                          orderId: "",
                          dateOfReceipt: new Date(),
                          receiptNumber: "",
                          GST_INFO: {
                            CGST: 0,
                            SGST: 0,
                            IGST: 0,
                            TAXABLE_VALUE: 0,
                            TOTAL_AMT_BF_TAX: 0,
                          },
                        },
                      ],
                    }));
                  }
                }}
                className="w-4 h-4 accent-brand-n cursor-pointer"
              />
              <label
                htmlFor="only-fee"
                className="text-sm font-semibold text-gray-700 cursor-pointer select-none"
              >
                Add Only Fee Details{" "}
                <span className="text-xs font-normal text-gray-400">
                  (skip payment submission entry)
                </span>
              </label>
            </div>

            {/* {isAchieverMale && (
              <div className="flex items-center gap-3 mb-4 p-3 rounded-lg bg-gray-50 border border-gray-200">
                <label
                  htmlFor="batch-timing"
                  className="text-sm font-semibold text-gray-700"
                >
                  Batch Timing
                </label>
                <select
                  id="batch-timing"
                  value={batchTiming}
                  onChange={(e) =>
                    setBatchTiming(e.target.value as "MORNING" | "EVENING")
                  }
                  className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
                >
                  <option value="">Select Batch Timing</option>
                  <option value="MORNING">MORNING</option>
                  <option value="EVENING">EVENING</option>
                </select>
              </div>
            )} */}
          </div>
          {/* Grid */}
          {/* Main Fee Details */}
          <div className="grid grid-cols-1 md:grid-cols-1 gap-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <Field
                label="Total Fees"
                icon={<FaRupeeSign size={16} />}
                value={String(form.totalFees)}
                onChange={(v) => update("totalFees", Number(v))}
              />

              <div className="flex flex-col gap-1 ">
                <label className="text-sm font-medium text-gray-600">
                  Base Discount
                </label>

                <div className="flex items-center gap-2">
                  <span className="text-gray-500">
                    <FaRupeeSign size={16} />
                  </span>

                  <input
                    type="number"
                    className="flex-1 bg-yellow-100 border border-gray-300 rounded-lg px-3 py-2"
                    value={BD ?? 0}
                    disabled={true}
                    required
                    onChange={(e) => updateDiscount(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-gray-600">
                  Total Discount
                </label>

                <div className="flex items-center gap-2">
                  <span className="text-gray-500">
                    <FaRupeeSign size={16} />
                  </span>

                  <input
                    type="number"
                    className="flex-1 border border-gray-300 rounded-lg px-3 py-2"
                    value={form.discount}
                    disabled
                    required
                    onChange={(e) => updateDiscount(e.target.value)}
                  />
                </div>
              </div>

              <Field
                label="Final Fees"
                icon={<FaRupeeSign size={16} />}
                discounted={data?.discount?.isAlreadyDiscounted ?? false}
                value={String(form.finalFees)}
                onChange={(v) => update("finalFees", Number(v))}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-gray-600">
                  Paid Amount
                </label>

                <div className="flex items-center gap-2">
                  <span className="text-gray-500">
                    <FaRupeeSign size={16} />
                  </span>

                  <input
                    type="number"
                    className="flex-1 border border-gray-300 rounded-lg px-3 py-2"
                    // value={value}
                    value={form.paidAmount}
                    disabled={true}
                    // onChange={(e) => onChange(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-gray-600">
                  Pending Amount
                </label>

                <div className="flex items-center gap-2">
                  <span className="text-gray-500">
                    <FaRupeeSign size={16} />
                  </span>

                  <input
                    type="number"
                    className="flex-1 border border-gray-300 rounded-lg px-3 py-2"
                    value={form.pendingAmount}
                    disabled={true}
                    // onChange={(e) => onChange(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-gray-600">
                  Approved By
                </label>

                <div className="flex items-center gap-2">
                  <span className="text-gray-500">
                    <User size={16} />
                  </span>

                  {/* Approver Dropdown */}
                  {/* <div className="space-y-2"> */}

                  <select
                    id="approverSelect"
                    value={form?.approvedBy}
                    // disabled={data?.discount?.isAlreadyDiscounted ?? false}
                    onChange={(e) => update("approvedBy", e.target.value)}
                    // disabled={submitting}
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
              </div>
              <Field
                label="Due Date"
                icon={<Calendar size={16} />}
                // disabled={data?.discount?.isAlreadyDiscounted ?? false}
                value={
                  form.dueDate && !isNaN(new Date(form.dueDate).getTime())
                    ? new Date(form.dueDate).toISOString().split("T")[0]
                    : ""
                }
                type="date"
                onChange={(v) => update("dueDate", new Date(v))}
              />
              <div className="flex flex-col gap-1">
                <label className="text-sm font-medium text-gray-600">
                  Status
                </label>
                <select
                  className="border border-gray-300 rounded-lg px-3 py-2"
                  value={form.status}
                  disabled
                  onChange={(e) => update("status", e.target.value as any)}
                >
                  <option value="UNPAID">UNPAID</option>
                  <option value="PARTIAL">PARTIAL</option>
                  <option value="PAID">PAID</option>
                </select>
              </div>
            </div>

            {/* <Field
              label="Approved By"
              icon={<User size={16} />}
              value={form.approvedBy}
              onChange={(v) => update("approvedBy", v)}
            /> */}

            {/* Status Dropdown */}
          </div>

          <div className="flex flex-col my-4 gap-1">
            <label className="text-sm flex flex-row gap-3 font-medium text-gray-500">
              <Bookmark size={18} /> Remark
            </label>
            <textarea
              className={`border rounded-lg px-3 py-2 text-sm w-full ${
                paymentType === "full"
                  ? "bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed"
                  : "border-brand-l bg-white text-brand-d focus:outline-none focus:border-brand-n focus:ring-1 focus:ring-brand-n"
              }`}
              value={form.remarks}
              disabled={paymentType === "full"}
              onChange={(e) => update("remarks", e.target.value)}
            />
          </div>
          <hr />
          <div>
            <div>
              <h2 className="text-xl font-bold mb-4 text-brand-n">
                Discounts Section
              </h2>
            </div>
            {/* 
            
                CWSAT Discount
            
            */}
            <div>
              <div>
                <h2 className="text-xl font-bold mb-4 text-brand-n">
                  CWSAT Scholarship
                </h2>
              </div>
              <div>
                <div className="flex flex-row justify-between items-center gap-2 my-2">
                  <div className="flex flex-col gap-2 w-fit">
                    Form Number{" "}
                    <input
                      type="number"
                      disabled={true}
                      className="w-fit outline-2  h-10
                rounded-lg border border-gray-300 bg-white
                px-3 text-sm text-gray-800
                shadow-sm
                focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200
                hover:border-gray-400
                disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400"
                      value={form?.cwsat?.rollNumber ?? ""}
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    Marks:{" "}
                    <p
                      className="outline-2 flex items-center justify-center  w-full h-10
                rounded-lg border border-gray-300 bg-white
                px-3 text-sm text-gray-800
                shadow-sm
                focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200
                hover:border-gray-400
                disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400"
                    >
                      {data?.CWSAT?.percentage?.toFixed(2)}%
                    </p>{" "}
                  </div>
                  <div className="flex flex-col gap-2">
                    Scholarship:{" "}
                    <input
                      value={form?.cwsat?.amount}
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
              </div>
            </div>
            {/* 
            
                One Time Payment Discount
            
            */}
            <div>
              <div>
                <h2 className="text-xl font-bold mb-4 text-brand-n">
                  OTP Discount
                </h2>
              </div>
              <div>
                <div className="flex flex-row justify-between items-center gap-2 my-2">
                  <div className="flex flex-col gap-2 my-2">
                    <div className="flex flex-row items-start justify-start gap-4 text-sm">
                      <div className="flex flex-col gap-2">
                        Approver:{" "}
                        <div>
                          <input
                            type="text"
                            id="approverSelect"
                            value={form?.one_time_pay_discount?.approver}
                            disabled
                            className="
                w-full h-10
                rounded-lg border border-gray-300 bg-white
                px-3 text-sm text-gray-800
                shadow-sm
                focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200
                hover:border-gray-400
                disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400
              "
                          />
                        </div>
                      </div>
                      <div className="flex flex-col gap-2">
                        Amount:{" "}
                        <input
                          type="number"
                          disabled={true}
                          className=" w-full h-10
                rounded-lg border border-gray-300 bg-white
                px-3 text-sm text-gray-800
                shadow-sm
                focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200
                hover:border-gray-400
                disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400"
                          value={form?.one_time_pay_discount?.amount ?? 0}
                        />
                      </div>
                    </div>
                    <div className="flex flex-row items-center justify-between gap-2 text-sm"></div>
                  </div>
                </div>
              </div>
            </div>

            {/* 
            
                One Time Payment Discount
            
            */}
            <div>
              <div>
                <h2 className="text-xl font-bold mb-4 text-brand-n">
                  Additional Discount
                </h2>
              </div>
              <div>
                <div className="flex flex-row justify-between items-center gap-2 my-2">
                  <div className="flex flex-col gap-2 my-2">
                    <div className="flex flex-row items-start justify-start gap-4 text-sm">
                      <div className="flex flex-col gap-2">
                        Approver:{" "}
                        <div>
                          <input
                            type="text"
                            id="approverSelect"
                            value={form?.one_time_pay_discount?.approver}
                            disabled
                            className="
                w-full h-10
                rounded-lg border border-gray-300 bg-white
                px-3 text-sm text-gray-800
                shadow-sm
                focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200
                hover:border-gray-400
                disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400
              "
                          />
                        </div>
                      </div>
                      <div className="flex flex-col gap-2">
                        Amount:{" "}
                        <input
                          type="number"
                          disabled={true}
                          className=" w-full h-10
                rounded-lg border border-gray-300 bg-white
                px-3 text-sm text-gray-800
                shadow-sm
                focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200
                hover:border-gray-400
                disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400"
                          value={form?.other_discount?.amount ?? 0}
                        />
                      </div>

                      <div className="flex flex-col gap-2">
                        Remarks:{" "}
                        <input
                          type="number"
                          disabled={true}
                          className=" w-full h-10
                rounded-lg border border-gray-300 bg-white
                px-3 text-sm text-gray-800
                shadow-sm
                focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200
                hover:border-gray-400
                disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400"
                          value={form?.other_discount?.reason ?? 0}
                        />
                      </div>
                      <div className="flex flex-col gap-2">
                        References:{" "}
                        <input
                          type="number"
                          disabled={true}
                          className=" w-full h-10
                rounded-lg border border-gray-300 bg-white
                px-3 text-sm text-gray-800
                shadow-sm
                focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200
                hover:border-gray-400
                disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400"
                          value={form?.other_discount?.references ?? 0}
                        />
                      </div>
                    </div>
                    <div className="flex flex-row items-center justify-between gap-2 text-sm"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          {/* Batch and phase selection */}
          <div className="bg-cyan-50 py-4 px-2 mt-2 border-2 border-brand-d rounded-xl">
            <div>
              <h1 className="text-2xl mt-4 text-brand-n font-bold">
                Select Phase And Batch
              </h1>
            </div>
            <div>
              <select
                className="border border-gray-300 rounded-lg px-3 py-2"
                value={selectedBatchValue}
                // value={`${selectedBatch && selectedBatch.name?.toUpperCase()} | ${selectedBatch && selectedBatch.gender?.toUpperCase()} |{" "}
                //           ${selectedBatch && selectedBatch.medium?.toUpperCase()} |{" "}
                //           ${selectedBatch && selectedBatch.isAdmissionOpen ? "OPEN" : "CLOSED"}`}
                onChange={(e) => {
                  const [b_id, p_id] = e.target.value?.split("#");
                  setSelectedBatchValue(e.target.value);

                  const batch = availablePhases
                    .find((p) => p._id === p_id)
                    ?.batches?.find((b) => b._id === b_id);
                  // console.log(batch);

                  const firstDueDate = new Date(batch?.startDate ?? "")
                    .toISOString()
                    ?.split("T")[0];
                  const secondDueDate = new Date(
                    batch?.feeDueDateMaxLimit ?? "",
                  )
                    .toISOString()
                    ?.split("T")[0];
                  const today = new Date()?.toISOString()?.split("T")[0];

                  setForm((prev) => {
                    if (!prev) return prev;
                    return {
                      ...prev,
                      dueDate: secondDueDate || today,
                      installments: {
                        ...prev.installments,
                        regAmount: {
                          ...prev.installments.regAmount,
                          dueDate: today,
                        },
                        first: {
                          ...prev.installments.first,
                          dueDate: firstDueDate || today,
                        },
                        second: {
                          ...prev.installments.second,
                          dueDate: secondDueDate || today,
                        },
                      },
                    };
                  });

                  // console.log(batch?.feeDueDateMaxLimit?.split("T")[0]);

                  setSelectedBatch(batch);
                  // console.log(selectedBatch);
                }}
              >
                <option value="">Select Phase And Batch</option>

                {availablePhases?.map((p) => (
                  <optgroup
                    key={p._id}
                    label={`${p.name?.toUpperCase()} | ${new Date(
                      p.startDate,
                    ).toDateString()}`}
                  >
                    {Array.isArray(p.batches) &&
                      p.batches.map((b) => (
                        <option
                          className={`${b.currentStrength > b.capacity - 20 ? "bg-orange-100" : b.currentStrength >= b.capacity ? "bg-red-100" : "bg-green-100"}`}
                          key={b._id}
                          value={`${b._id}#${p._id}`}
                          disabled={
                            !["combined", data?.medium?.toLowerCase()].includes(
                              b.medium?.toLowerCase(),
                            ) &&
                            !["combined", data?.gender?.toLowerCase()].includes(
                              b.gender?.toLowerCase(),
                            )
                          }
                        >
                          {b.name?.toUpperCase()} | {b.gender?.toUpperCase()} |{" "}
                          {b.medium?.toUpperCase()} |{" "}
                          {b.isAdmissionOpen ? "OPEN" : "CLOSED"}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </div>
          </div>

          {/* Installments Section */}
          {
            <div className="mt-8 p-5 border-l-4  rounded-r-xl bg-brand-l/10 border border-brand-l">
              <h3 className="text-base font-bold text-brand-d mb-0.5">
                Installment Schedule
              </h3>
              <p className="text-xs text-gray-500 mb-4">
                Based on your selected payment type. You can edit the 1st
                installment amount and due date if needed.
              </p>

              {/* Scenario Badge */}
              {paymentType === "full" ? (
                <div className="mb-4 px-3 py-2 rounded-lg bg-brand-n text-white text-xs font-semibold">
                  ✅ Full payment — no installments. Both fields are zero.
                </div>
              ) : paymentType === "more_than_50" ? (
                <div className="mb-4 px-3 py-2 rounded-lg bg-brand-n text-white text-xs font-semibold">
                  📈 Paid &gt; 50% — single installment due 45 days from
                  submission.
                </div>
              ) : (
                <div className="mb-4 px-3 py-2 rounded-lg bg-brand-d text-white text-xs font-semibold">
                  📉 Paid &lt; 50% — two installments will be created.
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Reg Amount Installment */}
                <div className="p-4 rounded-xl bg-white border border-brand-l">
                  <h4 className="font-bold text-brand-n mb-3 text-xs uppercase tracking-widest">
                    Reg Amount
                  </h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-medium text-gray-500">
                        Amount (₹)
                      </label>
                      <input
                        type="number"
                        disabled={!selectedBatch}
                        className="border border-brand-l bg-white text-brand-d focus:outline-none focus:border-brand-n focus:ring-1 focus:ring-brand-n rounded-lg px-3 py-2 text-sm font-semibold w-full"
                        value={form.installments.regAmount.amount}
                        onChange={(e) =>
                          updateRegAmountInstallment(
                            "amount",
                            Number(e.target.value),
                          )
                        }
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-medium text-gray-500">
                        Due Date
                      </label>
                      <input
                        type="date"
                        className="border border-brand-l bg-white text-brand-d focus:outline-none focus:border-brand-n focus:ring-1 focus:ring-brand-n rounded-lg px-3 py-2 text-sm w-full"
                        value={
                          form.installments.regAmount.dueDate
                            ? new Date(form.installments.regAmount.dueDate)
                                .toISOString()
                                .split("T")[0]
                            : ""
                        }
                        onChange={(e) =>
                          updateRegAmountInstallment(
                            "dueDate",
                            new Date(e.target.value)
                              ?.toISOString()
                              ?.split("T")[0],
                          )
                        }
                      />
                    </div>
                  </div>
                </div>

                {/* First Installment — Editable */}
                <div className="p-4 rounded-xl bg-white border border-brand-l">
                  <h4 className="font-bold text-brand-n mb-3 text-xs uppercase tracking-widest">
                    1st Installment
                    {paymentType === "full" && (
                      <span className="ml-2 text-gray-400 font-normal normal-case text-xs">
                        (N/A)
                      </span>
                    )}
                  </h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-medium text-gray-500">
                        Amount (₹)
                      </label>
                      <input
                        type="number"
                        className={`border rounded-lg px-3 py-2 text-sm font-semibold w-full ${
                          paymentType === "full"
                            ? "bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed"
                            : "border-brand-l bg-white text-brand-d focus:outline-none focus:border-brand-n focus:ring-1 focus:ring-brand-n"
                        }`}
                        value={form.installments.first.amount}
                        disabled={paymentType === "full"}
                        onChange={(e) =>
                          updateFirstInstallment(
                            "amount",
                            Number(e.target.value),
                          )
                        }
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-medium text-gray-500">
                        Due Date
                      </label>
                      <input
                        type="date"
                        className={`border rounded-lg px-3 py-2 text-sm w-full ${
                          paymentType === "full"
                            ? "bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed"
                            : "border-brand-l bg-white text-brand-d focus:outline-none focus:border-brand-n focus:ring-1 focus:ring-brand-n"
                        }`}
                        value={form.installments.first.dueDate}
                        disabled={paymentType === "full"}
                        onChange={(e) =>
                          updateFirstInstallment(
                            "dueDate",
                            new Date(e.target.value)
                              ?.toISOString()
                              ?.split("T")?.[0],
                          )
                        }
                      />
                    </div>
                  </div>
                </div>

                {/* Second Installment — Editable (disabled only for full payment) */}
                <div
                  className={`p-4 rounded-xl bg-white border ${
                    paymentType === "full"
                      ? "border-gray-200 opacity-40"
                      : "border-brand-l"
                  }`}
                >
                  <h4 className="font-bold text-brand-n mb-3 text-xs uppercase tracking-widest">
                    2nd Installment
                    {paymentType === "full" && (
                      <span className="ml-2 text-gray-400 font-normal normal-case">
                        (N/A)
                      </span>
                    )}
                  </h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-medium text-gray-500">
                        Amount (₹)
                      </label>
                      <input
                        type="number"
                        className={`border rounded-lg px-3 py-2 text-sm font-semibold w-full ${
                          paymentType === "full"
                            ? "bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed"
                            : "border-brand-l bg-white text-brand-d focus:outline-none focus:border-brand-n focus:ring-1 focus:ring-brand-n"
                        }`}
                        value={form.installments.second.amount}
                        disabled={paymentType === "full"}
                        onChange={(e) =>
                          updateSecondInstallment(
                            "amount",
                            Number(e.target.value),
                          )
                        }
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-xs font-medium text-gray-500">
                        Due Date
                        {paymentType !== "full" && (
                          <span className="ml-1 text-gray-300 text-xs">
                            (auto, editable)
                          </span>
                        )}
                      </label>
                      <input
                        type="date"
                        className={`border rounded-lg px-3 py-2 text-sm w-full ${
                          paymentType === "full"
                            ? "bg-gray-100 border-gray-200 text-gray-400 cursor-not-allowed"
                            : "border-brand-l bg-white text-brand-d focus:outline-none focus:border-brand-n focus:ring-1 focus:ring-brand-n"
                        }`}
                        value={
                          form.installments.second.dueDate
                            ? new Date(form.installments.second.dueDate)
                                .toISOString()
                                .split("T")[0]
                            : ""
                        }
                        disabled={paymentType === "full"}
                        onChange={(e) =>
                          updateSecondInstallment(
                            "dueDate",
                            new Date(e.target.value)
                              ?.toISOString()
                              ?.split("T")[0],
                          )
                        }
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          }

          {/* Submissions */}
          {!onlyFees && (
            <div className="mt-8">
              <h3 className="text-base font-bold text-brand-d mb-4 pb-2 border-b border-brand-l">
                Payment Submission
              </h3>

              {form.submissions.map((s: any, index: number) => (
                <div
                  key={index}
                  className="mt-4 p-4 border rounded-lg bg-gray-50 relative"
                >
                  <div className="flex justify-between items-center mb-3">
                    <h4 className="font-medium">Submission #{index + 1}</h4>
                    {/* {form.submissions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeSubmission(index)}
                        className="flex items-center gap-1 px-2 py-1 bg-red-500 text-white rounded hover:bg-red-600 transition"
                      >
                        <Trash2 size={14} />
                        Remove
                      </button>
                    )} */}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1">
                      <label className="text-sm font-medium text-gray-600">
                        Amount
                      </label>

                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          value={form.submissions[index].amount || 0}
                          max={form.finalFees}
                          className="flex-1 border border-gray-300 rounded-lg px-3 py-2"
                          onChange={(e) => updateAmount(e.target.value, index)}
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-sm font-medium text-gray-600">
                        Mode
                      </label>
                      <select
                        className="border border-gray-300 rounded-lg px-3 py-2"
                        value={form.submissions[index].mode}
                        // disabled
                        onChange={(e) =>
                          updateSubmission(index, "mode", e.target.value as any)
                        }
                      >
                        <option value="CASH">Cash</option>
                        {/* <option value="UPI">Cash</option> */}
                        <option value="ONLINE">Online</option>
                        <option value="CHEQUE">Cheque</option>
                        <option value="CHEQUE">RTGS</option>
                        <option value="CARD">Card</option>
                        {/* <option value="CASH+ONLINE">Cash+Online</option>
                        <option value="CASH+CHEQUE">Cash+Cheque</option>
                        <option value="CASH+CARD">Cash+Card</option> */}
                      </select>
                    </div>

                    <Field
                      label="UTR"
                      value={s.UTR || ""}
                      onChange={(v) => updateSubmission(index, "UTR", v)}
                    />
                    <Field
                      label="Payment Id ? optional"
                      value={s.paymentId || ""}
                      onChange={(v) => updateSubmission(index, "paymentId", v)}
                    />
                    <Field
                      label="Order Id ? optional"
                      value={s.orderId || ""}
                      onChange={(v) => updateSubmission(index, "orderId", v)}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Submit Button */}
          <div className="mt-8 flex justify-end">
            <button
              onClick={() => {
                if (validateForm()) {
                  setShowSaveConfirm(true);
                }
              }}
              // disabled={!selectedBatch}
              className="bg-brand-n hover:bg-brand-d text-white px-8 py-2.5 rounded-xl font-semibold transition active:scale-95"
            >
              Save
            </button>
          </div>

          {/* ── Save Confirmation Dialog ─────────────────────────── */}
          {showSaveConfirm && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
              <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl p-6 border border-brand-l mx-4">
                {/* Header */}
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-1 h-6 rounded-full bg-brand-n" />
                  <h3 className="text-base font-bold text-brand-d">
                    Confirm Payment Details
                  </h3>
                </div>
                <p className="text-xs text-gray-400 mb-5 pl-3">
                  Review the breakdown before saving.
                </p>

                {/* Summary */}
                <div className="space-y-2 text-sm bg-brand-l/10 rounded-xl p-4">
                  <div className="flex justify-between items-center py-1.5 border-b border-brand-l">
                    <span className="text-gray-500 font-medium">Paid Now</span>
                    <span className="font-bold text-gray-800">
                      ₹{Number(form.paidAmount).toLocaleString("en-IN")}
                    </span>
                  </div>

                  {form.installments.regAmount.amount > 0 && (
                    <div className="py-1.5 border-b border-brand-l">
                      <div className="flex justify-between items-center">
                        <span className="text-brand-d font-semibold">
                          Reg Amount
                        </span>
                        <span className="font-bold text-brand-d">
                          ₹
                          {Number(
                            form.installments.regAmount.amount,
                          ).toLocaleString("en-IN")}
                        </span>
                      </div>
                      <p className="text-xs text-gray-400 text-right mt-0.5">
                        Due:{" "}
                        {form.installments.regAmount.dueDate
                          ? new Date(
                              form.installments.regAmount.dueDate,
                            ).toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })
                          : ""}
                      </p>
                    </div>
                  )}

                  {paymentType !== "full" && (
                    <div className="py-1.5 border-b border-brand-l">
                      <div className="flex justify-between items-center">
                        <span className="text-brand-d font-semibold">
                          1st Installment
                        </span>
                        <span className="font-bold text-brand-d">
                          ₹
                          {Number(
                            form.installments.first.amount,
                          ).toLocaleString("en-IN")}
                        </span>
                      </div>
                      <p className="text-xs text-gray-400 text-right mt-0.5">
                        Due:{" "}
                        {form.installments.first.dueDate
                          ? new Date(
                              form.installments.first.dueDate,
                            ).toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })
                          : ""}
                      </p>
                    </div>
                  )}

                  {paymentType === "less_than_50" && (
                    <div className="py-1.5 border-b border-brand-l">
                      <div className="flex justify-between items-center">
                        <span className="text-brand-n font-semibold">
                          2nd Installment
                        </span>
                        <span className="font-bold text-brand-n">
                          ₹
                          {Number(
                            form.installments.second.amount,
                          ).toLocaleString("en-IN")}
                        </span>
                      </div>
                      <p className="text-xs text-gray-400 text-right mt-0.5">
                        Due:{" "}
                        {form.installments.second.dueDate
                          ? new Date(
                              form.installments.second.dueDate,
                            ).toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })
                          : ""}
                      </p>
                    </div>
                  )}

                  <div className="flex justify-between items-center pt-2">
                    <span className="font-bold text-gray-700">Total</span>
                    <span
                      className={`font-bold text-base ${
                        Math.abs(
                          form.paidAmount +
                            form.installments.regAmount.amount +
                            form.installments.first.amount +
                            form.installments.second.amount -
                            form.finalFees,
                        ) <= 1
                          ? "text-brand-n"
                          : "text-red-500"
                      }`}
                    >
                      ₹
                      {(
                        Number(form.paidAmount) +
                        Number(form.installments.regAmount.amount) +
                        Number(form.installments.first.amount) +
                        Number(form.installments.second.amount)
                      ).toLocaleString("en-IN")}{" "}
                      <span className="text-xs font-normal text-gray-400">
                        / ₹{Number(form.finalFees).toLocaleString("en-IN")}
                      </span>
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-5 flex gap-3">
                  <button
                    onClick={() => setShowSaveConfirm(false)}
                    className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-600 font-medium hover:bg-gray-50 transition text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      setShowSaveConfirm(false);
                      submitForm();
                    }}
                    className="flex-1 py-2.5 rounded-xl font-semibold text-white bg-brand-n hover:bg-brand-d transition text-sm active:scale-95"
                  >
                    Confirm & Save
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default FeesForm;

/* -------------------------- */
/* Reusable Field Component   */
/* -------------------------- */

interface FieldProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  icon?: React.ReactNode;
  type?: string;
  discounted?: boolean;
}

function Field({
  label,
  value,
  onChange,
  icon,
  type = "text",
  discounted,
}: FieldProps) {
  console.log(type, " - ", value);
  // console.log(type);

  return (
    <div className="flex flex-col gap-1">
      <label className="text-sm font-medium text-gray-600">{label}</label>

      <div className="flex items-center gap-2">
        {icon && <span className="text-gray-500">{icon}</span>}

        <input
          type={type}
          className={`flex-1 border border-gray-300 rounded-lg px-3 py-2  ${label === "Final Fees" ? "bg-green-300 border-2 border-green-700" : ""} `}
          value={value}
          disabled={
            label === "Total Fees" ||
            label === "Paid Amount" ||
            label === "Due Date"
          }
          required
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    </div>
  );
}
