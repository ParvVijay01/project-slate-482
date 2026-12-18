const express = require("express");
const fs = require("fs");
const path = require("path");
const createReport = require("docx-templates").default;
const docxToPdf = require("docx-pdf");
const { slowLimiter } = require("../config/ratelimiters");

const router = express.Router();

router.post("/generate-invoice", slowLimiter, async (req, res) => {
  try {
    const { formData, printable } = req.body;

    // 1️⃣ Correct template path (your file is here)
    const templatePath = path.join(__dirname, "../invoice_template.docx");

    if (!fs.existsSync(templatePath)) {
      console.log("TEMPLATE NOT FOUND AT:", templatePath);
      return res.status(500).send("Template missing");
    }

    // Load template
    const template = fs.readFileSync(templatePath);

    // 2️⃣ Fill DOCX
    const filledBuffer = await createReport({
      template,
      data: {
        name: formData.name,
        invoiceNo: printable.receipt,
        payId: printable.payId,
        date: printable.date,
        address: formData.currentAddress,
        state: formData.state || "Rajasthan",
        course: formData.course,
        taxable: printable.taxable,
        cgst: printable.cgst,
        sgst: printable.sgst,
        gst: printable.gst,
        method: printable.method,
        amount: printable.amount,
      },
    });

    // 3️⃣ Create /temp/ folder
    const tempFolder = path.join(__dirname, "../../temp");
    if (!fs.existsSync(tempFolder)) fs.mkdirSync(tempFolder);

    // temp filenames
    const tempDocx = path.join(tempFolder, `invoice_${Date.now()}.docx`);
    const tempPdf = path.join(tempFolder, `invoice_${Date.now()}.pdf`);

    // Write temp DOCX
    fs.writeFileSync(tempDocx, filledBuffer);

    // 4️⃣ Convert DOCX → PDF
    await new Promise((resolve, reject) => {
      docxToPdf(tempDocx, tempPdf, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    // 5️⃣ Read PDF
    const pdfBuffer = fs.readFileSync(tempPdf);

    // 6️⃣ Delete temp
    try {
      fs.unlinkSync(tempDocx);
    } catch {}
    try {
      fs.unlinkSync(tempPdf);
    } catch {}

    // 7️⃣ Send PDF
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", "inline; filename=invoice.pdf");
    res.send(pdfBuffer);
  } catch (err) {
    console.error("PDF generation error:", err);
    res.status(500).send("Failed to generate invoice");
  }
});

module.exports = router;
