import * as htmlToImage from "html-to-image";
import { jsPDF } from "jspdf";
import toast from "react-hot-toast";

export const downloadIDCardsPDF = async (
  cardNodes: HTMLElement[],
  filename: string = "idcards.pdf",
  onSuccess?: () => void,
  onError?: (error: any) => void,
) => {
  if (!cardNodes || cardNodes.length === 0) {
    toast.error("No ID cards to download.");
    return;
  }

  const toastId = toast.loading(`Generating PDF (0/${cardNodes.length})...`);

  try {
    // Exact sizing: 90mm width x 120mm height (9cm x 12cm)
    const CARD_WIDTH_MM = 90;
    const CARD_HEIGHT_MM = 120;

    // A4 dimensions: 210mm x 297mm
    // 2 columns (90*2 = 180mm). Remaining width = 210 - 180 = 30mm.
    // 10mm left margin, 10mm gap, 10mm right margin. (10 + 90 + 10 + 90 + 10 = 210)
    const START_X = 0;
    const GAP_X = 5;

    // 2 rows (120*2 = 240mm). Remaining height = 297 - 240 = 57mm.
    // 23.5mm top margin, 10mm gap, 23.5mm bottom margin. (23.5 + 120 + 10 + 120 + 23.5 = 297)
    const START_Y = 0;
    const GAP_Y = 5;

    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
      compress: true,
    });

    let currentCardOnPage = 0;

    for (let i = 0; i < cardNodes.length; i++) {
      const node = cardNodes[i];

      toast.loading(`Generating PDF (${i + 1}/${cardNodes.length})...`, {
        id: toastId,
      });

      // Use JPEG with reduced quality for smaller file size
      const dataUrl = await htmlToImage.toJpeg(node, {
        quality: 0.75, // 75% JPEG quality — good balance of size vs clarity
        pixelRatio: 1.5, // Reduced from 2 → smaller images, less PDF bloat
        backgroundColor: "#ffffff",
        skipAutoScale: true,
      });

      if (currentCardOnPage === 4) {
        pdf.addPage();
        currentCardOnPage = 0;
      }

      const col = currentCardOnPage % 2;
      const row = Math.floor(currentCardOnPage / 2);

      const x = START_X + col * (CARD_WIDTH_MM + GAP_X);
      const y = START_Y + row * (CARD_HEIGHT_MM + GAP_Y);

      // MEDIUM compression for JPEG — best for smaller PDFs
      pdf.addImage(
        dataUrl,
        "JPEG",
        x,
        y,
        CARD_WIDTH_MM,
        CARD_HEIGHT_MM,
        undefined,
        "MEDIUM",
      );

      currentCardOnPage++;
    }

    pdf.save(filename);
    toast.dismiss(toastId);

    if (onSuccess) {
      onSuccess();
    }
  } catch (error) {
    console.error("PDF generation error:", error);
    toast.dismiss(toastId);
    if (onError) {
      onError(error);
    } else {
      toast.error("Failed to generate PDF");
    }
  }
};
