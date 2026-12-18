"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { MessageSquare, AlertCircle, Send } from "lucide-react";
import toast from "react-hot-toast";
import {
  getDetailedAnalysisUploadStatus,
  sendTestResultMessage,
} from "../../server/server.js";

type Props = {
  testName: string;
};

const SendTestResultSms: React.FC<Props> = ({ testName }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  const [alreadySent, setAlreadySent] = useState(false);
  const [isSending, setIsSending] = useState(false);

  // Check if SMS was already sent before opening the confirmation dialog
  const handleTriggerClick = async () => {
    setIsCheckingStatus(true);
    try {
      const response = await getDetailedAnalysisUploadStatus(testName);
      const sent = Boolean(response?.data?.service?.smsSent);
      setAlreadySent(sent);
      if (sent) {
        toast.error(
          "SMS has already been sent for this test. You can still send it again.",
        );
      }
    } catch (error) {
      console.error("Error checking SMS status:", error);
      setAlreadySent(false);
    } finally {
      setIsCheckingStatus(false);
      setIsOpen(true);
    }
  };

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) {
      setAlreadySent(false);
      setIsSending(false);
    }
  };

  const handleSend = async () => {
    setIsSending(true);
    try {
      const response = await sendTestResultMessage(testName);
      toast.success(response?.message || "SMS sent successfully");
      setIsOpen(false);
    } catch (error: any) {
      console.error("Error sending SMS:", error);
      const message =
        error?.response?.data?.message ||
        error?.message ||
        "Failed to send SMS. Please try again.";
      toast.error(message);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <>
      <Button
        size="sm"
        variant="outline"
        className="bg-purple-50 hover:bg-purple-100 text-purple-600 border-purple-200"
        onClick={handleTriggerClick}
        disabled={isCheckingStatus}
      >
        <MessageSquare className="h-4 w-4 mr-1" />
        {isCheckingStatus ? "Checking..." : "Send SMS"}
      </Button>
      <Dialog open={isOpen} onOpenChange={handleOpenChange}>
        <DialogContent aria-describedby={undefined} className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5" />
              Send Test Result SMS
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              Send the result SMS to all students for{" "}
              <span className="font-medium capitalize">{testName}</span>.
            </p>

            {alreadySent && (
              <Alert className="border-yellow-300 bg-yellow-50">
                <AlertCircle className="h-4 w-4 text-yellow-600" />
                <AlertDescription>
                  <p className="text-yellow-800">
                    SMS has already been sent for this test. You can still send
                    it again if needed.
                  </p>
                </AlertDescription>
              </Alert>
            )}

            <div className="flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => handleOpenChange(false)}
                disabled={isSending}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSend}
                disabled={isSending}
                className="bg-purple-600 hover:bg-purple-700"
              >
                {isSending ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4 mr-2" />
                    Send SMS
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default SendTestResultSms;
