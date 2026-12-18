const convertStringIntoCamelCase = (value) => {
  if (!value) return "";

  let result = "";

  for (const part of value.split(" ")) {
    result += `${part.charAt(0).toUpperCase() + part.slice(1)} `;
  }

  return result;
};
module.exports = {
  convertStringIntoCamelCase,
};
