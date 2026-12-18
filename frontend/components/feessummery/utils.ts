import { PaymentMode, SearchMode, Statistics, Submission } from "./types";

export const formatAmount = (amount: number) => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
};

export const formatDate = (dateString: string) => {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
};

export const getPercentage = (amount: number, total: number) => {
  if (total === 0) return 0;
  return ((amount / total) * 100).toFixed(1);
};

export const exportToCSV = (
  statistics: Statistics,
  searchMode: SearchMode,
  filterApplied: string,
  submissions: Submission[]
) => {
  const sortedPaymentModes = [...statistics.paymentModes].sort(
    (a, b) => b.amount - a.amount
  );

  const csvRows = [
    ["Payment Mode", "Count", "Amount", "Percentage"],
    ...sortedPaymentModes.map((mode) => [
      mode.mode,
      mode.count.toString(),
      mode.amount.toString(),
      getPercentage(mode.amount, statistics.totalAmountCollected) + "%",
    ]),
  ];

  if (searchMode === "date" && submissions.length > 0) {
    csvRows.push([]);
    csvRows.push(["Submissions Detail"]);
    csvRows.push([
      "Roll No",
      "Name",
      "Class",
      "Batch",
      "Amount",
      "Mode",
      "Receipt",
      "UTR",
    ]);
    submissions.forEach((sub) => {
      csvRows.push([
        sub.studentRollNo.toString(),
        sub.studentName,
        sub.class,
        sub.batch,
        sub.amount.toString(),
        sub.mode,
        sub.receiptNumber,
        sub.UTR || "-",
      ]);
    });
  }

  const csvContent = csvRows.map((row) => row.join(",")).join("\n");
  const blob = new Blob([csvContent], { type: "text/csv" });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `fee-statistics-${searchMode}-${filterApplied.replace(
    /[^a-zA-Z0-9]/g,
    "-"
  )}.csv`;
  a.click();
  window.URL.revokeObjectURL(url);
};
