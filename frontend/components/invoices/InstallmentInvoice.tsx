"use client";

// import { IAdmissionRequests } from "@/types/payment";
import { Button } from "@heroui/react";
// import { Printable } from "./AdmissionForm";
// import Invoice from "../invoice/Invoice";
import { useReactToPrint } from "react-to-print";
import React, { useEffect, useMemo, useRef } from "react";
import formatDate from "@/components/utils/dateformat";
import { Invoice } from "@/types/payment";
import { FeeRecord } from "../fee";
// import html2pdf from "html2pdf.js";
import toast from "react-hot-toast";
import { sendInvoiceToEmail } from "@/server/sessions";
import IDCardComponent from "@/components/studentrequests/IDCard";
import { IDCardsInterface } from "@/components/idcards/BulkIdCardExport";
import JsBarcode from "jsbarcode";
import { Scissors } from "lucide-react";
import { useAppSelector } from "../redux/hooks";
import { RootState } from "../redux/store";
import { Batch } from "@/types/Batch";

type ExtraStudentDetails = {
  image?: { url?: string; public_id?: string };
  medium?: string;
  examCenter?: { address?: string; city?: string };
  rollNoPrefix?: string;
  gender?: string;
};

type Props = {
  invoice: Invoice;
  desc?: string;
  selectedStudent: FeeRecord | null;
  extraStudentDetails?: ExtraStudentDetails;
};

