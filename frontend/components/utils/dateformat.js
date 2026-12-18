// utils/formatDate.js
// utils/formatDate.js
function formatDate(dateString) {
  if (!dateString) return "";

  // Convert string → Date
  const d = new Date(dateString);

  // Handle invalid date input
  if (isNaN(d.getTime())) return "";

  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();

  return `${day}-${month}-${year}`;
}

// module.exports = formatDate;

export default formatDate;
