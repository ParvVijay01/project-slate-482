const { body, param } = require("express-validator");

const bodyNumberValidator = (name) => {
  return body(name).isInt().withMessage("Please provide a valid roll number");
};
const paramNumberValidator = (name) => {
  return param(name).isInt().withMessage("Please provide a valid roll number");
};

const bodyStringValidator = (name, minLength = 2, maxLength = 25) => {
  return body(name)
    .isString()
    .trim()
    .notEmpty()
    .withMessage(`Please provide a valid ${name} value`);
};
const bodyEnumValidator = (name, enumValues) => {
  return body(name)
    .trim()
    .notEmpty()
    .isIn(enumValues)
    .withMessage(`Either ${name} not valid or empty`);
};

module.exports = {
  bodyNumberValidator,
  bodyEnumValidator,
  bodyStringValidator,
  paramNumberValidator,
};
