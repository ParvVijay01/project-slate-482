import { IAdmissionRequests } from "@/types/payment";
import jsPDF from "jspdf";
import { Printable } from "./AdmissionForm";

// Utility: Convert image URL to Base64
// Utility: Convert image URL to Base64 (Optimized + Compressed)
const loadImageAsBase64 = async (url: string): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";

    // Fallback URL
    const FALLBACK = "https://placehold.co/500x500?text=No+Image";

    img.src = url;

    // If image fails --> load placeholder
    img.onerror = () => {
      img.src = FALLBACK;
    };

    img.onload = () => {
      const MAX_WIDTH = 600;
      const scale = Math.min(1, MAX_WIDTH / img.width);

      const canvas = document.createElement("canvas");
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;

      const ctx = canvas.getContext("2d")!;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      // Detect transparency
      const temp = document.createElement("canvas");
      temp.width = img.width;
      temp.height = img.height;

      const tctx = temp.getContext("2d")!;
      tctx.drawImage(img, 0, 0);

      const pixels = tctx.getImageData(0, 0, img.width, img.height).data;

      let transparent = false;
      for (let i = 3; i < pixels.length; i += 4) {
        if (pixels[i] < 255) {
          transparent = true;
          break;
        }
      }

      const base64 = transparent
        ? canvas.toDataURL("image/png")
        : canvas.toDataURL("image/jpeg", 0.72);

      resolve(base64);
    };
  });
};

