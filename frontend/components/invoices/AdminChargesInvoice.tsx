"use client";

// import { IAdmissionRequests } from "@/types/payment";
import { Button } from "@heroui/react";
// import { Printable } from "./AdmissionForm";
// import Invoice from "../invoice/Invoice";
import { useReactToPrint } from "react-to-print";
import React, { useEffect, useRef } from "react";
import formatDate from "@/components/utils/dateformat";
import { Invoice } from "@/types/payment";
import { FeeRecord } from "../fee";
// import html2pdf from "html2pdf.js";
import toast from "react-hot-toast";
import { sendInvoiceToEmail } from "@/server/sessions";
import { AdminChargeRecord } from "../admin_charges/api";
import { Download } from "lucide-react";

type Props = {
  invoice: AdminChargeRecord;
};

const AdminChargesInvoice: React.FC<Props> = ({ invoice }) => {
  const invoiceRef = useRef<HTMLDivElement>(null);
  const [latestThreeSubs, setLatestThreeSubs] = React.useState<any | null>(
    null,
  );

  console.log(invoice);

  const printRef = useRef<HTMLDivElement>(null);

  // Derived flags for conditional rendering
  const isCwNts = invoice.course?.toLowerCase() === "cw-nts";

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: "Invoice",
    pageStyle: isCwNts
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
    // Open hidden invoice, trigger print dialog immediately
    // console.log(invoice);

    handlePrint();
  };

  const formatStudentName = (name: string) => {
    return name
      .split(" ")
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
      .join(" ");
  };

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

  return (
    <>
      <div className="flex flex-col gap-4 justify-center items-center">
        <Button
          onPress={handleDownload}
          className=" bg-green-200 text-green-900 border border-green-900 hover:bg-green-400 w-fit rounded-sm"
          color="warning"
          variant="ghost"
        >
          <Download className="h-3 w-3" /> Download Invoice #
          {invoice?.payment?.receiptNumber}
        </Button>
        {/* 
        <Button
          onPress={handleSendInvoiceToMail}
          className=" bg-blue-200 text-blue-900 border border-blue-900 ms-3 hover:bg-blue-400 w-fit rounded-sm"
          color="warning"
          variant="ghost"
        >
          Send Invoice to Mail #{invoice.invoiceNo}
        </Button> */}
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
                    <td>{`${formatStudentName(invoice.name)}/${
                      invoice?.rollNo
                    }`}</td>
                    <td className="py-1 font-semibold w-1/4">Invoice No:</td>
                    <td>{invoice?.payment?.receiptNumber}</td>
                  </tr>
                  <tr className="border-b border-gray-300">
                    <td className="py-1 font-semibold">Payment ID:</td>
                    <td>
                      {invoice?.payment?.UTR
                        ? invoice.payment.UTR.length > 15
                          ? invoice.payment.UTR.slice(0, 15) + "..."
                          : invoice.payment.UTR
                        : "-"}
                    </td>
                    <td className="py-1 font-semibold">Payment Date:</td>
                    <td>{invoice?.dateAndTimeIST}</td>
                  </tr>
                  <tr>
                    <td className="py-1 font-semibold">Current Address:</td>
                    <td>
                      {invoice?.address
                        ? invoice.address.length > 20
                          ? invoice.address.slice(0, 20) + "..."
                          : invoice.address
                        : "-"}
                    </td>
                    <td className="py-1 font-semibold">State:</td>
                    <td>Rajasthan</td>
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
                      {"Administrative Charges for "}
                      {invoice?.chargedFor || "N/A"}
                    </td>
                    <td className="border px-1 py-1 text-center">999293</td>
                    <td className="border px-1 py-1 text-center">
                      {invoice?.payment?.GST_INFO?.TAXABLE_VALUE.toFixed(2)}
                    </td>
                    <td className="border px-1 py-1 text-center">
                      {invoice?.payment?.GST_INFO.CGST.toFixed(2)}
                    </td>
                    <td className="border px-1 py-1 text-center">
                      {invoice?.payment?.GST_INFO.SGST.toFixed(2)}
                    </td>
                    <td className="border px-1 py-1 text-center">
                      {invoice?.payment?.GST_INFO?.IGST?.toFixed(2) ?? "-"}
                    </td>
                    <td className="border px-1 py-1 text-center">
                      ₹ {Number(invoice?.payment?.amount).toFixed(2)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="mt-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 sm:gap-3">
              <p className="text-sm">
                Certified that the particulars given above are true and correct.{" "}
                <br />
              </p>

              <div className="flex flex-col sm:flex-row items-center border border-gray-300 rounded-md w-fit sm:w-auto px-4">
                <div className="p-2 border-b sm:border-b-0 sm:border-r border-gray-300 font-bold text-center w-full sm:w-auto text-sm">
                  Mode of Payment:
                  <div className="font-normal">{invoice?.payment?.mode} </div>
                </div>

                <table className="text-sm border-collapse w-full sm:w-auto">
                  <tbody>
                    <tr>
                      <td className="font-semibold py-0.5 px-1 text-left">
                        Total Before Tax:
                      </td>
                      <td>
                        ₹ {invoice?.payment?.GST_INFO?.TAXABLE_VALUE.toFixed(2)}
                      </td>
                    </tr>
                    <tr>
                      <td className="font-semibold py-0.5 px-1 text-left">
                        Add: CGST -
                      </td>
                      <td>
                        ₹ {invoice?.payment?.GST_INFO?.CGST.toFixed(2) ?? "-"}
                      </td>
                    </tr>
                    <tr>
                      <td className="font-semibold py-0.5 px-1 text-left">
                        Add: SGST -
                      </td>
                      <td>
                        ₹ {invoice?.payment?.GST_INFO?.SGST.toFixed(2) ?? "-"}
                      </td>
                    </tr>
                    <tr>
                      <td className="font-semibold py-0.5 px-1 text-left">
                        Add: IGST -
                      </td>
                      <td>
                        ₹ {invoice?.payment?.GST_INFO?.IGST?.toFixed(2) ?? "-"}
                      </td>
                    </tr>
                    <tr>
                      <td className="font-semibold py-0.5 px-1 text-left">
                        Total GST -
                      </td>
                      <td>
                        ₹{" "}
                        {Number(
                          (
                            invoice.payment.GST_INFO.CGST +
                            invoice.payment.GST_INFO.SGST
                          ).toFixed(2),
                        ) === 0
                          ? invoice?.payment?.GST_INFO?.IGST?.toFixed(2)
                          : (
                              invoice.payment.GST_INFO.CGST +
                              invoice.payment.GST_INFO.SGST
                            ).toFixed(2)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="border-t border-gray-300 my-4 flex justify-center items-center py-4 px-2 bg-brand-d text-white text-lg font-semibold">
              <p>Total Amount After Tax:</p>
              <p>₹ {invoice.payment.amount.toFixed(2)}</p>
            </div>

            {/* Footer */}
            <div className="mt-6 pb-2 text-center text-gray-600 text-sm leading-tight flex flex-col items-center">
              <div>
                This is a computer-generated receipt and does not require a
                signature. <br />
              </div>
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
                {/* Hide Refund Policy QR for cw-nts */}
                {/* {!isCwNts && ( */}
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

export default AdminChargesInvoice;
