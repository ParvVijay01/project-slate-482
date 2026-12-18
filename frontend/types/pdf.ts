// ─── Types ────────────────────────────────────────────────────────────────────
interface PDFItem {
  _id: string;
  name: string;
  pdfCode: number;
  validityFrom: string;
  validTill: string;
  course: string[];
  batches: string[];
  pdf_link: { public_id: string; url: string };
  solution_and_answer_key?: { public_id: string; url: string };
  pdf_type?: "NOTES" | "EXAM_PAPER" | "SCHEDULE" | "NOTICE" | "OTHER";
  createdAt: string;
  updatedAt: string;
}

interface CourseGroup {
  course: string;
  batches: string[];
}