export const generateFormPDF = async (
  data: IAdmissionRequests,
  printable: Printable | null,
  session: string,
) => {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "pt",
    format: "a4",
  });

  const marginLeft = 50;
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 60;

  // === LOGO & HEADER TEXT ===
  try {
    const logoBase64 = await loadImageAsBase64("/logo-placeholder-wide.png");
    const logoSize = 40; // square logo
    doc.addImage(logoBase64, "PNG", marginLeft, 30, 70, logoSize);
  } catch (err) {
    console.error("Logo failed to load:", err);
  }

  // Top-right text
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  const rightTextX = pageWidth - 220;
  // doc.text("CAREERWILL NEET KOTA", rightTextX, 45);
  doc.setFontSize(11);
  doc.text("REGISTRATION FORM DETAILS", rightTextX + 20, 65);

  y = 95; // move below header section

  // === PHOTO BOX ===
  const photoBoxX = pageWidth - 150;
  const photoBoxY = y - 20;
  const photoBoxSize = 90;

  doc.setLineWidth(0.8);
  doc.rect(photoBoxX, photoBoxY, photoBoxSize, photoBoxSize);

  if (data.image?.url) {
    try {
      const base64Image = await loadImageAsBase64(data.image.url);
      doc.addImage(
        base64Image,
        "JPEG",
        photoBoxX + 5,
        photoBoxY + 5,
        photoBoxSize - 10,
        photoBoxSize - 10,
      );
    } catch (err) {
      console.error("Image load failed:", err);
      doc.setFontSize(8);
      doc.text(
        "PASTE STUDENT PHOTO",
        photoBoxX + photoBoxSize / 2,
        photoBoxY + 50,
        {
          align: "center",
        },
      );
    }
  } else {
    doc.setFontSize(8);
    doc.text(
      "PASTE STUDENT PHOTO",
      photoBoxX + photoBoxSize / 2,
      photoBoxY + 50,
      {
        align: "center",
      },
    );
  }

  doc.setFontSize(8);
  doc.text("", photoBoxX + photoBoxSize / 2, photoBoxY + 50, {
    align: "center",
  });

  // === FORM DETAILS ===
  y += 8;
  doc.setFontSize(9.5);
  doc.setFont("helvetica", "bold");
  doc.text(`FORM NUMBER:`, marginLeft, y);
  doc.setFont("helvetica", "normal");
  doc.text(`${printable?.formNumber || "-"}`, marginLeft + 110, y);
  doc.text("ROLL NO ______________", marginLeft + 200, y);
  y += 15;

  doc.setFont("helvetica", "bold");
  doc.text(`RECEIPT NUMBER:`, marginLeft, y);
  doc.setFont("helvetica", "normal");
  doc.text(`${printable?.receipt || "-"}`, marginLeft + 110, y);
  doc.text("Counselor Code ______________", marginLeft + 200, y);
  y += 15;

  doc.setFont("helvetica", "bold");
  doc.text(`SESSION YEAR:`, marginLeft, y);
  doc.setFont("helvetica", "normal");
  doc.text(`${session || "-"}`, marginLeft + 110, y);
  y += 35;

  // === SECTION HELPER ===
  const section = (title: string) => {
    doc.setLineWidth(0.4);
    doc.line(marginLeft, y, pageWidth - marginLeft, y);
    y += 10;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text(title.toUpperCase(), marginLeft, y);
    y += 18;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
  };

  const field = (
    label1: string,
    value1: string | number | null | undefined,
    label2?: string,
    value2?: string | number | null | undefined,
    multiline?: boolean,
  ) => {
    doc.setFont("helvetica", "bold");
    doc.text(`${label1.toUpperCase()}:`, marginLeft, y);

    if (multiline) {
      y += 14;
      doc.setFont("helvetica", "normal");
      const splitText = doc.splitTextToSize(
        String(value1 || "-"),
        pageWidth - marginLeft * 2,
      );
      doc.text(splitText, marginLeft, y);
      y += splitText.length * 12 + 4;
    } else {
      doc.setFont("helvetica", "normal");
      doc.text(`${value1 || "-"}`, marginLeft + 150, y);

      if (label2) {
        doc.setFont("helvetica", "bold");
        doc.text(`${label2.toUpperCase()}:`, marginLeft + 260, y);
        doc.setFont("helvetica", "normal");
        doc.text(`${value2 || "-"}`, marginLeft + 380, y);
      }

      y += 14;
    }
  };

  // === PERSONAL INFORMATION ===
  section("Personal Information");
  field("Name", data.name, "Medium", data.medium);
  field("Class", data.class, "Gender", data.gender);
  field("Date of Birth", data.DOB, "Category", data.category);
  field("Previous School", data.previousSchoolName, "Board", data.board);
  field("T-Shirt Size", data.tShirtSize, "Course", data.course);
  y += 6;

  // === CONTACT INFORMATION ===
  section("Contact Information");
  field("State", data.state, "Mobile Number", data.mobileNumber);
  field("District", data.district, "Email", data.email);
  field("Pin Code", data.pinCode, "Emergency Contact", data.emergencyContact);
  field(
    "Whatsapp Number",
    data.whatsAppNumber,
    "City/Town/Tehsil/Post",
    data.city,
  );
  field("Current Address", data.currentAddress, undefined, undefined);
  field("Permanent Address", data.permanentAddress, undefined, undefined);
  y += 6;

  // === PARENT INFORMATION ===
  section("Parent Information");
  field(
    "Father's Name",
    data.parent?.fatherName,
    "Parent Occupation",
    data.parent?.occupation,
  );
  field(
    "Mother's Name",
    data.parent?.motherName,
    "Parent Contact",
    data.parent?.parentContact,
  );
  field(
    "Parent Email",
    data.parent?.email,
    "Parent Whatsapp",
    data.parent?.parentWhatsapp,
  );

  // === ADDITIONAL INFORMATION ===
  section("");
  field(
    "How Did You Hear About Us",
    data.howDidYouHearAboutUs,
    undefined,
    undefined,
    true,
  );
  y += 0;

  // === FEE DETAILS ===
  section("FEE DETAILS: FOR OFFICE USE ONLY");
  field("Total Fees", "_______________", "Discount", "______________");
  field("Approved By", "_______________", "Final Fees", "______________");
  field(
    "CWSAT Given ",
    "YES ___   NO ___",
    "Marks (only %) ",
    "______________",
  );
  field("Scholarship ", "_______________", undefined, undefined);
  y += 25;

  // === SIGNATURE SECTION ===
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.text("Student Signature:", marginLeft, y);
  doc.text("Parent Signature:", marginLeft + 180, y);
  doc.text("Authorized Sign & Stamp:", marginLeft + 370, y);
  y += 50;

  // === FOOTER TITLE ===
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  // doc.text("CAREERWILL NEET KOTA", pageWidth / 2, y, { align: "center" });
  y += 25;

  // === ADDITIONAL 7 POINTS ===
  doc.setFont("helvetica", "normal");
  doc.setFontSize(4.5);
  section("I hereby affirm and declare that:");
  const points = [
    "• My admission to Careerwill NEET Division is voluntary. False details may lead to admission cancellation without refund.",
    "• I agree to follow all Careerwill rules, policies, and updates, accepting responsibility for any disciplinary action.",
    "• If absent for 30 days without notice, Careerwill may cancel my admission without refund.",
    "• I permit Careerwill to use my name, photo, and results for promotional purposes.",
    "• I authorize Careerwill to contact me via calls, SMS, WhatsApp, email, or app notifications.",
    "• Sharing or recording Careerwill lectures, content, or tests is strictly prohibited and punishable.",
    "• I have read, understood, and accepted the refund policy and all application terms.",
  ];

  points.forEach((point) => {
    doc.text(point, marginLeft, y);
    y += 12;
  });

  // === SAVE AND PRINT ===
  // First save the PDF
  doc.save(`${data.name || "Student"}_FormDetails.pdf`);

  // Then open print dialog with the same PDF content
  setTimeout(() => {
    const pdfBlob = doc.output("blob");
    const pdfUrl = URL.createObjectURL(pdfBlob);

    const printWindow = window.open(pdfUrl, "_blank");
    if (printWindow) {
      printWindow.onload = () => {
        printWindow.print();
      };
    }
  }, 500);
};

