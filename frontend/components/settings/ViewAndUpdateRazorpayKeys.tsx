import React, { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import { Button } from "../ui/button";
import { Eye, FileSpreadsheet, Upload } from "lucide-react";
import { Label } from "../ui/label";
import { Input } from "../ui/input";
import {
  fetchQueryDetails,
  updateRazoryaDetails,
  verifySuperAdminPassword,
} from "@/server/sessions";
import toast from "react-hot-toast";

type Props = {
  viewModal: boolean;
  setModal: React.Dispatch<React.SetStateAction<boolean>>;
  onUploadSuccess?: () => void;
};

const ViewAndUpdateRazorpayKeys: React.FC<Props> = ({
  viewModal,
  setModal,
}) => {
  const [confirmationAttempts, setConfirmationAttemps] = useState<number>(3);
  const [password, setPassword] = useState<string>();
  const [verifying, setVerifying] = useState<boolean>(false);
  const [disabled, setIsDisabled] = useState<boolean>(true);
  const [editing, setEditing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>();
  const [verified, setIsVerified] = useState<boolean>(false);
  const [razorpayDetails, setRazorpayDetails] = useState<{
    key: string;
    secret: string;
  }>({
    key: "",
    secret: "",
  });

  const confirmPassword = async () => {
    try {
      if (!password) {
        setErrorMessage("Please Enter password to verify");
        return;
      }
      if (confirmationAttempts > 0) {
        setVerifying(true);

        const response = await verifySuperAdminPassword({ password: password });
        setIsVerified(true);
      }
    } catch (error: any) {
      setErrorMessage(error?.response?.data?.message || "Verification failed");
      setConfirmationAttemps((prev) => {
        return prev - 1;
      });
      setIsVerified(false);
      setIsDisabled(true);
    } finally {
      setVerifying(false);
    }
  };
  const resetRazorpayKeys = async () => {
    try {
      if (!razorpayDetails.key) {
        setErrorMessage("Please valid key");
        return;
      }
      if (!razorpayDetails.secret) {
        setErrorMessage("Please valid secret");
        return;
      }
      // if (confirmationAttempts > 0) {
      //   setVerifying(true);

      const response = await updateRazoryaDetails(razorpayDetails);
      toast.success("Razorpay details updated....");
      // setIsVerified(true);
      // }
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Verification failed");
      // setConfirmationAttemps((prev) => {
      //   return prev - 1;
      // });
      // setIsVerified(false);
      // setIsDisabled(true);
    } finally {
      setVerifying(false);
    }
  };

  useEffect(() => {
    if (confirmationAttempts < 1) {
      localStorage.removeItem("auth_token");
      localStorage.removeItem("cw-user-data");
      // router.push("/");
      location.reload();
    }
  }, [confirmationAttempts]);

  useEffect(() => {
    const fetchDetails = async () => {
      try {
        const response = await fetchQueryDetails();
        setRazorpayDetails(response.data);
      } catch (err: any) {
        toast.error(
          err?.response?.data?.message || "Error while fetching details"
        );
      }
    };
    if (verified) {
      fetchDetails();
    }
  }, [verified]);
  return (
    <Dialog open={viewModal} onOpenChange={setModal}>
      <DialogTrigger asChild>
        <Button
          className="bg-gradient-to-r from-[#139bab] to-[#0d7a87] text-white border-0 hover:from-[#0d7a87] hover:to-[#139bab] transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 px-8 py-6 text-lg font-semibold rounded-xl"
          onClick={() => setModal(true)}
        >
          <Eye className="h-5 w-5 mr-3" />
          🔐 View Or Update Razorpay Keys
        </Button>
      </DialogTrigger>
      {verified ? (
        <DialogContent
          aria-describedby={undefined}
          className="max-w-3xl border-[#139bab]/20"
        >
          <DialogHeader>
            <div className="bg-gradient-to-r from-[#139bab]/10 to-blue-50 -m-6 mb-6 p-6 border-b border-[#139bab]/20">
              <DialogTitle className="flex items-center gap-3 text-2xl font-bold text-gray-800">
                <div className="w-10 h-10 bg-gradient-to-r from-[#139bab] to-[#0d7a87] rounded-full flex items-center justify-center">
                  <FileSpreadsheet className="h-5 w-5 text-white" />
                </div>
                🔐 Razorpay Configuration
              </DialogTitle>
              <p className="text-gray-600 mt-2 ml-13">
                Manage your Razorpay API keys and secrets
              </p>
            </div>
          </DialogHeader>
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-[#139bab]/5 to-blue-50 p-6 rounded-xl border border-[#139bab]/20">
              <div className="space-y-4">
                <div>
                  <Label className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
                    <span className="text-xl">🔑</span>
                    Razorpay API Key
                  </Label>
                  <Input
                    type="text"
                    value={razorpayDetails?.key}
                    onChange={(e) => {
                      setRazorpayDetails((prev) => {
                        return { ...prev, key: e.target.value };
                      });
                    }}
                    className="w-full px-4 py-3 border-2 border-[#139bab]/20 rounded-xl focus:border-[#139bab] focus:ring-4 focus:ring-[#139bab]/20 bg-white transition-all duration-300 text-lg font-mono"
                    placeholder="Enter your Razorpay API Key"
                    disabled={disabled}
                  />
                </div>

                <div>
                  <Label className="text-lg font-semibold text-gray-800 mb-3 flex items-center gap-2">
                    <span className="text-xl">🔒</span>
                    Razorpay Secret Key
                  </Label>
                  <Input
                    type={disabled ? "password" : "text"}
                    value={razorpayDetails.secret}
                    onChange={(e) => {
                      setRazorpayDetails((prev) => {
                        return { ...prev, secret: e.target.value };
                      });
                    }}
                    className="w-full px-4 py-3 border-2 border-[#139bab]/20 rounded-xl focus:border-[#139bab] focus:ring-4 focus:ring-[#139bab]/20 bg-white transition-all duration-300 text-lg font-mono"
                    placeholder="Enter your Razorpay Secret Key"
                    disabled={disabled}
                  />
                </div>
              </div>
            </div>
            {errorMessage && (
              <p
                // htmlFor="file-upload"
                className="text-red-500 px-2 py-1 rounded-lg bg-red-200 mt-5 w-fit font-medium"
              >
                {errorMessage}
              </p>
            )}

            {/* )} */}
          </div>
          {disabled ? (
            <div className="flex flex-col sm:flex-row justify-end gap-3 pt-4">
              <Button
                className="bg-gradient-to-r from-emerald-500 to-emerald-600 text-white hover:from-emerald-600 hover:to-emerald-700 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 px-6 py-3 rounded-xl font-semibold flex items-center gap-2"
                onClick={() => {
                  setIsDisabled(false);
                }}
              >
                <span className="text-lg">✏️</span>
                Edit Keys
              </Button>
              <Button
                className="bg-gradient-to-r from-gray-400 to-gray-500 text-white hover:from-gray-500 hover:to-gray-600 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 px-6 py-3 rounded-xl font-semibold"
                onClick={() => {
                  setModal(false);
                  setIsVerified(false);
                }}
              >
                Cancel
              </Button>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row justify-end gap-3 pt-4">
              <Button
                className="bg-gradient-to-r from-[#139bab] to-[#0d7a87] text-white hover:from-[#0d7a87] hover:to-[#139bab] transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 px-6 py-3 rounded-xl font-semibold flex items-center gap-2"
                onClick={resetRazorpayKeys}
              >
                <span className="text-lg">💾</span>
                Save Changes
              </Button>
              <Button
                className="bg-gradient-to-r from-gray-400 to-gray-500 text-white hover:from-gray-500 hover:to-gray-600 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 px-6 py-3 rounded-xl font-semibold"
                onClick={() => {
                  setModal(false);
                  setIsDisabled(true);
                  setIsVerified(false);
                }}
              >
                Cancel
              </Button>
            </div>
          )}
        </DialogContent>
      ) : (
        //* if not verified then show them password input field
        <DialogContent
          aria-describedby={undefined}
          className="max-w-2xl border-[#139bab]/20"
        >
          <DialogHeader>
            <div className="bg-gradient-to-r from-orange-100 to-red-50 -m-6 mb-6 p-6 border-b border-orange-200">
              <DialogTitle className="flex items-center gap-3 text-2xl font-bold text-gray-800">
                <div className="w-10 h-10 bg-gradient-to-r from-orange-500 to-red-500 rounded-full flex items-center justify-center">
                  <FileSpreadsheet className="h-5 w-5 text-white" />
                </div>
                🔒 Security Verification
              </DialogTitle>
              <p className="text-gray-600 mt-2 ml-13">
                Enter your password to access Razorpay settings
              </p>
            </div>
          </DialogHeader>
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-orange-50 to-red-50 p-6 rounded-xl border border-orange-200">
              <Label className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <span className="text-xl">🔐</span>
                Enter Admin Password
              </Label>

              <div className="mb-4">
                <div className="bg-orange-100 border border-orange-300 px-4 py-3 rounded-xl flex items-center gap-3">
                  <span className="text-2xl">⚠️</span>
                  <div>
                    <p className="font-semibold text-orange-800">
                      Attempts Remaining
                    </p>
                    <p className="text-2xl font-bold text-orange-900">
                      {confirmationAttempts}
                    </p>
                  </div>
                </div>
              </div>

              <Input
                type="password"
                onChange={(e) => {
                  setPassword(e.target.value);
                }}
                className="w-full px-4 py-3 border-2 border-orange-300 rounded-xl focus:border-orange-500 focus:ring-4 focus:ring-orange-200 bg-white transition-all duration-300 text-lg"
                placeholder="Enter your admin password"
              />
            </div>
            {errorMessage && (
              <p
                // htmlFor="file-upload"
                className="text-red-500 px-2 py-1 rounded-lg bg-red-200 mt-5 w-fit font-medium"
              >
                {errorMessage}
              </p>
            )}

            {/* )} */}
          </div>
          <div className="flex flex-col sm:flex-row justify-end gap-3 pt-4">
            <Button
              className="bg-gradient-to-r from-emerald-500 to-emerald-600 text-white hover:from-emerald-600 hover:to-emerald-700 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 px-6 py-3 rounded-xl font-semibold flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
              onClick={confirmPassword}
              disabled={verifying}
            >
              {verifying ? (
                <>
                  <span className="animate-spin text-lg">🔄</span>
                  Verifying...
                </>
              ) : (
                <>
                  <span className="text-lg">✅</span>
                  Confirm Password
                </>
              )}
            </Button>
            <Button
              className="bg-gradient-to-r from-gray-400 to-gray-500 text-white hover:from-gray-500 hover:to-gray-600 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 px-6 py-3 rounded-xl font-semibold"
              onClick={() => {
                setModal(false);
                setIsVerified(false);
              }}
            >
              Cancel
            </Button>
          </div>
        </DialogContent>
      )}
    </Dialog>
  );
};

export default ViewAndUpdateRazorpayKeys;
