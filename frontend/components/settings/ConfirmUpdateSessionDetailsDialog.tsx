"use client";
import React, { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTrigger,
} from "../ui/dialog";
import { Button } from "../ui/button";
import { FileSpreadsheet, PawPrint, Upload } from "lucide-react";
import { DialogTitle } from "@radix-ui/react-dialog";
import { Label } from "../ui/label";
import { Input } from "../ui/input";
import { verifySuperAdminPassword } from "@/server/sessions";
import { useRouter } from "next/navigation";

type Props = {
  viewModal: boolean;
  setModal: React.Dispatch<React.SetStateAction<boolean>>;
  onUploadSuccess?: () => void;
  handleUpdateSessionDetails: () => Promise<void>;
};

const ConfirmUpdateSessionDetailsDialog: React.FC<Props> = ({
  viewModal,
  setModal,
  handleUpdateSessionDetails,
}) => {
  const [password, setPassword] = useState<string>();
  const [verifying, setVerifying] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>();
  const [confirmationAttempts, setConfirmationAttemps] = useState<number>(3);
  const router = useRouter();
  const confirmPassword = async () => {
    try {
      if (!password) {
        setErrorMessage("Please Enter password to verify");
        return;
      }
      if (confirmationAttempts > 0) {
        setVerifying(true);

        const response = await verifySuperAdminPassword({ password: password });
        console.log(response);
        // console.log(sessionSubmission);
        // setIsPWDVerified(true);
        await handleUpdateSessionDetails();
        setModal(false);
      }
    } catch (error: any) {
      setErrorMessage(error?.response?.data?.message || "Verification failed");
      setConfirmationAttemps((prev) => {
        return prev - 1;
      });
    } finally {
      setVerifying(false);
    }
  };

  useEffect(() => {
    if (confirmationAttempts < 1) {
      localStorage.removeItem("auth_token");
      localStorage.removeItem("cw-user-data");
      router.push("/");
      location.reload();
    }
  }, [confirmationAttempts]);

  return (
    <Dialog open={viewModal} onOpenChange={setModal}>
      <DialogTrigger asChild>
        <Button
          className="bg-gradient-to-r from-[#139bab] to-[#0d7a87] text-white hover:from-[#0d7a87] hover:to-[#139bab] transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 px-6 py-3 rounded-xl font-semibold flex items-center gap-2"
          onClick={() => setModal(true)}
        >
          <Upload className="h-4 w-4" />
          ⚙️ Update Session Year
        </Button>
      </DialogTrigger>
      <DialogContent
        aria-describedby={undefined}
        className="max-w-2xl border-[#139bab]/20"
      >
        <DialogHeader>
          <div className="bg-gradient-to-r from-[#139bab]/10 to-blue-50 -m-6 mb-6 p-6 border-b border-[#139bab]/20">
            <DialogTitle className="flex items-center gap-3 text-2xl font-bold text-gray-800">
              <div className="w-10 h-10 bg-gradient-to-r from-[#139bab] to-[#0d7a87] rounded-full flex items-center justify-center">
                <FileSpreadsheet className="h-5 w-5 text-white" />
              </div>
              🔒 Security Verification
            </DialogTitle>
            <p className="text-gray-600 mt-2 ml-13">
              Confirm your identity to update session details
            </p>
          </div>
        </DialogHeader>
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-[#139bab]/5 to-blue-50 p-6 rounded-xl border border-[#139bab]/20">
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
              className="w-full px-4 py-3 border-2 border-[#139bab]/20 rounded-xl focus:border-[#139bab] focus:ring-4 focus:ring-[#139bab]/20 bg-white transition-all duration-300 text-lg"
              placeholder="Enter your admin password"
            />
          </div>
          {errorMessage && (
            <div className="bg-red-50 border border-red-200 p-4 rounded-xl flex items-center gap-3">
              <span className="text-2xl">❌</span>
              <div>
                <p className="font-semibold text-red-800">
                  Verification Failed
                </p>
                <p className="text-red-600">{errorMessage}</p>
              </div>
            </div>
          )}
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
                Confirm & Update
              </>
            )}
          </Button>
          <Button
            className="bg-gradient-to-r from-gray-400 to-gray-500 text-white hover:from-gray-500 hover:to-gray-600 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 px-6 py-3 rounded-xl font-semibold"
            onClick={() => {
              setModal(false);
            }}
          >
            Cancel
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ConfirmUpdateSessionDetailsDialog;
