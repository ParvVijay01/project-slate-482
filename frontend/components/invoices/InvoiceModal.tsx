"use client";

// import { IAdmissionRequests } from "@/types/payment";
import { Button } from "@heroui/react";
// import { Printable } from "./AdmissionForm";
// import Invoice from "../invoice/Invoice";
import { useReactToPrint } from "react-to-print";
import React, { useRef } from "react";
import formatDate from "@/components/utils/dateformat";
import { FeesDetails, Invoice } from "@/types/payment";
import { ConfirmAdmission } from "@/types/ConfirmAdmission";

type Props = {
  feeDetails?: FeesDetails;
  invoice: Invoice;
  desc?: string;
  data?: ConfirmAdmission;
};

const InvoiceModal: React.FC<Props> = ({ invoice, desc, data, feeDetails }) => {
  const invoiceRef = useRef<HTMLDivElement>(null);

  // console.log(invoice);

  const printRef = useRef<HTMLDivElement>(null);

  // Derived flags for conditional rendering
  const isCwNts = invoice.course?.toLowerCase() === "cw-nts";
  const isFullyPaid = feeDetails?.pendingAmount === 0;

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
            height: 297mm;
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
            height: 133.65mm;
            margin: 0;
            padding: 0;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `,
  });

  const handleDownload = () => {
    // Open hidden invoice, trigger print dialog immediately
    handlePrint();
  };

  const formatStudentName = (name: string) => {
    return name
      .split(" ")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
      .join(" ");
  };

  return (
    <>
      <Button
        onPress={handleDownload}
        className=" bg-green-200 text-green-900 border border-green-900 hover:bg-green-400 w-fit rounded-sm"
        color="warning"
        variant="ghost"
      >
        Download Invoice #{invoice.invoiceNo}
      </Button>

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
                    p-4 rounded-lg border-2 border-gray-400 print:border-gray-800 print:border-2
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
                  style={{ height: "150px", width: "220px" }}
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
                    <td>{invoice.invoiceNo?.toUpperCase() ?? "-"}</td>
                  </tr>
                  <tr className="border-b border-gray-300">
                    <td className="py-1 font-semibold">RollNo:</td>
                    <td>{invoice?.rollNumber}</td>
                    <td className="py-1 font-semibold">Payment ID:</td>
                    <td>{invoice.paymentID?.toUpperCase() ?? "-"}</td>
                  </tr>
                  <tr className="border-b border-gray-300">
                    <td className="py-1 font-semibold">Address:</td>
                    <td>{invoice?.address?.toUpperCase() ?? "-"}</td>
                    <td className="py-1 font-semibold">Payment Date:</td>
                    <td>{formatDate(invoice.date)}</td>
                  </tr>
                  <tr className="border-b border-gray-300">
                    <td className="py-1 font-semibold">State:</td>
                    <td>RAJASTHAN</td>

                    <td className="py-1 font-semibold">Batch:</td>
                    <td>
                      {data?.course?.toUpperCase() ?? "-"} |{" "}
                      {invoice?.batch?.toLowerCase()?.startsWith("nts") &&
                      Number(invoice.rollNumber) >= 8097
                        ? "NTS:2.0"
                        : invoice?.batch?.toLowerCase()?.startsWith("nts") &&
                            Number(invoice.rollNumber) < 8097
                          ? "NTS"
                          : (invoice?.batch?.toUpperCase() ?? "-")}
                    </td>
                  </tr>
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
                      {Number(invoice.amount).toFixed(2)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Totals */}
            <div className="mt-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 sm:gap-3">
              <p className="text-sm">
                Certified that the particulars given above <br /> are true and
                correct. <br />
                {/* <span>
                  Description:{" "}
                  {desc
                    ? desc
                    : invoice.desc
                      ? `${invoice.course
                          ?.charAt(0)
                          .toUpperCase()}${invoice.course?.slice(1)}-${
                          invoice.desc
                        }`
                      : "Admission Confirmation"}
                </span> */}
                <div className="flex flex-col flex-wrap gap-2">
                  <p>
                    Final Fees: <b>{feeDetails?.finalFees}</b>
                  </p>
                  <p>
                    Paid Amount: <b>{feeDetails?.paidAmount}</b>
                  </p>
                  <p>
                    Remaining Amount: <b>{feeDetails?.pendingAmount}</b>
                  </p>
                </div>
              </p>

              <div className="flex flex-col sm:flex-row items-center border border-gray-300 rounded-md w-fit sm:w-auto px-4">
                <div className="p-2 border-b sm:border-b-0 sm:border-r border-gray-300 font-bold text-center w-full sm:w-auto text-sm">
                  Mode of Payment:
                  <div className="font-normal">{invoice.mode}</div>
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

            <div className="border-t border-gray-300 my-4 flex justify-center items-center py-4 px-2 bg-brand-d text-white text-xl font-semibold">
              <p>Total Amount After Tax:</p>
              <p>₹ {invoice.amount}</p>
            </div>

            {/* Footer */}
            <div className="mt-6 pb-2 text-center text-gray-600 text-sm leading-tight flex flex-col items-center">
              <div>
                This is a computer-generated receipt and does not require a
                signature. <br />
              </div>
              <div className="mt-2 flex flex-row justify-end gap-8">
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
                {/* Hide Refund Policy QR when cw-nts + fully paid */}
                {/* {!(isCwNts && isFullyPaid) && ( */}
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
                {/* )} */}
              </div>
            </div>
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

export default InvoiceModal;