const InstallmentInvoice: React.FC<Props> = ({
  invoice,
  desc,
  selectedStudent,
  extraStudentDetails,
}) => {
  const invoiceRef = useRef<HTMLDivElement>(null);
  const [latestThreeSubs, setLatestThreeSubs] = React.useState<any | null>(
    null,
  );

  // console.log(invoice);

  const batches = useAppSelector((state: RootState) => state.batches);

  // console.log(batches);
  const USER_BATCH: Batch = useMemo(() => {
    return batches?.find(
      (b: Batch) => b.name.toLowerCase() === invoice?.batch?.toLowerCase(),
    );
  }, [invoice, selectedStudent, extraStudentDetails]);

  const printRef = useRef<HTMLDivElement>(null);
  const barcodeRef = useRef<SVGSVGElement>(null);

  // Derived flags for conditional rendering
  const isCwNts = invoice.course?.toLowerCase() === "cw-nts";
  const isFullyPaid = selectedStudent?.pendingAmount === 0;

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: "Invoice",
    pageStyle:
      isCwNts && isFullyPaid
        ? `
        @page {
          size: A4 portrait;
          margin: 4mm;
        }
        @media print {
          html, body {
            width: 210mm;
            height: 297mm;
            margin: 0;
            padding: 0;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .no-print { display: none !important; }
          #invoice { font-size: 10px !important; }
        }
      `
        : isCwNts
          ? `
        @page {
          size: A4 portrait;
          margin: 5mm;
        }
        @media print {
          html, body {
            width: 210mm;
            margin: 0;
            padding: 0;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .no-print { display: none !important; }
        }
      `
          : `
        @page {
          size: A4 portrait;
          margin: 10mm;
        }
        @media print {
          html, body {
            width: 210mm;
            height: 297mm;
            margin: 0;
            padding: 0;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .no-print { display: none !important; }
        }
      `,
  });

  const generatePaymentPdfBlob = async () => {
    if (typeof window === "undefined") return;
    const html2pdf = (await import("html2pdf.js")).default;
    const element = printRef.current;

    const options = {
      margin: 10,
      filename: "Invoice.pdf",
      image: { type: "jpeg", quality: 0.98 },
      html2canvas: {
        scale: 2,
        useCORS: true,
        windowWidth: 718,
        width: 718,
      },
      jsPDF: {
        unit: "mm",
        format: "a4",
        orientation: "portrait",
      },
    } as const;

    if (element) {
      const pdfBlob = await html2pdf()
        .from(element)
        .set(options)
        .outputPdf("blob");
      return pdfBlob;
    }
  };

  const handleDownload = () => {
    handlePrint();
  };

  const formatStudentName = (name: string) => {
    return name
      .split(" ")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
      .join(" ");
  };

  useEffect(() => {
    if (selectedStudent) {
      const submissions = selectedStudent.submissions;
      const sortedSubs = submissions
        .sort(
          (a, b) =>
            new Date(b.dateOfReceipt).getTime() -
            new Date(a.dateOfReceipt).getTime(),
        )
        .filter((s) => s.amount != 0);
      const latestThree = sortedSubs.slice(0, 3);
      // console.log(latestThree);

      setLatestThreeSubs(latestThree);
    }
  }, [selectedStudent]);

  const formatDateString = (dateString: string) => {
    const date = new Date(dateString);
    if (!dateString) return "N/A";
    return date.toLocaleDateString("en-GB", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  async function handleSendInvoiceToMail() {
    try {
      const blob = await generatePaymentPdfBlob();

      await sendInvoiceToEmail(blob, {
        rollNo: selectedStudent?.studentRollNo,
      });
      toast.success("Email sent");
      // console.log(blob);
    } catch (error: any) {
      toast.error(error?.response?.data?.message ?? "Unable to send email");
    }
  }

  useEffect(() => {
    if (barcodeRef.current) {
      // Clear previous barcode
      barcodeRef.current.innerHTML = "";

      // Generate new barcode

      JsBarcode(barcodeRef.current, invoice.rollNumber, {
        format: "CODE128",
        lineColor: "#000",
        width: 2,
        height: 60,
        displayValue: false,
        background: "#ffffff",
        margin: 10,
      });
    }
  }, [invoice.rollNumber]);

  const splitText = (
    base_text: string,
    spliter: string,
    words: number,
  ): string => {
    return base_text.split(spliter).slice(0, words).join(`${spliter} `);
  };
  // console.log(selectedStudent);
  return (
    <>
      <div className="flex flex-row flex-wrap gap-4 justify-center items-center">
        <Button
          onPress={handleDownload}
          className=" bg-green-200 text-green-900 border border-green-900 hover:bg-green-400 w-fit rounded-sm"
          color="warning"
          variant="ghost"
        >
          Download Invoice #{invoice.invoiceNo}
        </Button>

        <Button
          onPress={handleSendInvoiceToMail}
          className=" bg-blue-200 text-blue-900 border border-blue-900 ms-3 hover:bg-blue-400 w-fit rounded-sm"
          color="warning"
          variant="ghost"
        >
          Send Invoice to Mail #{invoice.invoiceNo}
        </Button>
        <Button
          onPress={() => {
            handleDownload();
            handleSendInvoiceToMail();
          }}
          className=" bg-orange-200 text-orange-900 border border-orange-900 ms-3 hover:bg-orange-400 w-fit rounded-sm"
          color="warning"
          variant="ghost"
        >
          Download &amp; Send Invoice to Mail #{invoice.invoiceNo}
        </Button>
      </div>

      {/* Hidden invoice container used only for printing */}
      <div className="absolute left-[-9999px] top-[-9999px] print:static print:block w-[718px] print:w-auto">
        <div ref={invoiceRef}>
          <div
            id="invoice"
            ref={printRef}
            className="
                    w-[718px]
                    flex flex-col
                    bg-white text-gray-800
                    text-xs
                    overflow-hidden
                    print:w-[210mm] print:min-h-[277mm]
                    print:shadow-none print:rounded-none
                    p-4 border-2 border-gray-400 print:border-gray-800 print:border-2
                  "
          >
            {/* Header */}
            <div className="text-center mb-3 flex flex-row justify-between items-center border-b-2 border-brand-n">
              <div className="flex justify-center flex-row ">
                <img
                  src="/logo-placeholder-wide.png"
                  height="60"
                  width="120"
                  alt="Logo placeholder"
                  className="object-contain"
                  style={{
                    height:
                      invoice.course?.toLowerCase() === "cw-nts"
                        ? "100px"
                        : "150px",
                    width: "220px",
                  }}
                />
              </div>
              <div>
                <h2 className="text-xl font-semibold mt-1">
                  Receipt Cum Invoice
                </h2>

                <p className="text-gray-600 mt-1 leading-tight text-lg">
                  Career Will Information Centre Pvt. Ltd. <br />
                  <span className="">
                    Plot No. 5 & 6, District Center, Jawahar Nagar, Kota (Raj) -
                    324005
                  </span>
                  <br />
                  CIN: U74140HR2015PTC055821 | GSTIN: 08AAGCC2912C1Z5
                </p>
              </div>
            </div>

            {/* Invoice Details */}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[500px] border-collapse mb-3 text-sm">
                <tbody>
                  <tr className="border-b border-gray-300">
                    <td className="py-1 font-semibold w-1/4">
                      Name of Student:
                    </td>
                    <td>{`${formatStudentName(invoice.name)}`}</td>
                    <td className="py-1 font-semibold w-1/4">Invoice No:</td>
                    <td>{invoice.invoiceNo}</td>
                  </tr>
                  <tr className="border-b border-gray-300">
                    <td className="py-1 font-semibold">Session | RollNo:</td>
                    <td>
                      {" "}
                      {selectedStudent?.sessionYear ?? "-"} |{" "}
                      {invoice.rollNumber}
                    </td>
                    <td className="py-1 font-semibold">Payment ID:</td>
                    <td>{splitText(invoice?.paymentID ?? "-", "/", 1)}</td>
                  </tr>
                  <tr className="border-b border-gray-300">
                    <td className="py-1 font-semibold">Current Address:</td>
                    <td>
                      {splitText(invoice?.address, " ", 3)?.toUpperCase() ??
                        "-"}
                    </td>
                    <td className="py-1 font-semibold">Payment Date:</td>
                    <td>{formatDate(invoice.date)}</td>
                  </tr>
                  <tr className="border-b border-gray-300">
                    <td className="py-1 font-semibold">Course | Start Date:</td>
                    <td>
                      {" "}
                      {invoice?.course?.toUpperCase() ?? "-"} |{" "}
                      {USER_BATCH &&
                        new Date(
                          USER_BATCH?.startDate ?? new Date(),
                        )?.toDateString()}{" "}
                    </td>

                    <td className="py-1 font-semibold"> Batch Details</td>
                    <td>
                      {USER_BATCH && USER_BATCH?.timing?.toUpperCase()} |{" "}
                      {USER_BATCH && USER_BATCH?.medium?.toUpperCase()}{" "}
                    </td>
                  </tr>
                  {/* <tr className="border-b border-gray-300">
                    <td className="py-1 font-semibold">Batch:</td>
                    <td></td>
                  </tr> */}
                </tbody>
              </table>
            </div>

            {/* Product Table */}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] border border-gray-300 text-sm">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="border px-1 py-1 text-left">Description</th>
                    <th className="border px-1 py-1">HSN/SAC</th>
                    <th className="border px-1 py-1">Taxable Value (₹)</th>
                    <th className="border px-1 py-1">CGST (9%)</th>
                    <th className="border px-1 py-1">SGST (9%)</th>
                    <th className="border px-1 py-1">IGST (0%)</th>
                    <th className="border px-1 py-1">Amount (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border px-1 py-1">
                      {invoice.desc
                        ? invoice.desc
                        : "Admission Confirmation"}{" "}
                    </td>
                    <td className="border px-1 py-1 text-center">999293</td>
                    <td className="border px-1 py-1 text-center">
                      {invoice.GST.TAXABLE_VALUE.toFixed(2)}
                    </td>
                    <td className="border px-1 py-1 text-center">
                      {invoice.GST.CGST.toFixed(2)}
                    </td>
                    <td className="border px-1 py-1 text-center">
                      {invoice.GST.SGST.toFixed(2)}
                    </td>
                    <td className="border px-1 py-1 text-center">
                      {invoice?.GST?.IGST?.toFixed(2) ?? "-"}
                    </td>
                    <td className="border px-1 py-1 text-center">
                      ₹ {Number(invoice.amount).toFixed(2)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Totals */}
            <div className="mt-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 sm:gap-3">
              <p className="text-sm">
                Certified that the particulars given above are true and correct.{" "}
                <br />
                {/* <span className="mb-1 border-b border-black/70">
                  <b> Description:</b> Fees Installment Submission
                </span> */}
                <div className="flex flex-col flex-wrap gap-2">
                  <p>
                    Final Fees: <b>{selectedStudent?.finalFees}</b>
                  </p>
                  <p>
                    Paid Amount: <b>{selectedStudent?.paidAmount}</b>
                  </p>
                  <p>
                    Remaining Amount:{" "}
                    <b>
                      {selectedStudent?.pendingAmount}{" "}
                      {selectedStudent?.pendingAmount === 0
                        ? "(Fully Paid)"
                        : ""}
                    </b>
                  </p>
                  {!isCwNts && (
                    <p>
                      Next Due Date:{" "}
                      <b>
                        {/* {selectedStudent?.pendingAmount}{" "} */}
                        {selectedStudent?.pendingAmount === 0
                          ? "-"
                          : new Date(
                              selectedStudent?.installments?.second?.dueDate ??
                                "",
                            ).toLocaleDateString(undefined, {
                              weekday: "long",
                              year: "numeric",
                              month: "long",
                              day: "numeric",
                            })}
                      </b>
                    </p>
                  )}
                </div>
              </p>

              <div className="flex flex-col sm:flex-row items-center border border-gray-300 rounded-md w-fit sm:w-auto px-4">
                <div className="p-2 border-b sm:border-b-0 sm:border-r border-gray-300 font-bold text-center w-full sm:w-auto text-sm">
                  Mode of Payment:
                  <div className="font-normal">{invoice.mode} </div>
                </div>

                <table className="text-sm border-collapse w-full sm:w-auto">
                  <tbody>
                    <tr>
                      <td className="font-semibold py-0.5 px-1 text-left">
                        Total Before Tax:
                      </td>
                      <td>₹ {invoice.GST.TAXABLE_VALUE}</td>
                    </tr>
                    <tr>
                      <td className="font-semibold py-0.5 px-1 text-left">
                        Add: CGST -
                      </td>
                      <td>₹ {invoice?.GST?.CGST ?? "-"}</td>
                    </tr>
                    <tr>
                      <td className="font-semibold py-0.5 px-1 text-left">
                        Add: SGST -
                      </td>
                      <td>₹ {invoice?.GST?.SGST ?? "-"}</td>
                    </tr>
                    <tr>
                      <td className="font-semibold py-0.5 px-1 text-left">
                        Add: IGST -
                      </td>
                      <td>₹ {invoice?.GST?.IGST ?? "-"}</td>
                    </tr>
                    <tr>
                      <td className="font-semibold py-0.5 px-1 text-left">
                        Total GST -
                      </td>
                      <td>
                        ₹{" "}
                        {Number(
                          (invoice.GST.CGST + invoice.GST.SGST).toFixed(2),
                        ) === 0
                          ? invoice?.GST?.IGST?.toFixed(2)
                          : (invoice.GST.CGST + invoice.GST.SGST).toFixed(2)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {!isCwNts && (
              <div>
                <span className="font-bold">Previous Submissions</span>
                <div className="overflow-hidden rounded-lg border border-gray-200">
                  <table className="w-full border-collapse">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-2 py-1 text-sm font-semibold text-left text-gray-600">
                          Date
                        </th>
                        <th className="px-2 py-1 text-sm font-semibold text-right text-gray-600">
                          Amount
                        </th>
                        <th className="px-2 py-1 text-sm font-semibold text-right text-gray-600">
                          Receipt No.
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-100">
                      {latestThreeSubs?.map((sub: any, index: number) => {
                        if (sub?.amount != 0) {
                          return (
                            <tr
                              key={index}
                              className="hover:bg-gray-50 transition-colors"
                            >
                              <td className="px-2 py-1 text-sm text-gray-700">
                                {formatDateString(sub?.dateOfReceipt)}
                              </td>

                              <td className="px-2 py-1 text-sm text-right font-medium text-black">
                                ₹ {sub?.amount}
                              </td>

                              <td className="px-2 py-1 text-sm text-right text-gray-700">
                                {sub?.receiptNumber}
                              </td>
                            </tr>
                          );
                        }
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            <div className="mt-2">
              <div className="grid grid-cols-2 gap-4 items-center justify-between">
                <div className="border-t border-gray-300 my-4 flex justify-center items-center py-4 px-2 bg-brand-d text-white text-xl font-semibold">
                  <p>Total Amount After Tax:</p>
                  <p>₹ {invoice.amount}</p>
                </div>
                {/* barcode here */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                  }}
                >
                  <svg
                    // id={`modal-barcode-svg-${selectedRequest?.student?.rollNo}`}
                    ref={barcodeRef}
                    style={{
                      width: "250px",
                      height: "100px",
                      margin: "0 auto",
                    }}
                  />
                </div>
              </div>
              <p className="mt-4 text-gray-500 text-center">
                This is a computer-generated receipt and does not require a
                signature.
              </p>
            </div>

            <div className="flex flex-row items-center justify-center gap-2 w-full">
              <Scissors size={16} color="black" />
              <div className="h-[2px] w-full border-2 border-white  border-dashed text-gray-600 bg-black "></div>
              <Scissors size={16} color="black" />
            </div>

            {/* Footer + ID Card — side-by-side when cw-nts + fully paid */}
            {isCwNts && isFullyPaid && selectedStudent ? (
              (() => {
                // Portrait orientation: 5.5cm W × 7.5cm H at 96dpi
                const CARD_W_PX = 341; // 7.5 cm (≈ 38 px larger than previous)
                const CARD_H_PX = 426; // 9.5 cm (≈ 38 px larger than previous)
                const ORIG_W = 550;
                const ORIG_H = 660;
                // Scale to fit portrait box — no rotation needed
                const scale = Math.min(CARD_W_PX / ORIG_W, CARD_H_PX / ORIG_H);
                // scale = min(208/500, 283/560) = min(0.416, 0.505) = 0.416
                // result: 208px × 233px — fits perfectly within 208×283
                return (
                  <div className="mt-3 flex flex-row items-start justify-between gap-2 relative">
                    {/* Cut label */}
                    <div className="flex flex-col">
                      <span
                        style={{
                          fontSize: "9px",
                          color: "#6b7280",
                          fontWeight: 600,
                          letterSpacing: "0.1em",
                          textTransform: "uppercase",
                          lineHeight: 1,
                          textAlign: "center",
                        }}
                      >
                        ✂ cut here ✂
                      </span>
                      {/* LEFT — vertical ID card with dashed cut border */}
                      <div
                        style={{
                          border: "2px dashed #9ca3af",
                          padding: "4px",
                          display: "inline-flex",
                          flexDirection: "column",
                          alignItems: "center",
                          gap: "2px",
                          flexShrink: 0,
                        }}
                      >
                        {/* Portrait card clipping container */}
                        <div
                          style={{
                            width: `${CARD_W_PX}px`,
                            height: `${CARD_H_PX}px`,
                            overflow: "hidden",
                            position: "relative",
                          }}
                        >
                          {/* Scale down from top-left — no rotation */}
                          <div
                            style={{
                              width: `${ORIG_W}px`,
                              height: `${ORIG_H}px`,
                              position: "absolute",
                              top: 0,
                              left: 0,
                              transformOrigin: "top left",
                              transform: `scale(${scale})`,
                            }}
                          >
                            <IDCardComponent
                              selectedRequest={
                                {
                                  finalFees: selectedStudent.finalFees,
                                  paidAmount: selectedStudent.paidAmount,
                                  pendingAmount: selectedStudent.pendingAmount,
                                  status: 0,
                                  student: {
                                    _id: "",
                                    formNumber: 0,
                                    name:
                                      selectedStudent.studentName ||
                                      invoice.name ||
                                      "N/A",
                                    class: "",
                                    mobileNumber: "",
                                    course: invoice.course || "cw-nts",
                                    sessionYear: "2026",
                                    createdAt: "",
                                    feesStatus: "",
                                    rollNo: Number(invoice.rollNumber),
                                    batch: invoice.batch,
                                    rollNoPrefix:
                                      extraStudentDetails?.rollNoPrefix,
                                    image: extraStudentDetails?.image,
                                    medium: extraStudentDetails?.medium,
                                    gender: extraStudentDetails?.gender,
                                    examCenter: {
                                      address:
                                        extraStudentDetails?.examCenter
                                          ?.address || "",
                                      city:
                                        extraStudentDetails?.examCenter?.city ||
                                        "",
                                    },
                                  },
                                } as IDCardsInterface
                              }
                              CARD_WIDTH={ORIG_W}
                              CARD_HEIGHT={ORIG_H}
                              course="cw-nts"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* RIGHT — footer text + App Download QR */}
                    <div className="flex flex-col items-center self-start content-normal align-start justify-center text-center text-gray-600 text-xs leading-tight gap-2 flex-1 ">
                      <div className="flex  gap-8 flex-col">
                        <div className="flex flex-col items-center">
                          <img
                            src="https://sina2s3.appextech.net/d3f12d05926147a984a0b6ef18015eff:kotacareer/uploads/1784537613699-1784537613699-Screenshot%202026-07-20%20142302.png"
                            alt="App Download Link"
                            style={{ maxWidth: "110px" }}
                          />
                          <span className="text-xs mt-1 font-semibold">
                            App Download
                          </span>
                        </div>
                        <div className="text-lg">
                          <b>Scan QR Code To Download Mobile APP</b>
                          <ul className="list-disc text-md">
                            <li className="text-md">
                              For Students: Login With Roll Number
                            </li>
                            <li className="text-md">
                              For Parents: Login With Mobile Number
                            </li>
                          </ul>
                        </div>
                        {/* <div className="flex flex-col items-center">
                          <img
                            src="https://sina2s3.appextech.net/d3f12d05926147a984a0b6ef18015eff:kotacareer/uploads/1784538886562-1784538886562-Screenshot%202026-07-20%20144429.png"
                            alt="Refund Policy QR"
                            style={{ maxWidth: "120px" }}
                          />
                          <span className="text-xs mt-1 font-semibold">
                            Refund Policy
                          </span>
                        </div> */}
                      </div>
                    </div>
                  </div>
                );
              })()
            ) : (
              <>
                {/* Footer — normal layout */}
                <div className="mt-2 pb-2 text-center text-gray-600 text-sm leading-tight flex flex-col items-center">
                  {/* <div>
                    This is a computer-generated receipt and does not require a
                    signature. <br />
                  </div> */}
                  <div className="mt-2 flex flex-row justify-end items-end gap-8">
                    <div className="flex flex-col items-center">
                      <img
                        src="https://sina2s3.appextech.net/d3f12d05926147a984a0b6ef18015eff:kotacareer/uploads/1784537613699-1784537613699-Screenshot%202026-07-20%20142302.png"
                        alt="App Download Link"
                        style={{ maxWidth: "120px" }}
                      />
                      <span className="text-xs mt-1 font-semibold">
                        App Download
                      </span>
                    </div>
                    {/* Hide Refund Policy QR when cw-nts */}
                    {!isCwNts && (
                      <div className="flex flex-col items-center">
                        <img
                          src="https://sina2s3.appextech.net/d3f12d05926147a984a0b6ef18015eff:kotacareer/uploads/1784538886562-1784538886562-Screenshot%202026-07-20%20144429.png"
                          alt="Refund Policy QR"
                          style={{ maxWidth: "120px" }}
                        />
                        <span className="text-xs mt-1 font-semibold">
                          Refund Policy
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* ID Card for CW-NTS (not fully paid) — stacked below with cut line */}
                {/* {isCwNts && selectedStudent && (
                  <>
                    <div className="flex items-center gap-1 my-2">
                      <span className="text-gray-500 select-none text-base">✂</span>
                      <div className="flex-1 border-t-2 border-dashed border-gray-400" />
                      <span className="text-gray-500 text-xs font-semibold tracking-widest uppercase select-none px-1">
                        cut here
                      </span>
                      <div className="flex-1 border-t-2 border-dashed border-gray-400" />
                      <span className="text-gray-500 select-none text-base">✂</span>
                    </div>
                    <div className="flex justify-center">
                      <div
                        style={{
                          width: "454px",
                          height: "508px",
                          overflow: "hidden",
                          position: "relative",
                        }}
                      >
                        <div
                          style={{
                            width: "500px",
                            height: "560px",
                            position: "absolute",
                            top: 0,
                            left: 0,
                            transformOrigin: "top left",
                            transform: "scale(0.908)",
                          }}
                        >
                          <IDCardComponent
                            selectedRequest={
                              {
                                finalFees: selectedStudent.finalFees,
                                paidAmount: selectedStudent.paidAmount,
                                pendingAmount: selectedStudent.pendingAmount,
                                status: 0,
                                student: {
                                  _id: "",
                                  formNumber: 0,
                                  name:
                                    selectedStudent.studentName ||
                                    invoice.name ||
                                    "N/A",
                                  class: "",
                                  mobileNumber: "",
                                  course: invoice.course || "cw-nts",
                                  sessionYear: selectedStudent?.sessionYear,
                                  createdAt: "",
                                  feesStatus: "",
                                  rollNo: Number(invoice.rollNumber),
                                  batch: invoice.batch,
                                  rollNoPrefix: extraStudentDetails?.rollNoPrefix,
                                  image: extraStudentDetails?.image,
                                  medium: extraStudentDetails?.medium,
                                  gender: extraStudentDetails?.gender,
                                  examCenter: {
                                    address:
                                      extraStudentDetails?.examCenter?.address || "",
                                    city:
                                      extraStudentDetails?.examCenter?.city || "",
                                  },
                                },
                              } as IDCardsInterface
                            }
                            CARD_WIDTH={500}
                            CARD_HEIGHT={560}
                            course="cw-nts"
                          />
                        </div>
                      </div>
                    </div>
                  </>
                )} */}
              </>
            )}
          </div>

          {/* Print Button */}
          <div className="no-print fixed bottom-4 flex items-center justify-center w-full">
            <Button
              color="success"
              variant="flat"
              onPress={() => handlePrint()}
            >
              Print / Save
            </Button>
          </div>
        </div>
      </div>
    </>
  );
};

export default InstallmentInvoice;
