import {
  generateOTPForFormNumber,
  getFormDetailsForVerification,
  getFormDetailsForVerificationBeforeOTP,
  generateCwsatOTP as generateCwsatOTPAPI,
} from "@/server/sessions";
import { AdmissionRequests, FeeSubmissionOTP } from "@/types/Admission";
import {
  BookText,
  LibraryBig,
  LockKeyholeOpen,
  Search,
  SearchIcon,
  Send,
} from "lucide-react";
import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";

const AdmissionWrapper = () => {
  const [activeTab, setActiveTab] = useState<"admission" | "cwsat">(
    "admission"
  );
  const [formNumber, setFormNumber] = useState<number>();
  const [formDetails, setFormDetails] = useState<AdmissionRequests>();
  const [generatedOTP, setGeneratedOTP] = useState<FeeSubmissionOTP>();
  const [errorMessage, setErrorMessage] = useState<string>();
  const [loading, setLoading] = useState<{
    isLoading: boolean;
    type: "FORM" | "OTP";
  }>({ isLoading: false, type: "FORM" });

  // CWSAT specific states
  const [cwsatFormNumber, setCwsatFormNumber] = useState<string>("");
  const [cwsatOTP, setCwsatOTP] = useState<{
    formNumber: string;
    code: number;
    expiresIn: string;
  } | null>(null);
  const [cwsatLoading, setCwsatLoading] = useState(false);
  const [cwsatError, setCwsatError] = useState<string | null>(null);
  // const [otpDetails , setOTPDetails] = useState<string>();

  const fetchDetails = async () => {
    try {
      if (!formNumber) {
        toast("Please enter a form number");
        return;
      }
      setLoading({ isLoading: true, type: "FORM" });
      const response = await getFormDetailsForVerificationBeforeOTP(formNumber);
      setFormDetails(response.data);
    } catch (err: any) {
      console.log(err);
      toast.error(err?.response?.data?.message || "Error While Getting FORM");
      setFormDetails(undefined);
      setGeneratedOTP(undefined);
    } finally {
      setLoading({ isLoading: false, type: "FORM" });
    }
  };

  useEffect(() => {
    if (formNumber && formNumber > 999) {
      fetchDetails();
    }
  }, [formNumber]);

  const generatedOTPForFormNumber = async () => {
    try {
      if (!formNumber) {
        toast("Please enter a form number");
        return;
      }
      setLoading({ isLoading: true, type: "OTP" });
      const response = await generateOTPForFormNumber(formNumber);
      setGeneratedOTP(response.data);
    } catch (err: any) {
      console.log(err);
      toast.error(err?.response?.data?.message || "Error While Getting FORM");
    } finally {
      setLoading({ isLoading: false, type: "OTP" });
    }
  };

  // CWSAT OTP Generation
  const generateCwsatOTP = async () => {
    try {
      if (!cwsatFormNumber.trim()) {
        toast.error("Please enter a form number");
        return;
      }

      const fullFormNumber = `CWSAT/${cwsatFormNumber.toUpperCase()}`;
      setCwsatLoading(true);
      setCwsatError(null); // Clear previous errors

      const response = await generateCwsatOTPAPI(fullFormNumber);
      setCwsatOTP(response.data);
      setCwsatError(null);
    } catch (err: any) {
      console.error(err);
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        "Error generating CWSAT OTP";
      setCwsatError(errorMessage);
      toast.error(errorMessage);
      setCwsatOTP(null);
    } finally {
      setCwsatLoading(false);
    }
  };

  // Handle tab change and reset states
  const handleTabChange = (tab: "admission" | "cwsat") => {
    setActiveTab(tab);

    // Reset states when switching tabs
    if (tab === "admission") {
      setCwsatFormNumber("");
      setCwsatOTP(null);
      setCwsatError(null);
    } else {
      setFormNumber(undefined);
      setFormDetails(undefined);
      setGeneratedOTP(undefined);
    }
  };

  // console.log(formDetails);

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#139bab]/5 to-blue-50 p-6">
      <div className="w-full max-w-6xl mx-auto">
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl border border-[#139bab]/20 overflow-hidden">
          {/* Header Section */}
          <div className="bg-brand-n border-b-2 border-brand-d px-8 py-6">
            <h1 className="text-2xl font-bold text-white mb-2">
              {activeTab === "admission"
                ? "Submit Registration Fees Offline"
                : "CWSAT Result Fee"}
            </h1>
            <p className="text-white text-sm">
              {activeTab === "admission"
                ? "Enter your form number to verify details and generate OTP"
                : "Enter your CWSAT form number to generate OTP for result fee payment"}
            </p>
          </div>

          {/* Tab Navigation */}
          <div className="bg-gradient-to-r from-gray-50 to-gray-100 border-b border-[#139bab]/20">
            <div className="flex">
              <button
                onClick={() => handleTabChange("admission")}
                className={`flex-1 flex flex-row gap-4 text-center items-center justify-center px-6 py-4 font-semibold transition-all duration-300 ${
                  activeTab === "admission"
                    ? "bg-[#139bab] text-white shadow-lg"
                    : "text-gray-600 hover:bg-white/50 hover:text-[#139bab]"
                }`}
              >
                <BookText /> Admission Reg Fee
              </button>
              <button
                onClick={() => handleTabChange("cwsat")}
                className={`flex-1 flex flex-row gap-4 text-center items-center justify-center px-6 py-4 font-semibold transition-all duration-300 ${
                  activeTab === "cwsat"
                    ? "bg-[#139bab] text-white shadow-lg"
                    : "text-gray-600 hover:bg-white/50 hover:text-[#139bab]"
                }`}
              >
                <Send /> CWSAT Registration Fee
              </button>
            </div>
          </div>

          {/* Tab Content */}
          <div className="p-8">
            {activeTab === "admission" ? (
              /* Admission Tab Content */
              <div className="max-w-4xl mx-auto">
                <div className="bg-gradient-to-r from-[#139bab]/5 to-blue-50 p-6 rounded-xl border border-[#139bab]/20">
                  <label className="text-lg flex flex-row gap-4 text-center items-center justify-center font-semibold text-gray-800 mb-4 block">
                    <Search /> Enter Form Number
                  </label>
                  <div className="flex flex-col lg:flex-row gap-4 items-stretch lg:items-end">
                    <div className="flex-1">
                      <input
                        type="number"
                        className="w-full px-6 py-4 border-2 border-[#139bab]/20 rounded-xl focus:ring-4 focus:ring-[#139bab]/20 focus:border-[#139bab] outline-none transition-all duration-300 text-lg font-medium placeholder:text-gray-400 bg-white/80 backdrop-blur-sm shadow-sm"
                        onChange={(e) => setFormNumber(Number(e.target.value))}
                        placeholder="Enter your form number here..."
                      />
                    </div>

                    <button
                      onClick={fetchDetails}
                      disabled={loading.isLoading}
                      className="px-8 flex flex-row gap-4 justify-center items-center py-4 bg-brand-n text-white rounded-xl hover:brand-d transition-all duration-300 font-semibold shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none min-w-[140px]"
                    >
                      <SearchIcon size={20} color="white" />
                      {loading.isLoading && loading.type === "FORM"
                        ? " Searching..."
                        : " Search"}
                    </button>

                    {formDetails && (
                      <button
                        onClick={generatedOTPForFormNumber}
                        disabled={loading.isLoading}
                        className="px-8 py-4 flex flex-row gap-4 justify-center items-center bg-gradient-to-r border-2 border-brand-n t text-brand-d rounded-xl  transition-all duration-300 font-semibold shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none min-w-[160px]"
                      >
                        <LockKeyholeOpen size={20} className="text-brand-d" />
                        {loading.isLoading && loading.type === "OTP"
                          ? " Generating..."
                          : " Generate OTP"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              /* CWSAT Tab Content */
              <div className="max-w-4xl mx-auto">
                <div className="bg-gradient-to-r from-[#139bab]/5 to-blue-50 p-6 rounded-xl border border-[#139bab]/20">
                  <label className="text-lg flex flex-row gap-4 text-center items-center justify-center font-semibold text-gray-800 mb-4 block">
                    <LibraryBig /> Enter CWSAT Form Number
                  </label>
                  <div className="flex flex-col lg:flex-row gap-4 items-stretch lg:items-end">
                    <div className="flex-1">
                      <div className="flex items-center border-2 border-[#139bab]/20 rounded-xl focus-within:ring-4 focus-within:ring-[#139bab]/20 focus-within:border-[#139bab] transition-all duration-300 bg-white/80 backdrop-blur-sm shadow-sm overflow-hidden">
                        <div className="px-4 py-4 bg-[#139bab]/10 text-lg font-bold text-[#139bab] border-r border-[#139bab]/20 whitespace-nowrap">
                          CWSAT/
                        </div>
                        <input
                          type="text"
                          value={cwsatFormNumber}
                          onChange={(e) =>
                            setCwsatFormNumber(e.target.value.toUpperCase())
                          }
                          className="flex-1 px-4 py-4 outline-none text-lg font-medium placeholder:text-gray-400 bg-transparent uppercase"
                          placeholder="Enter form number suffix..."
                        />
                      </div>
                    </div>

                    <button
                      onClick={generateCwsatOTP}
                      disabled={cwsatLoading || !cwsatFormNumber.trim()}
                      className="px-8 py-4 bg-brand-n text-white rounded-xl hover:brand-d transition-all duration-300 font-semibold shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none min-w-[180px]"
                    >
                      {cwsatLoading ? "🔐 Generating..." : "🔐 Generate OTP"}
                    </button>
                  </div>

                  {cwsatFormNumber && (
                    <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
                      <p className="text-sm text-brand-d">
                        Full Form Number:{" "}
                        <span className="font-bold">
                          CWSAT/{cwsatFormNumber.toUpperCase()}
                        </span>
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
            {/* OTP Display for Admission */}
            {activeTab === "admission" && generatedOTP && (
              <div className="mt-8 mx-auto max-w-2xl">
                <div className="bg-gradient-to-r from-emerald-500/10 to-[#139bab]/10 border-2 border-dashed border-[#139bab]/30 rounded-2xl p-8 text-center shadow-lg">
                  <div className="mb-4">
                    <div className="w-16 h-16 bg-gradient-to-r from-[#139bab] to-emerald-500 rounded-full mx-auto flex items-center justify-center mb-4">
                      <span className="text-2xl">🔐</span>
                    </div>
                    <p className="text-xl font-bold text-gray-800">
                      OTP Generated Successfully!
                    </p>
                    <p className="text-gray-600 mt-1">
                      Form Number:{" "}
                      <span className="font-bold text-[#139bab]">
                        {formNumber}
                      </span>
                    </p>
                  </div>
                  <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-[#139bab]/20 shadow-inner">
                    <p className="text-5xl font-black tracking-[0.3em] text-[#139bab] font-mono">
                      {generatedOTP.code}
                    </p>
                    <p className="text-sm text-gray-500 mt-3">
                      ⏰ Valid for 10 minutes
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* OTP Display for CWSAT */}
            {activeTab === "cwsat" && cwsatOTP && (
              <div className="mt-8 mx-auto max-w-2xl">
                <div className="bg-gradient-to-r from-purple-500/10 to-[#139bab]/10 border-2 border-dashed border-purple-300 rounded-2xl p-8 text-center shadow-lg">
                  <div className="mb-4">
                    <div className="w-16 h-16 bg-gradient-to-r from-purple-600 to-[#139bab] rounded-full mx-auto flex items-center justify-center mb-4">
                      <span className="text-2xl">🎯</span>
                    </div>
                    <p className="text-xl font-bold text-gray-800">
                      CWSAT OTP Generated Successfully!
                    </p>
                    <p className="text-gray-600 mt-1">
                      Form Number:{" "}
                      <span className="font-bold text-purple-600">
                        {cwsatOTP.formNumber}
                      </span>
                    </p>
                  </div>
                  <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-purple-200 shadow-inner">
                    <p className="text-5xl font-black tracking-[0.3em] text-purple-600 font-mono">
                      {cwsatOTP.code}
                    </p>
                    <p className="text-sm text-gray-500 mt-3">
                      ⏰ Valid for {cwsatOTP.expiresIn}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Error Display for CWSAT */}
            {activeTab === "cwsat" && cwsatError && (
              <div className="mt-8 mx-auto max-w-2xl">
                <div className="bg-gradient-to-r from-brand-l to-brand-d border-2 border-b-brand-d rounded-2xl p-8 text-center shadow-lg">
                  <div className="mb-4">
                    <div className="w-16 h-16 bg-gradient-to-r from-brand-l to-brand-d rounded-full mx-auto flex items-center justify-center mb-4">
                      <span className="text-2xl">❌</span>
                    </div>
                    <p className="text-xl font-bold text-white">
                      Form Not Found
                    </p>
                    <p className="mt-1 text-white">
                      Form Number:{" "}
                      <span className="font-bold text-white">
                        CWSAT/{cwsatFormNumber.toUpperCase()}
                      </span>
                    </p>
                  </div>
                  <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-red-200 shadow-inner">
                    <p className="text-lg text-red-600 font-medium">
                      {cwsatError}
                    </p>
                    <p className="text-sm text-gray-500 mt-3">
                      Please check your form number and try again
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {activeTab === "admission" && formDetails && (
            <div className="mt-8 pb-8">
              <div className="max-w-4xl mx-auto">
                <div className="bg-gradient-to-br from-white to-[#139bab]/5 border-2 border-[#139bab]/20 rounded-2xl shadow-2xl overflow-hidden">
                  {/* Header */}
                  <div className="bg-gradient-to-r from-[#139bab]/10 to-blue-50 px-8 py-6 border-b border-[#139bab]/20">
                    <div className="flex items-center justify-center gap-3">
                      <div className="w-10 h-10 bg-[#139bab] rounded-full flex items-center justify-center">
                        <span className="text-white text-xl">📋</span>
                      </div>
                      <h2 className="text-3xl font-bold text-gray-800">
                        Registration Details
                      </h2>
                    </div>
                  </div>

                  <div className="p-8">
                    {/* Image */}
                    {formDetails?.image?.url && (
                      <div className="flex justify-center mb-8">
                        <div className="relative">
                          <img
                            src={
                              formDetails.image.url ||
                              "https://placehold.co/300x300/png"
                            }
                            alt="student"
                            className="w-36 h-36 object-cover rounded-2xl shadow-2xl border-4 border-white ring-4 ring-[#139bab]/20"
                          />
                          <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-[#139bab] rounded-full flex items-center justify-center">
                            <span className="text-white text-sm">✓</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Student Details Grid */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                      <div className="space-y-4">
                        <div className="bg-gradient-to-r from-[#139bab]/5 to-transparent p-4 rounded-xl border border-[#139bab]/10">
                          <div className="text-sm text-gray-500 font-medium">
                            📝 Form Number
                          </div>
                          <div className="text-xl font-bold text-[#139bab]">
                            {formDetails?.formNumber || "N/A"}
                          </div>
                        </div>
                        <div className="bg-gradient-to-r from-blue-50 to-transparent p-4 rounded-xl border border-blue-200">
                          <div className="text-sm text-gray-500 font-medium">
                            🧾 Receipt No
                          </div>
                          <div className="text-lg font-semibold text-gray-800">
                            {formDetails?.payment?.receiptNumber || "N/A"}
                          </div>
                        </div>
                        <div className="bg-gradient-to-r from-emerald-50 to-transparent p-4 rounded-xl border border-emerald-200">
                          <div className="text-sm text-gray-500 font-medium">
                            👤 Full Name
                          </div>
                          <div className="text-lg font-semibold text-gray-800">
                            {formDetails?.name || "N/A"}
                          </div>
                        </div>
                        <div className="bg-gradient-to-r from-purple-50 to-transparent p-4 rounded-xl border border-purple-200">
                          <div className="text-sm text-gray-500 font-medium">
                            🎓 Class
                          </div>
                          <div className="text-lg font-semibold text-gray-800">
                            {formDetails?.class || "N/A"}
                          </div>
                        </div>
                        <div className="bg-gradient-to-r from-pink-50 to-transparent p-4 rounded-xl border border-pink-200">
                          <div className="text-sm text-gray-500 font-medium">
                            ⚥ Gender
                          </div>
                          <div className="text-lg font-semibold text-gray-800">
                            {formDetails?.gender || "N/A"}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-4">
                        <div className="bg-gradient-to-r from-orange-50 to-transparent p-4 rounded-xl border border-orange-200">
                          <div className="text-sm text-gray-500 font-medium">
                            🎂 Date of Birth
                          </div>
                          <div className="text-lg font-semibold text-gray-800">
                            {formDetails?.DOB || "N/A"}
                          </div>
                        </div>
                        <div className="bg-gradient-to-r from-green-50 to-transparent p-4 rounded-xl border border-green-200">
                          <div className="text-sm text-gray-500 font-medium">
                            📱 Mobile
                          </div>
                          <div className="text-lg font-semibold text-gray-800">
                            {formDetails?.mobileNumber || "N/A"}
                          </div>
                        </div>
                        <div className="bg-gradient-to-r from-indigo-50 to-transparent p-4 rounded-xl border border-indigo-200">
                          <div className="text-sm text-gray-500 font-medium">
                            🏙️ City
                          </div>
                          <div className="text-lg font-semibold text-gray-800">
                            {formDetails?.city || "N/A"}
                          </div>
                        </div>
                        <div className="bg-gradient-to-r from-teal-50 to-transparent p-4 rounded-xl border border-teal-200">
                          <div className="text-sm text-gray-500 font-medium">
                            🗺️ State
                          </div>
                          <div className="text-lg font-semibold text-gray-800">
                            {formDetails?.state || "N/A"}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Parent Details Section */}
                    <div className="bg-gradient-to-r from-[#139bab]/5 to-blue-50 p-6 rounded-xl border border-[#139bab]/20">
                      <div className="flex items-center gap-3 mb-6">
                        <div className="w-8 h-8 bg-[#139bab] rounded-full flex items-center justify-center">
                          <span className="text-white text-sm">👨‍👩‍👧‍👦</span>
                        </div>
                        <h3 className="text-2xl font-bold text-gray-800">
                          Parent Details
                        </h3>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="bg-white/80 backdrop-blur-sm p-4 rounded-xl border border-white/50 shadow-sm">
                          <div className="text-sm text-gray-500 font-medium">
                            👨 Father's Name
                          </div>
                          <div className="text-lg font-semibold text-gray-800">
                            {formDetails?.parent?.fatherName || "N/A"}
                          </div>
                        </div>
                        <div className="bg-white/80 backdrop-blur-sm p-4 rounded-xl border border-white/50 shadow-sm">
                          <div className="text-sm text-gray-500 font-medium">
                            👩 Mother's Name
                          </div>
                          <div className="text-lg font-semibold text-gray-800">
                            {formDetails?.parent?.motherName || "N/A"}
                          </div>
                        </div>
                        <div className="bg-white/80 backdrop-blur-sm p-4 rounded-xl border border-white/50 shadow-sm">
                          <div className="text-sm text-gray-500 font-medium">
                            📞 Parent Contact
                          </div>
                          <div className="text-lg font-semibold text-gray-800">
                            {formDetails?.parent?.parentContact || "N/A"}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdmissionWrapper;
