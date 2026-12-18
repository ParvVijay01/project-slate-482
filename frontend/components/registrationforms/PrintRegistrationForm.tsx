"use client";

import React, { useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Printer, Download } from "lucide-react";
import { IAdmissionRequests, Printable } from "@/types/payment";
import {
  generateFormPDF,
  printFormPDF,
  downloadFormPDF,
} from "./generateFormPDF";
import toast from "react-hot-toast";

interface PrintRegistrationFormProps {
  isOpen: boolean;
  onClose: () => void;
  formData: IAdmissionRequests | null;
}

const PrintRegistrationForm: React.FC<PrintRegistrationFormProps> = ({
  isOpen,
  onClose,
  formData,
}) => {
  const printRef = useRef<HTMLDivElement>(null);

  const handlePrint = async () => {
    if (!formData) {
      toast.error("No form data available");
      return;
    }

    try {
      toast.loading("Preparing print...", { id: "pdf-print" });

      const printableData: Printable = {
        formNumber: formData.formNumber,
        receipt: "RCP-" + formData.formNumber,
      };

      const sessionYear =
        typeof formData.sessionYear === "object" && formData.sessionYear?.year
          ? formData.sessionYear.year
          : formData.sessionYear || new Date().getFullYear();

      await printFormPDF(formData, printableData, String(sessionYear));

      toast.success("Print dialog opened!", { id: "pdf-print" });
    } catch (error) {
      console.error("Error printing PDF:", error);
      toast.error("Failed to print. Please try again.", { id: "pdf-print" });
    }
  };

  const handleDownloadPDF = async () => {
    if (!formData) {
      toast.error("No form data available");
      return;
    }

    try {
      toast.loading("Downloading PDF...", { id: "pdf-download" });

      const printableData: Printable = {
        formNumber: formData.formNumber,
        receipt: "RCP-" + formData.formNumber,
      };

      const sessionYear =
        typeof formData.sessionYear === "object" && formData.sessionYear?.year
          ? formData.sessionYear.year
          : formData.sessionYear || new Date().getFullYear();

      await downloadFormPDF(formData, printableData, String(sessionYear));

      toast.success("PDF downloaded successfully!", { id: "pdf-download" });
    } catch (error) {
      console.error("Error downloading PDF:", error);
      toast.error("Failed to download PDF. Please try again.", {
        id: "pdf-download",
      });
    }
  };

  const safeRender = (value: any): string => {
    if (value === null || value === undefined) return "-";
    if (typeof value === "object") {
      if (value.year) return String(value.year);
      if (value._id) return String(value._id);
      if (value.name) return String(value.name);
      return "-";
    }
    return String(value);
  };

  const formatDate = (dateString: string): string => {
    if (!dateString) return "-";
    try {
      return new Date(dateString).toLocaleDateString("en-IN");
    } catch {
      return dateString;
    }
  };

  if (!formData) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="no-print">
          <DialogTitle className="flex items-center gap-2">
            <Printer className="h-5 w-5" />
            Print Registration Form - {formData.name}
          </DialogTitle>
        </DialogHeader>

        {/* Action Buttons */}
        <div className="flex gap-3 mb-4 no-print">
          <Button onClick={handlePrint} className="flex items-center gap-2">
            <Printer className="h-4 w-4" />
            Print
          </Button>
          <Button
            onClick={handleDownloadPDF}
            variant="outline"
            className="flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Download
          </Button>
          <Button onClick={onClose} variant="outline">
            Close
          </Button>
        </div>

        {/* Print Content */}
        <div ref={printRef} className="print-container">
          <style jsx>{`
            .print-container {
              width: 210mm;
              min-height: 297mm;
              margin: 0 auto;
              padding: 20mm;
              background: white;
              font-family: Arial, sans-serif;
              font-size: 11px;
              line-height: 1.3;
              color: #000;
              box-sizing: border-box;
            }

            .header {
              text-align: center;
              margin-bottom: 20px;
              position: relative;
            }

            .logo-placeholder {
              width: 60px;
              height: 60px;
              border: 1px solid #ccc;
              position: absolute;
              left: 0;
              top: 0;
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: 8px;
              color: #666;
            }

            .photo-placeholder {
              width: 80px;
              height: 80px;
              border: 2px solid #000;
              position: absolute;
              right: 0;
              top: 0;
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: 10px;
              color: #666;
            }

            .institute-name {
              font-size: 16px;
              font-weight: bold;
              margin-bottom: 5px;
            }

            .form-title {
              font-size: 12px;
              font-weight: bold;
              margin-bottom: 20px;
            }

            .form-info {
              display: flex;
              justify-content: space-between;
              margin-bottom: 20px;
              font-size: 10px;
            }

            .section {
              margin-bottom: 15px;
            }

            .section-title {
              font-size: 12px;
              font-weight: bold;
              margin-bottom: 8px;
              padding-bottom: 2px;
              border-bottom: 1px solid #000;
            }

            .row {
              display: flex;
              margin-bottom: 5px;
              align-items: flex-start;
            }

            .field {
              display: flex;
              margin-right: 20px;
              min-width: 0;
              flex: 1;
            }

            .field-label {
              font-weight: bold;
              margin-right: 5px;
              min-width: 80px;
            }

            .field-value {
              border-bottom: 1px solid #000;
              min-height: 14px;
              flex: 1;
              padding-bottom: 1px;
            }

            .full-width {
              width: 100%;
            }

            .signature-section {
              margin-top: 30px;
              display: flex;
              justify-content: space-between;
            }

            .signature-box {
              text-align: center;
              width: 150px;
            }

            .signature-line {
              border-bottom: 1px solid #000;
              height: 40px;
              margin-bottom: 5px;
            }

            .terms-section {
              margin-top: 20px;
              font-size: 10px;
            }

            .terms-title {
              font-weight: bold;
              margin-bottom: 10px;
              text-align: center;
              border-top: 1px solid #000;
              padding-top: 10px;
            }

            .terms-list {
              list-style: none;
              padding: 0;
            }

            .terms-list li {
              margin-bottom: 3px;
              padding-left: 10px;
              position: relative;
            }

            .terms-list li:before {
              content: "•";
              position: absolute;
              left: 0;
            }

            @media print {
              .print-container {
                width: 100%;
                margin: 0;
                padding: 15mm;
                box-shadow: none;
              }
            }
          `}</style>

          <div className="header">
            <div className="logo-placeholder">LOGO</div>
            <div className="photo-placeholder">PHOTO</div>
            <div style={{ margin: "0 100px" }}>
              <div className="institute-name">CAREERWILL NEET KOTA</div>
              <div className="form-title">REGISTRATION FORM DETAILS</div>
            </div>
          </div>

          <div className="form-info">
            <div>
              <strong>FORM NUMBER:</strong> {safeRender(formData.formNumber)}
            </div>
            <div>
              <strong>ROLL NO:</strong> ______________
            </div>
          </div>

          <div className="form-info">
            <div>
              <strong>SESSION YEAR:</strong> {safeRender(formData.sessionYear)}
            </div>
          </div>

          <div className="section">
            <div className="section-title">PERSONAL INFORMATION</div>

            <div className="row">
              <div className="field">
                <span className="field-label">NAME:</span>
                <span className="field-value">{safeRender(formData.name)}</span>
              </div>
              <div className="field">
                <span className="field-label">MEDIUM:</span>
                <span className="field-value">
                  {safeRender(formData.medium)}
                </span>
              </div>
            </div>

            <div className="row">
              <div className="field">
                <span className="field-label">CLASS:</span>
                <span className="field-value">
                  {safeRender(formData.class)}
                </span>
              </div>
              <div className="field">
                <span className="field-label">GENDER:</span>
                <span className="field-value">
                  {safeRender(formData.gender)}
                </span>
              </div>
            </div>

            <div className="row">
              <div className="field">
                <span className="field-label">DATE OF BIRTH:</span>
                <span className="field-value">
                  {formatDate(formData.DOB || "")}
                </span>
              </div>
              <div className="field">
                <span className="field-label">CATEGORY:</span>
                <span className="field-value">
                  {safeRender(formData.category)}
                </span>
              </div>
            </div>

            <div className="row">
              <div className="field">
                <span className="field-label">PREVIOUS SCHOOL:</span>
                <span className="field-value">
                  {safeRender(formData.previousSchoolName)}
                </span>
              </div>
              <div className="field">
                <span className="field-label">BOARD:</span>
                <span className="field-value">
                  {safeRender(formData.board)}
                </span>
              </div>
            </div>

            <div className="row">
              <div className="field">
                <span className="field-label">T-SHIRT SIZE:</span>
                <span className="field-value">
                  {safeRender(formData.tShirtSize)}
                </span>
              </div>
              <div className="field">
                <span className="field-label">COURSE:</span>
                <span className="field-value">
                  {safeRender(formData.course)}
                </span>
              </div>
            </div>
          </div>

          <div className="section">
            <div className="section-title">CONTACT INFORMATION</div>

            <div className="row">
              <div className="field">
                <span className="field-label">STATE:</span>
                <span className="field-value">
                  {safeRender(formData.state)}
                </span>
              </div>
              <div className="field">
                <span className="field-label">MOBILE NUMBER:</span>
                <span className="field-value">
                  {safeRender(formData.mobileNumber)}
                </span>
              </div>
            </div>

            <div className="row">
              <div className="field">
                <span className="field-label">DISTRICT:</span>
                <span className="field-value">
                  {safeRender(formData.district)}
                </span>
              </div>
              <div className="field">
                <span className="field-label">EMAIL:</span>
                <span className="field-value">
                  {safeRender(formData.email)}
                </span>
              </div>
            </div>

            <div className="row">
              <div className="field">
                <span className="field-label">PIN CODE:</span>
                <span className="field-value">
                  {safeRender(formData.pinCode)}
                </span>
              </div>
              <div className="field">
                <span className="field-label">EMERGENCY CONTACT:</span>
                <span className="field-value">
                  {safeRender(formData.emergencyContact)}
                </span>
              </div>
            </div>

            <div className="row">
              <div className="field">
                <span className="field-label">WHATSAPP NUMBER:</span>
                <span className="field-value">
                  {safeRender(formData.whatsAppNumber)}
                </span>
              </div>
              <div className="field">
                <span className="field-label">CITY/TOWN/TEHSIL/POST:</span>
                <span className="field-value">{safeRender(formData.city)}</span>
              </div>
            </div>

            <div className="row">
              <div className="field full-width">
                <span className="field-label">CURRENT ADDRESS:</span>
                <span className="field-value">
                  {safeRender(formData.currentAddress)}
                </span>
              </div>
            </div>

            <div className="row">
              <div className="field full-width">
                <span className="field-label">PERMANENT ADDRESS:</span>
                <span className="field-value">
                  {safeRender(formData.permanentAddress)}
                </span>
              </div>
            </div>
          </div>

          <div className="section">
            <div className="section-title">PARENT INFORMATION</div>

            <div className="row">
              <div className="field">
                <span className="field-label">FATHER'S NAME:</span>
                <span className="field-value">
                  {safeRender(formData.parent?.fatherName)}
                </span>
              </div>
              <div className="field">
                <span className="field-label">PARENT OCCUPATION:</span>
                <span className="field-value">______________</span>
              </div>
            </div>

            <div className="row">
              <div className="field">
                <span className="field-label">MOTHER'S NAME:</span>
                <span className="field-value">
                  {safeRender(formData.parent?.motherName)}
                </span>
              </div>
              <div className="field">
                <span className="field-label">PARENT CONTACT:</span>
                <span className="field-value">
                  {safeRender(formData.parent?.parentContact)}
                </span>
              </div>
            </div>

            <div className="row">
              <div className="field">
                <span className="field-label">PARENT EMAIL:</span>
                <span className="field-value">______________</span>
              </div>
              <div className="field">
                <span className="field-label">PARENT WHATSAPP:</span>
                <span className="field-value">______________</span>
              </div>
            </div>
          </div>

          <div className="section">
            <div className="field full-width">
              <span className="field-label">HOW DID YOU HEAR ABOUT US:</span>
              <span className="field-value">
                {safeRender(formData.howDidYouHearAboutUs)}
              </span>
            </div>
          </div>

          <div className="section">
            <div className="section-title">
              FEE DETAILS: FOR OFFICE USE ONLY
            </div>

            <div className="row">
              <div className="field">
                <span className="field-label">TOTAL FEES:</span>
                <span className="field-value">_______________</span>
              </div>
              <div className="field">
                <span className="field-label">DISCOUNT:</span>
                <span className="field-value">______________</span>
              </div>
            </div>

            <div className="row">
              <div className="field">
                <span className="field-label">APPROVED BY:</span>
                <span className="field-value">_______________</span>
              </div>
              <div className="field">
                <span className="field-label">FINAL FEES:</span>
                <span className="field-value">______________</span>
              </div>
            </div>

            <div className="row">
              <div className="field">
                <span className="field-label">CWSAT GIVEN:</span>
                <span className="field-value">YES ___ NO ___</span>
              </div>
              <div className="field">
                <span className="field-label">MARKS (ONLY %):</span>
                <span className="field-value">______________</span>
              </div>
            </div>

            <div className="row">
              <div className="field">
                <span className="field-label">SCHOLARSHIP:</span>
                <span className="field-value">_______________</span>
              </div>
            </div>
          </div>

          <div className="signature-section">
            <div className="signature-box">
              <div className="signature-line"></div>
              <div>Student Signature</div>
            </div>
            <div className="signature-box">
              <div className="signature-line"></div>
              <div>Parent Signature</div>
            </div>
            <div className="signature-box">
              <div className="signature-line"></div>
              <div>Authorized Sign & Stamp</div>
            </div>
          </div>

          <div
            style={{
              textAlign: "center",
              margin: "20px 0",
              fontWeight: "bold",
              fontSize: "12px",
            }}
          >
            CAREERWILL NEET KOTA
          </div>

          <div className="terms-section">
            <div className="terms-title">I HEREBY AFFIRM AND DECLARE THAT:</div>
            <ul className="terms-list">
              <li>
                My admission to Careerwill NEET Division is voluntary. False
                details may lead to admission cancellation without refund.
              </li>
              <li>
                I agree to follow all Careerwill rules, policies, and updates,
                accepting responsibility for any disciplinary action.
              </li>
              <li>
                If absent for 30 days without notice, Careerwill may cancel my
                admission without refund.
              </li>
              <li>
                I permit Careerwill to use my name, photo, and results for
                promotional purposes.
              </li>
              <li>
                I authorize Careerwill to contact me via calls, SMS, WhatsApp,
                email, or app notifications.
              </li>
              <li>
                Sharing or recording Careerwill lectures, content, or tests is
                strictly prohibited and punishable.
              </li>
              <li>
                I have read, understood, and accepted the refund policy and all
                application terms.
              </li>
            </ul>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PrintRegistrationForm;