// Function for download only (no print dialog)
export const downloadFormPDF = async (
  data: IAdmissionRequests,
  printable: Printable | null,
  session: string,
) => {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "pt",
    format: "a4",
  });

  const marginLeft = 50;
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 60;

  // === LOGO & HEADER TEXT ===
  try {
    const logoBase64 = await loadImageAsBase64("/logo-placeholder-wide.png");
    const logoSize = 40; // square logo
    doc.addImage(logoBase64, "PNG", marginLeft, 30, 70, logoSize);
  } catch (err) {
    console.error("Logo failed to load:", err);
  }

  // Top-right text
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  const rightTextX = pageWidth - 220;
  // doc.text("CAREERWILL NEET KOTA", rightTextX, 45);
  doc.setFontSize(15);
  doc.text("REGISTRATION FORM DETAILS", rightTextX + 20, 65);

  y = 95; // move below header section

  // === PHOTO BOX ===
  const photoBoxX = pageWidth - 150;
  const photoBoxY = y - 20;
  const photoBoxSize = 90;

  doc.setLineWidth(0.8);
  doc.rect(photoBoxX, photoBoxY, photoBoxSize, photoBoxSize);

  if (data.image?.url) {
    try {
      const base64Image = await loadImageAsBase64(data.image.url);
      doc.addImage(
        base64Image,
        "JPEG",
        photoBoxX + 5,
        photoBoxY + 5,
        photoBoxSize - 10,
        photoBoxSize - 10,
      );
    } catch (err) {
      console.error("Image load failed:", err);
      doc.setFontSize(8);
      doc.text(
        "PASTE STUDENT PHOTO",
        photoBoxX + photoBoxSize / 2,
        photoBoxY + 50,
        {
          align: "center",
        },
      );
    }
  } else {
    doc.setFontSize(8);
    doc.text(
      "PASTE STUDENT PHOTO",
      photoBoxX + photoBoxSize / 2,
      photoBoxY + 50,
      {
        align: "center",
      },
    );
  }

  // === FORM DETAILS ===
  y += 8;
  doc.setFontSize(9.5);
  doc.setFont("helvetica", "bold");
  doc.text(`FORM NUMBER:`, marginLeft, y);
  doc.setFont("helvetica", "normal");
  doc.text(`${printable?.formNumber || "-"}`, marginLeft + 110, y);
  doc.text("ROLL NO ______________", marginLeft + 200, y);
  doc.text(
    `Counselor Code ${data.counselorCode || "N/A"}`,
    marginLeft + 200,
    y + 20,
  );
  y += 15;

  doc.setFont("helvetica", "bold");
  doc.text(`RECEIPT NUMBER:`, marginLeft, y);
  doc.setFont("helvetica", "normal");
  doc.text(`${printable?.receipt || "-"}`, marginLeft + 110, y);
  y += 15;

  doc.setFont("helvetica", "bold");
  doc.text(`SESSION YEAR:`, marginLeft, y);
  doc.setFont("helvetica", "normal");
  doc.text(`${session || "-"}`, marginLeft + 110, y);
  y += 35;

  // === SECTION HELPER ===
  const section = (title: string) => {
    doc.setLineWidth(0.4);
    doc.line(marginLeft, y, pageWidth - marginLeft, y);
    y += 10;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text(title.toUpperCase(), marginLeft, y);
    y += 18;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
  };

  const field = (
    label1: string,
    value1: string | number | null | undefined,
    label2?: string,
    value2?: string | number | null | undefined,
    multiline?: boolean,
  ) => {
    doc.setFont("helvetica", "bold");
    doc.text(`${label1.toUpperCase()}:`, marginLeft, y);

    if (multiline) {
      y += 14;
      doc.setFont("helvetica", "normal");
      const splitText = doc.splitTextToSize(
        String(value1 || "-"),
        pageWidth - marginLeft * 2,
      );
      doc.text(splitText, marginLeft, y);
      y += splitText.length * 12 + 4;
    } else {
      doc.setFont("helvetica", "normal");
      doc.text(`${value1 || "-"}`, marginLeft + 150, y);

      if (label2) {
        doc.setFont("helvetica", "bold");
        doc.text(`${label2.toUpperCase()}:`, marginLeft + 260, y);
        doc.setFont("helvetica", "normal");
        doc.text(`${value2 || "-"}`, marginLeft + 380, y);
      }

      y += 14;
    }
  };

  // === PERSONAL INFORMATION ===
  section("Personal Information");
  field("Name", data.name, "Medium", data.medium);
  field("Class", data.class, "Gender", data.gender);
  field("Date of Birth", data.DOB, "Category", data.category);
  field("Previous School", data.previousSchoolName, "Board", data.board);
  field("T-Shirt Size", data.tShirtSize, "Course", data.course);
  y += 6;

  // === CONTACT INFORMATION ===
  section("Contact Information");
  field("State", data.state, "Mobile Number", data.mobileNumber);
  field("District", data.district, "Email", data.email);
  field("Pin Code", data.pinCode, "Emergency Contact", data.emergencyContact);
  field(
    "Whatsapp Number",
    data.whatsAppNumber,
    "City/Town/Tehsil/Post",
    data.city,
  );
  field("Current Address", data.currentAddress, undefined, undefined);
  field("Permanent Address", data.permanentAddress, undefined, undefined);
  y += 6;

  // === PARENT INFORMATION ===
  section("Parent Information");
  field(
    "Father's Name",
    data.parent?.fatherName,
    "Parent Occupation",
    data.parent?.occupation,
  );
  field(
    "Mother's Name",
    data.parent?.motherName,
    "Parent Contact",
    data.parent?.parentContact,
  );
  field(
    "Parent Email",
    data.parent?.email,
    "Parent Whatsapp",
    data.parent?.parentWhatsapp,
  );

  // === ADDITIONAL INFORMATION ===
  section("");
  field(
    "How Did You Hear About Us",
    data.howDidYouHearAboutUs,
    undefined,
    undefined,
    true,
  );

  // === FEE DETAILS ===
  section("FEE DETAILS: FOR OFFICE USE ONLY");
  field("Total Fees", "_______________", "Discount", "______________");
  field("Approved By", "_______________", "Final Fees", "______________");
  field(
    "CWSAT Given ",
    "YES ___   NO ___",
    "Marks (only %) ",
    "______________",
  );
  field("Scholarship ", "_______________", undefined, undefined);
  field("Reg. Amt.", "_______________", "Mode", "______________");
  field("First Installment", "______________", "Mode", "______________");
  field("Second Installment", "_______________", "Mode", "______________");
  field("F.I. Due Date", "____/____/____", "S.I. Due Date", "____/____/____");
  y += 25;

  // === SIGNATURE SECTION ===
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.text("Student Signature:", marginLeft, y);
  doc.text("Parent Signature:", marginLeft + 180, y);
  doc.text("Authorized Sign & Stamp:", marginLeft + 370, y);
  y += 30;

  // === FOOTER TITLE ===
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  // doc.text("CAREERWILL NEET KOTA", pageWidth / 2, y, { align: "center" });
  y += 15;

  // === ADDITIONAL 7 POINTS ===
  doc.setFont("helvetica", "normal");
  doc.setFontSize(4.5);
  section("I hereby affirm and declare that:");
  const points = [
    "• My admission to Careerwill NEET Division is voluntary. False details may lead to admission cancellation without refund.",
    "• I agree to follow all Careerwill rules, policies, and updates, accepting responsibility for any disciplinary action.",
    "• If absent for 30 days without notice, Careerwill may cancel my admission without refund.",
    "• I permit Careerwill to use my name, photo, and results for promotional purposes.",
    "• I authorize Careerwill to contact me via calls, SMS, WhatsApp, email, or app notifications.",
    "• Sharing or recording Careerwill lectures, content, or tests is strictly prohibited and punishable.",
    "• I have read, understood, and accepted the refund policy and all application terms.",
  ];

  points.forEach((point) => {
    doc.text(point, marginLeft, y);
    y += 12;
  });

  // === DOWNLOAD ONLY (NO PRINT DIALOG) ===
  doc.save(`${data.name || "Student"}_FormDetails.pdf`);
};

