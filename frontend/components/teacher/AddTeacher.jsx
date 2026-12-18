"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  UserPlus,
  Check,
  AlertCircle,
  UserRoundPlus,
  LoaderCircle,
  Mail,
  Lock,
  Phone,
  User,
  Shield,
  X,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { createUser } from "@/server/server";

const EMPLOYEE_ROLES = [
  { value: "ALL", label: "All" },
  { value: "ACCOUNTS", label: "Accounts" },
  { value: "ADMIN", label: "Admin" },
  { value: "FRONTDESK", label: "Front Desk" },
  { value: "TEACHER", label: "Teacher" },
  { value: "STORE", label: "Store" },
  { value: "STORE_ADMIN", label: "Store Admin" },
  { value: "STORE_SUB_ADMIN", label: "Store Sub Admin" },
  { value: "SUB_ACCOUNTS", label: "Sub Accounts" },
  { value: "ID_CARD", label: "ID Card" },
  { value: "TEST_ADMIN", label: "Test Admin" },
  { value: "BD_TEAM_MAMANGER", label: "BD TEAM MANAGER" },
  { value: "BD_TEAM_MEMBER", label: "BD TEAM MEMBER" },
];

export function AddEmployee({ onComplete }) {
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    role: "", // User selects role
    phone: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [formReset, setFormReset] = useState(false);
  const [validationState, setValidationState] = useState({
    username: null,
    email: null,
    password: null,
    phone: null,
    role: null,
  });
  const [passwordStrength, setPasswordStrength] = useState(0);
  const [touchedFields, setTouchedFields] = useState({
    username: false,
    email: false,
    password: false,
    phone: false,
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    validateField(name, value);
  };

  const handleBlur = (fieldName) => {
    setTouchedFields((prev) => ({
      ...prev,
      [fieldName]: true,
    }));
  };

  const validateField = (name, value) => {
    let isValid = null;

    switch (name) {
      case "username":
        isValid = value.trim().length >= 3;
        break;
      case "email":
        isValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
        break;
      case "password":
        isValid = value.length >= 6;
        // Calculate password strength
        let strength = 0;
        if (value.length >= 6) strength++;
        if (value.length >= 8) strength++;
        if (/[A-Z]/.test(value)) strength++;
        if (/[0-9]/.test(value)) strength++;
        if (/[^A-Za-z0-9]/.test(value)) strength++;
        setPasswordStrength(strength);
        break;
      case "phone":
        isValid = /^\d{10}$/.test(value.trim());
        break;
      case "role":
        isValid = value.trim().length > 0;
        break;
      default:
        break;
    }

    setValidationState((prev) => ({
      ...prev,
      [name]: isValid,
    }));
  };

  const validateForm = () => {
    // Basic validation
    if (!formData.username.trim()) return "Username is required";
    if (!formData.email.trim()) return "Email is required";
    if (!formData.password.trim()) return "Password is required";
    if (formData.password.length < 6)
      return "Password must be at least 6 characters";
    if (!formData.phone.trim()) return "Phone number is required";
    if (!/^\d{10}$/.test(formData.phone.trim()))
      return "Phone number must be 10 digits";
    if (!formData.email.includes("@"))
      return "Please enter a valid email address";
    if (!formData.role.trim()) return "Role is required";
    return "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate form
    const errorMessage = validateForm();
    if (errorMessage) {
      setFormError(errorMessage);
      toast.error(errorMessage);
      return;
    }

    setFormError("");
    setIsSubmitting(true);

    try {
      // Prepare data for createUser (AuthController expects: username, email, password, role, phone)
      const userData = {
        username: formData.username,
        email: formData.email,
        password: formData.password,
        role: formData.role,
        phone: formData.phone,
      };
      // console.log("User data:", userData);

      // Call createUser from server.js
      const response = await createUser(userData);
      if (response.error) {
        throw new Error(response.error);
      }
      toast.success("Employee added successfully!");
      // Removed setIsSuccessDialogOpen(true); to prevent double notification

      // Reset form
      setFormData({
        username: "",
        email: "",
        password: "",
        role: "",
        phone: "",
      });

      // Reset validation states
      setValidationState({
        username: null,
        email: null,
        password: null,
        phone: null,
        role: null,
      });
      setTouchedFields({
        username: false,
        email: false,
        password: false,
        phone: false,
      });
      setPasswordStrength(0);

      // Add brief highlight effect to indicate form reset
      setFormReset(true);
      setTimeout(() => {
        setFormReset(false);
      }, 1000);

      // Scroll to top of form with animation
      window.scrollTo({ top: 0, behavior: "smooth" });

      // Call onComplete callback if provided
      if (typeof onComplete === "function") {
        onComplete();
      }
    } catch (error) {
      console.error("Error adding employee:", error);
      let errorMessage = "Failed to add employee";
      if (
        error.response &&
        error.response.data &&
        error.response.data.message
      ) {
        errorMessage = error.response.data.message;
      } else if (error.message) {
        errorMessage = error.message;
      }
      setFormError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 p-4 sm:p-6 lg:p-8 flex items-center justify-center ">
      <style
        dangerouslySetInnerHTML={{
          __html: `
                  @keyframes slideIn {
                    from {
                      opacity: 0;
                      transform: translateY(-10px);
                    }
                    to {
                      opacity: 1;
                      transform: translateY(0);
                    }
                  }
                  @keyframes fadeIn {
                    from {
                      opacity: 0;
                    }
                    to {
                      opacity: 1;
                    }
                  }
                  @keyframes scaleIn {
                    from {
                      opacity: 0;
                      transform: scale(0.95);
                    }
                    to {
                      opacity: 1;
                      transform: scale(1);
                    }
                  }
                  @keyframes shimmer {
                    0% {
                      background-position: -1000px 0;
                    }
                    100% {
                      background-position: 1000px 0;
                    }
                  }
                  .animate-slideIn {
                    animation: slideIn 0.3s ease-out;
                  }
                  .animate-fadeIn {
                    animation: fadeIn 0.5s ease-out;
                  }
                  .animate-scaleIn {
                    animation: scaleIn 0.4s ease-out;
                  }
                  input, select, textarea {
                    border: 1px solid #e5e7eb !important;
                    transition: all 0.2s ease !important;
                  }
                  input:focus, select:focus, textarea:focus {
                    border-color: #6366f1 !important;
                    box-shadow: 0 0 0 4px rgba(99, 102, 241, 0.1) !important;
                    transform: translateY(-1px);
                  }
                  input:disabled {
                    background-color: #f9fafb !important;
                    cursor: not-allowed !important;
                    opacity: 0.6;
                  }
                  .success-shake {
                    animation: successShake 0.5s ease-in-out;
                  }
                  @keyframes successShake {
                    0%, 100% { transform: translateX(0); }
                    25% { transform: translateX(-5px); }
                    75% { transform: translateX(5px); }
                  }
                `,
        }}
      />
      <div className="w-full max-w-4xl bg-white p-8 sm:p-10 rounded-3xl shadow-2xl border border-gray-100 animate-scaleIn">
        {/* Header */}
        <div className="flex items-center justify-center mb-8 animate-fadeIn">
          <div className="relative">
            <div className="absolute inset-0 bg-brand-n blur-3xl opacity-30 rounded-full animate-pulse"></div>
            <div className="relative bg-brand-n p-4 rounded-2xl shadow-xl transform hover:scale-110 transition-all duration-300">
              <UserRoundPlus className="w-10 h-10 text-white drop-shadow-lg" />
            </div>
          </div>
        </div>
        <h1 className="text-4xl font-bold text-center bg-brand-n bg-clip-text text-transparent mb-2 animate-fadeIn">
          Add New User
        </h1>
        <p className="text-center text-gray-600 mb-8 animate-fadeIn text-base">
          Fill in the details below to create a new employee account
        </p>

        {formError && (
          <div className="flex items-start gap-3 p-4 mb-6 rounded-xl shadow-sm border-l-4 animate-slideIn bg-red-50 border-red-500">
            <AlertCircle className="text-red-500 w-5 h-5 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-red-800">Error</p>
              <p className="text-sm text-red-700 mt-0.5">{formError}</p>
            </div>
            <button
              onClick={() => setFormError("")}
              className="text-red-500 hover:text-red-700 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className={`space-y-6 transition-all duration-500 ${
            formReset
              ? "success-shake bg-gradient-to-br from-green-50 to-emerald-50 p-4 rounded-xl border-2 border-green-200"
              : ""
          }`}
        >
          {/* Section: Employee Information */}
          <fieldset className="p-6 border-2 border-gray-100 rounded-2xl bg-gradient-to-br from-white via-indigo-50/30 to-purple-50/30 hover:border-indigo-200 hover:shadow-lg transition-all duration-300">
            <legend className="text-xl font-bold text-gray-800 px-4 flex items-center gap-2">
              <div className="bg-brand-n p-2 rounded-lg shadow-md">
                <User className="w-5 h-5 text-white" />
              </div>
              User Information
            </legend>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
              {/* Username Field */}
              <div className="space-y-2">
                <label
                  htmlFor="username"
                  className="flex items-center gap-1 text-sm font-semibold text-gray-700"
                >
                  <User className="w-4 h-4 text-indigo-600" />
                  Username
                  <span className="text-red-500">*</span>
                </label>
                <div className="relative group">
                  <input
                    type="text"
                    id="username"
                    name="username"
                    value={formData.username}
                    onChange={handleChange}
                    onBlur={() => handleBlur("username")}
                    className={`w-full px-4 py-3 pr-12 rounded-xl border-2 transition-all duration-200 outline-none bg-white hover:border-gray-300 ${
                      touchedFields.username &&
                      validationState.username === false
                        ? "border-red-400 focus:border-red-500 focus:ring-4 focus:ring-red-100"
                        : validationState.username === true
                          ? "border-green-400 focus:border-green-500 focus:ring-4 focus:ring-green-100"
                          : "border-gray-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                    }`}
                    placeholder="Enter username (min 3 chars)"
                    disabled={isSubmitting}
                    required
                  />
                  {validationState.username !== null && (
                    <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                      {validationState.username ? (
                        <Check className="w-5 h-5 text-green-500 animate-scaleIn" />
                      ) : touchedFields.username ? (
                        <X className="w-5 h-5 text-red-500 animate-scaleIn" />
                      ) : null}
                    </div>
                  )}
                </div>
                {touchedFields.username &&
                  validationState.username === false && (
                    <p className="text-xs text-red-600 flex items-center gap-1 animate-slideIn">
                      <AlertCircle className="w-3 h-3" />
                      Username must be at least 3 characters
                    </p>
                  )}
              </div>

              {/* Email Field */}
              <div className="space-y-2">
                <label
                  htmlFor="email"
                  className="flex items-center gap-1 text-sm font-semibold text-gray-700"
                >
                  <Mail className="w-4 h-4 text-indigo-600" />
                  Email Address
                  <span className="text-red-500">*</span>
                </label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none z-10">
                    <Mail
                      className={`w-5 h-5 transition-colors ${
                        validationState.email === false && touchedFields.email
                          ? "text-red-500"
                          : validationState.email === true
                            ? "text-green-500"
                            : "text-gray-400 group-focus-within:text-indigo-500"
                      }`}
                    />
                  </div>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    onBlur={() => handleBlur("email")}
                    placeholder="teacher@example.com"
                    className={`w-full pl-12 pr-12 py-3 rounded-xl border-2 transition-all duration-200 outline-none bg-white hover:border-gray-300 ${
                      touchedFields.email && validationState.email === false
                        ? "border-red-400 focus:border-red-500 focus:ring-4 focus:ring-red-100"
                        : validationState.email === true
                          ? "border-green-400 focus:border-green-500 focus:ring-4 focus:ring-green-100"
                          : "border-gray-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                    }`}
                    disabled={isSubmitting}
                    required
                  />
                  {validationState.email !== null && (
                    <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                      {validationState.email ? (
                        <Check className="w-5 h-5 text-green-500 animate-scaleIn" />
                      ) : touchedFields.email ? (
                        <X className="w-5 h-5 text-red-500 animate-scaleIn" />
                      ) : null}
                    </div>
                  )}
                </div>
                {touchedFields.email && validationState.email === false && (
                  <p className="text-xs text-red-600 flex items-center gap-1 animate-slideIn">
                    <AlertCircle className="w-3 h-3" />
                    Please enter a valid email address
                  </p>
                )}
              </div>

              {/* Password Field */}
              <div className="space-y-2">
                <label
                  htmlFor="password"
                  className="flex items-center gap-1 text-sm font-semibold text-gray-700"
                >
                  <Lock className="w-4 h-4 text-indigo-600" />
                  Password
                  <span className="text-red-500">*</span>
                </label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none z-10">
                    <Lock
                      className={`w-5 h-5 transition-colors ${
                        validationState.password === false &&
                        touchedFields.password
                          ? "text-red-500"
                          : validationState.password === true
                            ? "text-green-500"
                            : "text-gray-400 group-focus-within:text-indigo-500"
                      }`}
                    />
                  </div>
                  <input
                    type="password"
                    id="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    onBlur={() => handleBlur("password")}
                    placeholder="Minimum 6 characters"
                    className={`w-full pl-12 pr-12 py-3 rounded-xl border-2 transition-all duration-200 outline-none bg-white hover:border-gray-300 ${
                      touchedFields.password &&
                      validationState.password === false
                        ? "border-red-400 focus:border-red-500 focus:ring-4 focus:ring-red-100"
                        : validationState.password === true
                          ? "border-green-400 focus:border-green-500 focus:ring-4 focus:ring-green-100"
                          : "border-gray-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                    }`}
                    disabled={isSubmitting}
                    required
                  />
                  {validationState.password !== null && (
                    <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                      {validationState.password ? (
                        <Check className="w-5 h-5 text-green-500 animate-scaleIn" />
                      ) : touchedFields.password ? (
                        <X className="w-5 h-5 text-red-500 animate-scaleIn" />
                      ) : null}
                    </div>
                  )}
                </div>
                {formData.password && (
                  <div className="space-y-1 animate-slideIn">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${
                            passwordStrength === 0
                              ? "w-0 bg-gray-400"
                              : passwordStrength === 1
                                ? "w-1/5 bg-red-500"
                                : passwordStrength === 2
                                  ? "w-2/5 bg-orange-500"
                                  : passwordStrength === 3
                                    ? "w-3/5 bg-yellow-500"
                                    : passwordStrength === 4
                                      ? "w-4/5 bg-lime-500"
                                      : "w-full bg-green-500"
                          }`}
                        ></div>
                      </div>
                      <span
                        className={`text-xs font-semibold ${
                          passwordStrength <= 1
                            ? "text-red-500"
                            : passwordStrength === 2
                              ? "text-orange-500"
                              : passwordStrength === 3
                                ? "text-yellow-600"
                                : passwordStrength === 4
                                  ? "text-lime-600"
                                  : "text-green-600"
                        }`}
                      >
                        {passwordStrength <= 1
                          ? "Weak"
                          : passwordStrength === 2
                            ? "Fair"
                            : passwordStrength === 3
                              ? "Good"
                              : passwordStrength === 4
                                ? "Strong"
                                : "Very Strong"}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      Use uppercase, numbers, and symbols for a stronger
                      password
                    </p>
                  </div>
                )}
              </div>

              {/* Phone Field */}
              <div className="space-y-2">
                <label
                  htmlFor="phone"
                  className="flex items-center gap-1 text-sm font-semibold text-gray-700"
                >
                  <Phone className="w-4 h-4 text-indigo-600" />
                  Phone Number
                  <span className="text-red-500">*</span>
                </label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none z-10">
                    <Phone
                      className={`w-5 h-5 transition-colors ${
                        validationState.phone === false && touchedFields.phone
                          ? "text-red-500"
                          : validationState.phone === true
                            ? "text-green-500"
                            : "text-gray-400 group-focus-within:text-indigo-500"
                      }`}
                    />
                  </div>
                  <input
                    type="tel"
                    id="phone"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    onBlur={() => handleBlur("phone")}
                    placeholder="10-digit mobile number"
                    className={`w-full pl-12 pr-12 py-3 rounded-xl border-2 transition-all duration-200 outline-none bg-white hover:border-gray-300 ${
                      touchedFields.phone && validationState.phone === false
                        ? "border-red-400 focus:border-red-500 focus:ring-4 focus:ring-red-100"
                        : validationState.phone === true
                          ? "border-green-400 focus:border-green-500 focus:ring-4 focus:ring-green-100"
                          : "border-gray-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                    }`}
                    disabled={isSubmitting}
                    required
                  />
                  {validationState.phone !== null && (
                    <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                      {validationState.phone ? (
                        <Check className="w-5 h-5 text-green-500 animate-scaleIn" />
                      ) : touchedFields.phone ? (
                        <X className="w-5 h-5 text-red-500 animate-scaleIn" />
                      ) : null}
                    </div>
                  )}
                </div>
                {touchedFields.phone && validationState.phone === false && (
                  <p className="text-xs text-red-600 flex items-center gap-1 animate-slideIn">
                    <AlertCircle className="w-3 h-3" />
                    Phone number must be exactly 10 digits
                  </p>
                )}
              </div>

              {/* Role Field */}
              <div className="space-y-2 md:col-span-2">
                <label
                  htmlFor="role"
                  className="flex items-center gap-1 text-sm font-semibold text-gray-700"
                >
                  <Shield className="w-4 h-4 text-indigo-600" />
                  Role
                  <span className="text-red-500">*</span>
                </label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none z-10">
                    <Shield
                      className={`w-5 h-5 transition-colors ${
                        validationState.role === false && touchedFields.role
                          ? "text-red-500"
                          : validationState.role === true
                            ? "text-green-500"
                            : "text-gray-400 group-focus-within:text-indigo-500"
                      }`}
                    />
                  </div>
                  <select
                    id="role"
                    name="role"
                    value={formData.role}
                    onChange={handleChange}
                    onBlur={() => handleBlur("role")}
                    className={`w-full pl-12 pr-12 py-3 rounded-xl border-2 transition-all duration-200 outline-none bg-white hover:border-gray-300 appearance-none ${
                      touchedFields.role && validationState.role === false
                        ? "border-red-400 focus:border-red-500 focus:ring-4 focus:ring-red-100"
                        : validationState.role === true
                          ? "border-green-400 focus:border-green-500 focus:ring-4 focus:ring-green-100"
                          : "border-gray-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                    }`}
                    disabled={isSubmitting}
                    required
                  >
                    <option value="">Select a role</option>
                    {EMPLOYEE_ROLES.filter((r) => r.value !== "ALL").map(
                      (role) => (
                        <option key={role.value} value={role.value}>
                          {role.label}
                        </option>
                      ),
                    )}
                  </select>
                  {validationState.role !== null && (
                    <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                      {validationState.role ? (
                        <Check className="w-5 h-5 text-green-500 animate-scaleIn" />
                      ) : touchedFields.role ? (
                        <X className="w-5 h-5 text-red-500 animate-scaleIn" />
                      ) : null}
                    </div>
                  )}
                </div>
                {touchedFields.role && validationState.role === false && (
                  <p className="text-xs text-red-600 flex items-center gap-1 animate-slideIn">
                    <AlertCircle className="w-3 h-3" />
                    Please select a role
                  </p>
                )}
              </div>
            </div>
          </fieldset>

          {/* Submit Buttons */}
          <div className="mt-8 flex flex-col sm:flex-row justify-center items-center gap-4 pt-6 border-t-2 border-gray-100">
            <button
              type="button"
              onClick={() => {
                setFormData({
                  username: "",
                  email: "",
                  password: "",
                  role: "",
                  phone: "",
                });
                setFormError("");
                setValidationState({
                  username: null,
                  email: null,
                  password: null,
                  phone: null,
                  role: null,
                });
                setTouchedFields({
                  username: false,
                  email: false,
                  password: false,
                  phone: false,
                  role: false,
                });
                setPasswordStrength(0);
              }}
              disabled={isSubmitting}
              className="w-full sm:w-auto px-8 py-3.5 text-base font-semibold rounded-xl border-2 border-gray-300 text-gray-700 bg-white hover:bg-gray-50 hover:border-gray-400 hover:shadow-md transition-all duration-200 ease-in-out disabled:bg-gray-100 disabled:cursor-not-allowed focus:outline-none focus:ring-4 focus:ring-gray-200 shadow-sm flex items-center justify-center gap-2 group"
            >
              <X className="w-4 h-4 group-hover:rotate-90 transition-transform duration-200" />
              Clear Form
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full sm:w-auto group relative px-10 py-3.5 text-base font-bold rounded-xl bg-brand-n text-white shadow-lg hover:shadow-2xl hover:bg-brand-d transition-all duration-300 ease-in-out disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-4 focus:ring-purple-300 flex items-center justify-center gap-2 overflow-hidden transform hover:scale-105 active:scale-95"
            >
              {isSubmitting ? (
                <>
                  <LoaderCircle className="animate-spin h-5 w-5 text-white" />
                  <span>Adding User...</span>
                </>
              ) : (
                <>
                  <UserRoundPlus className="h-5 w-5 text-white group-hover:scale-110 transition-transform" />
                  <span>Add User</span>
                </>
              )}
              {!isSubmitting && (
                <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/30 to-white/0 opacity-0 group-hover:opacity-100 group-hover:animate-shimmer transition-opacity"></div>
              )}
            </button>
          </div>
        </form>

        {/* Footer Information */}
        <div className="mt-8 pt-6 border-t-2 border-gray-100">
          <div className="flex items-center justify-center gap-2 text-sm text-gray-600 bg-gradient-to-r from-blue-50 via-indigo-50 to-purple-50 p-4 rounded-xl border border-gray-200 shadow-sm">
            <div className="bg-white p-2 rounded-full shadow-sm">
              <AlertCircle className="w-4 h-4 text-indigo-600" />
            </div>
            <p>
              All fields marked with{" "}
              <span className="text-red-500 font-bold text-base">*</span> are
              required
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