// Function for print only (without download)
export const printFormPDF = async (
  data: IAdmissionRequests,
  printable: Printable | null,
  session: string,
) => {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "pt",
    format: "a4",
  });

  const marginLeft = 50;
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 60;

  // === LOGO & HEADER TEXT ===
  try {
    const logoBase64 = await loadImageAsBase64("/logo-placeholder-wide.png");
    const logoSize = 50; // square logo
    doc.addImage(logoBase64, "PNG", marginLeft, 30, 140, logoSize);
  } catch (err) {
    console.error("Logo failed to load:", err);
  }

  // Top-right text
  doc.setFont("helvetica", "bold");
  // doc.setFontSize(13);
  // const rightTextX = pageWidth - 220;
  // doc.text("CAREERWILL NEET KOTA", 200, 45);
  doc.setFontSize(16);
  doc.text("REGISTRATION FORM DETAILS", 200, 50);

  doc.setFont("helvetica", "normal");
  doc.text("____________________________", 200, 52);

  y = 95; // move below header section

  // === PHOTO BOX ===
  const photoBoxX = pageWidth - 150;
  const photoBoxY = y - 20;
  const photoBoxSize = 90;

  doc.setLineWidth(0.8);
  doc.rect(photoBoxX, photoBoxY, photoBoxSize, photoBoxSize);

  if (data.image?.url) {
    try {
      const base64Image = await loadImageAsBase64(data.image.url);
      doc.addImage(
        base64Image,
        "JPEG",
        photoBoxX + 5,
        photoBoxY + 5,
        photoBoxSize - 10,
        photoBoxSize - 10,
      );
    } catch (err) {
      console.error("Image load failed:", err);
      doc.setFontSize(8);
      doc.text(
        "PASTE STUDENT PHOTO",
        photoBoxX + photoBoxSize / 2,
        photoBoxY + 50,
        {
          align: "center",
        },
      );
    }
  } else {
    doc.setFontSize(8);
    doc.text(
      "PASTE STUDENT PHOTO",
      photoBoxX + photoBoxSize / 2,
      photoBoxY + 50,
      {
        align: "center",
      },
    );
  }

  // === FORM DETAILS ===
  y += 8;
  doc.setFontSize(9.5);
  doc.setFont("helvetica", "bold");
  doc.text(`FORM NUMBER:`, marginLeft, y);
  doc.setFont("helvetica", "normal");
  doc.text(`${printable?.formNumber || "-"}`, marginLeft + 110, y);
  doc.setFont("helvetica", "bold");
  doc.text("ROLL NO ______________", marginLeft + 200, y);
  doc.text(
    `Counselor Code ${data.counselorCode || "-"}`,
    marginLeft + 200,
    y + 15,
  );
  y += 15;

  doc.setFont("helvetica", "bold");
  doc.text(`RECEIPT NUMBER:`, marginLeft, y);
  doc.setFont("helvetica", "normal");
  doc.text(`${printable?.receipt || "-"}`, marginLeft + 110, y);

  doc.setFont("helvetica", "bold");
  doc.text("PHASE", marginLeft + 200, y + 15);
  doc.setFont("helvetica", "normal");
  doc.text(`_________________`, marginLeft + 250, y + 15);

  y += 15;

  doc.setFont("helvetica", "bold");
  doc.text(`SESSION YEAR:`, marginLeft, y);
  doc.setFont("helvetica", "normal");
  doc.text(`${session || "-"}`, marginLeft + 110, y);
  y += 15;

  //  doc.setFont("Class", data.class?.toUpperCase(), "Gender", data.gender);
  doc.setFont("helvetica", "bold");
  doc.text("CLASS", marginLeft, y);
  doc.setFont("helvetica", "normal");
  doc.text(`${data.class?.toUpperCase()}`, marginLeft + 110, y);
  // y += 15;

  doc.setFont("helvetica", "bold");
  doc.text("COURSE", marginLeft + 200, y);
  doc.setFont("helvetica", "normal");
  doc.text(`${data?.course?.toUpperCase() || "-"}`, marginLeft + 250, y);
  y += 20;

  // === SECTION HELPER ===
  const section = (title: string) => {
    doc.setLineWidth(0.4);
    doc.line(marginLeft, y, pageWidth - marginLeft, y);
    y += 10;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text(title.toUpperCase(), marginLeft, y);
    y += 18;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
  };

  const field = (
    label1: string,
    value1: string | number | null | undefined,
    label2?: string,
    value2?: string | number | null | undefined,
    multiline?: boolean,
  ) => {
    doc.setFont("helvetica", "bold");
    doc.text(`${label1.toUpperCase()}:`, marginLeft, y);

    if (multiline) {
      y += 14;
      doc.setFont("helvetica", "normal");
      const splitText = doc.splitTextToSize(
        String(value1 || "-"),
        pageWidth - marginLeft * 2,
      );
      doc.text(splitText, marginLeft, y);
      y += splitText.length * 12 + 4;
    } else {
      doc.setFont("helvetica", "normal");
      // doc.setFontSize(9);
      if (String(value1).length > 25) {
        // const splitText = doc.splitTextToSize(String(value1 || "-"), 120);
        doc.setFontSize(7);
        doc.text(`${value1 || "-"}`, marginLeft + 120, y);
        doc.setFontSize(9);
      } else {
        doc.text(`${value1 || "-"}`, marginLeft + 120, y);
      }

      if (label2) {
        doc.setFont("helvetica", "bold");
        // doc.setFontSize(9);
        doc.text(`${label2.toUpperCase()}:`, marginLeft + 260, y);
        doc.setFont("helvetica", "normal");
        if (String(value2).length > 25) {
          doc.setFontSize(7);
          const splitText = doc.splitTextToSize(String(value2 || "-"), 120);
          doc.text(splitText, marginLeft + 380, y);
          doc.setFontSize(9);
        } else {
          doc.text(`${value2 || "-"}`, marginLeft + 380, y);
        }
      }

      y += 14;
    }
  };

  // === PERSONAL INFORMATION ===
  section("Personal Information");
  field(
    "Name",
    data?.name.toUpperCase(),
    "Category",
    data?.category?.toUpperCase(),
  );
  // field(
  //   "Name",
  //   data?.name.toUpperCase(),
  //   "Medium",
  //   data?.medium?.toUpperCase(),
  // );
  field(
    "Medium",
    data.medium?.toUpperCase(),
    "Date of Birth",
    new Date(data?.DOB ?? "").toDateString(),
  );
  // field(
  //   "Date of Birth",
  //   new Date(data?.DOB ?? "").toLocaleDateString("en-GB", {
  //     timeZone: "Asia/Kolkata",
  //   }),
  //   "Category",
  //   data?.category?.toUpperCase(),
  // );
  field(
    "Previous School",
    data?.previousSchoolName?.toUpperCase(),
    "Board",
    data.board,
  );
  field(
    "Gender",
    data?.gender?.toUpperCase(),
    "T-Shirt Size",
    data?.tShirtSize?.toUpperCase(),
  );
  y += 6;

  // === CONTACT INFORMATION ===
  section("Contact Information");
  doc.setFont("helvetica", "bold");
  doc.text(`CURRENT ADDRESS:`, marginLeft, y);
  doc.setFont("helvetica", "normal");
  doc.text(
    `${data?.currentAddress?.toUpperCase() ?? "-"}`,
    marginLeft + 120,
    y,
  );
  y += 15;

  field(
    "City/Town/Tehsil/Post",
    data.city?.toUpperCase(),
    "District",
    data?.district,
  );
  field("Pin Code", data.pinCode, "State", data?.state);

  field(
    "Mobile Number",
    data.mobileNumber,
    "Whatsapp Number",
    data.whatsAppNumber,
  );
  field("Email", data?.email, "Emergency Contact", data.emergencyContact);
  // field("Pin Code", data.pinCode, "Emergency Contact", data.emergencyContact);
  // field(
  //   "Whatsapp Number",
  //   data.whatsAppNumber,
  //   "City/Town/Tehsil/Post",
  //   data.city?.toUpperCase(),
  // );
  // field(
  //   "Current Address",
  //   data?.currentAddress?.toUpperCase(),
  //   undefined,
  //   undefined,
  // );
  // field(
  //   "Permanent Address",
  //   data?.permanentAddress?.toUpperCase(),
  //   undefined,
  //   undefined,
  // );

  doc.setFont("helvetica", "bold");
  doc.text(`PERMANENT ADDRESS:`, marginLeft, y);
  doc.setFont("helvetica", "normal");
  doc.text(
    `${data?.permanentAddress?.toUpperCase() ?? "-"}`,
    marginLeft + 120,
    y,
  );
  // y += 15;
  y += 6;

  // === PARENT INFORMATION ===
  section("Parent Information");
  field(
    "Father's Name",
    data.parent?.fatherName?.toUpperCase(),
    "Occupation",
    data.parent?.occupation,
  );
  field(
    "Mother's Name",
    data.parent?.motherName?.toUpperCase(),
    "Contact No.",
    data.parent?.parentContact,
  );
  field(
    "Email",
    data.parent?.email,
    "Whatsapp No",
    data.parent?.parentWhatsapp,
  );

  // === ADDITIONAL INFORMATION ===
  section("");
  field(
    "How Did You Came To Know About Us ",
    undefined,
    undefined,
    data.howDidYouHearAboutUs,
  );

  // === FEE DETAILS ===
  section("FEE DETAILS: FOR OFFICE USE ONLY");
  field("Total Fees", "1,20,000 /-", "Discount", "______________");
  field(
    "CWSAT Given ",
    "YES ___   NO ___",
    "Marks (only %) ",
    "______________",
  );
  field("Scholarship ", "_______________", "Extra Discount", "______________");
  field("Final Fees", "_______________", "Approved By", "______________");
  y += 2;
  doc.setFont("helvetica", "bold");
  doc.text(`REMARK:`, marginLeft, y);
  doc.setFont("helvetica", "normal");
  doc.text(
    `__________________________________________________________________`,
    marginLeft + 120,
    y,
  );
  y += 15;
  field(
    "Registration Amt.",
    "_______________",
    "Payment Mode",
    "______________",
  );
  field(
    "1st Installment",
    "______________",
    "1st inst. Date",
    "____/____/____",
  );
  // field("1st inst. Date", "____/____/____", "S.I. Due Date", "____/____/____");
  field(
    "2nd Installment",
    "_______________",
    "2nd inst. Date",
    "____/____/____",
  );
  y += 25;

  // === FOOTER TITLE ===
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("CAREERWILL NEET KOTA - Terms & Conditions", pageWidth / 2, y, {
    align: "center",
  });
  y += 5;

  // === ADDITIONAL 7 POINTS ===
  doc.setFont("helvetica", "normal");
  doc.setFontSize(4.5);
  section("I hereby affirm and declare that:");
  const points = [
    "• My admission to Careerwill NEET Division is voluntary. False details may lead to admission cancellation without refund.",
    "• I agree to follow all Careerwill rules, policies, & updates, and accepting responsibility for disciplinary action if Non-compliance caught.",
    "• If absent for 30 days without notice, Careerwill may cancel my admission without refund.",
    "• I permit Careerwill to use my name, photo, and results for promotional purposes.",
    "• I authorize Careerwill to contact me via calls, SMS, WhatsApp, email, or app notifications.",
    "• Sharing or recording Careerwill lectures, class room pictures & videos, content, or tests is strictly prohibited and punishable.",
    "• I have READ, UNDERSTOOD, and ACCEPTED the REFUND POLICY and its T&C (https://cwneetoffline.com/refund). ",
  ];

  points.forEach((point, index) => {
    if (index >= points.length - 2) {
      // Highlight background
      doc.setFillColor(100, 100, 100);
      doc.setTextColor(255, 255, 255);
      doc.rect(marginLeft - 2, y - 7, pageWidth - marginLeft, 10, "F");
      doc.setFont("helvetica", "bold");
      doc.text(point, marginLeft, y);
      doc.setFont("helvetica", "normal");
    } else {
      doc.text(point, marginLeft, y);
    }
    y += 12;
  });

  // === SIGNATURE SECTION ===
  y += 30;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(0, 0, 0);
  doc.text("Student Signature:", marginLeft, y);
  doc.text("Guardian Signature:", marginLeft + 180, y);
  doc.text("Authorized Signatory:", marginLeft + 370, y);
  y += 30;

  const printingDate = new Date();
  const printingTime = printingDate.toLocaleTimeString("en-IN");
  const fillDate = new Date(data?.createdAt) ?? new Date();
  const filltime = fillDate.toLocaleTimeString("en-IN");

  const formattedDate = printingDate.toDateString();
  const formFilldate = fillDate.toDateString();
  doc.setFontSize(9);
  doc.setTextColor(100, 100, 100);

  doc.text(`Submitted On: ${formFilldate} ${filltime}`, 10, 10, {
    align: "left",
  });

  doc.text(
    `Printed On: ${formattedDate} ${printingTime}`,
    doc.internal.pageSize.getWidth() - 10,
    10,
    { align: "right" },
  );

  // === PRINT ONLY (NO SAVE) ===
  const pdfBlob = doc.output("blob");
  const pdfUrl = URL.createObjectURL(pdfBlob);

  const printWindow = window.open(pdfUrl, "_blank");
  if (printWindow) {
    printWindow.onload = () => {
      printWindow.print();
      // Clean up the URL after printing
      setTimeout(() => {
        URL.revokeObjectURL(pdfUrl);
      }, 1000);
    };
  }
};
