"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, MessageSquareText } from "lucide-react";
import toast from "react-hot-toast";
import { fetchAllSessionsAndCurrentSession } from "@/server/sessions";
import { sendDueDateIncomingMessage } from "@/server/sendMessage";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSelector } from "react-redux";
import { RootState } from "@/components/redux/store";

interface SessionYear {
  _id: string;
  sessionYear: string;
}

interface SendFeeMessageDialogProps {
  batches: string[];
}

type SendTo = "ONLY_INCOMMING" | "BOTH";
type Course = "nurture" | "enthuse" | "achiever" | "cwnts";

const getBatchCourse = (batchName: string): Course | null => {
  const normalizedName = batchName.trim().toLowerCase();

  if (normalizedName.startsWith("mnp")) return "nurture";
  if (normalizedName.startsWith("mep")) return "enthuse";
  if (normalizedName.startsWith("maz")) return "achiever";
  if (normalizedName.startsWith("nts")) return "cwnts";
  return null;
};

export function SendFeeMessageDialog({ batches }: SendFeeMessageDialogProps) {
  const token = useSelector((state: RootState) => state.auth.token);
  const [isOpen, setIsOpen] = useState(false);
  const [daysLeft, setDaysLeft] = useState("7");
  const [course, setCourse] = useState<Course | "">("");
  const [sessionYears, setSessionYears] = useState<SessionYear[]>([]);
  const [sessionYear, setSessionYear] = useState("");
  const [selectedBatches, setSelectedBatches] = useState<string[]>([]);
  const [sendTo, setSendTo] = useState<SendTo>("ONLY_INCOMMING");
  const [isLoadingSessions, setIsLoadingSessions] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const batchesForCourse = useMemo(
    () => Array.from(new Set(batches.filter((batch) => batch.trim()))).sort(),
    [batches],
  );
  const availableBatches = useMemo(
    () =>
      course
        ? batchesForCourse.filter((batch) => getBatchCourse(batch) === course)
        : [],
    [batchesForCourse, course],
  );

  useEffect(() => {
    if (!isOpen) return;

    const loadSessionYears = async () => {
      setIsLoadingSessions(true);
      try {
        const response = await fetchAllSessionsAndCurrentSession();
        const sessions = response?.data?.ALL_SESSIONS;
        const validSessions = Array.isArray(sessions)
          ? sessions.filter(
              (session: unknown): session is SessionYear =>
                typeof session === "object" &&
                session !== null &&
                "_id" in session &&
                "sessionYear" in session &&
                typeof session._id === "string" &&
                typeof session.sessionYear === "string",
            )
          : [];

        if (!response?.success || validSessions.length === 0) {
          throw new Error("No session years are available");
        }

        setSessionYears(validSessions);
        const currentSessionYear =
          response.data?.CURRENT_SESSION?.sessionYear?.sessionYear;
        setSessionYear(
          validSessions.some(
            (session) => session.sessionYear === currentSessionYear,
          )
            ? currentSessionYear
            : validSessions[0].sessionYear,
        );
      } catch (error) {
        console.error("Failed to fetch session years:", error);
        toast.error("Failed to load session years");
      } finally {
        setIsLoadingSessions(false);
      }
    };

    setDaysLeft("7");
    setSessionYears([]);
    setSessionYear("");
    setCourse("");
    setSelectedBatches([]);
    setSendTo("ONLY_INCOMMING");
    void loadSessionYears();
  }, [isOpen]);

  const handleOpenChange = (open: boolean) => {
    if (isSending) return;
    setIsOpen(open);
  };

  const toggleBatch = (batch: string, checked: boolean | "indeterminate") => {
    setSelectedBatches((current) => {
      if (checked) {
        if (current.length >= 10) {
          toast.error("You can select up to 10 batches");
          return current;
        }
        return [...current, batch];
      }
      return current.filter((selected) => selected !== batch);
    });
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const parsedDaysLeft = Number(daysLeft);
    if (!Number.isInteger(parsedDaysLeft) || parsedDaysLeft < 0) {
      toast.error("Days left must be a whole number greater than or equal to 0");
      return;
    }
    if (!sessionYear) {
      toast.error("Please select a session year");
      return;
    }
    if (selectedBatches.length === 0) {
      toast.error("Please select at least one batch");
      return;
    }
    if (selectedBatches.length > 10) {
      toast.error("You can select up to 10 batches");
      return;
    }
    if (!token) {
      toast.error("Your session is missing an API token. Please log in again.");
      return;
    }

    setIsSending(true);
    try {
      const response = await sendDueDateIncomingMessage(
        {
          days_left: parsedDaysLeft,
          batches: selectedBatches.map((batch) => batch.trim().toUpperCase()),
          session_year: sessionYear,
          send_to: sendTo,
        },
        token,
      );

      if (response?.success === false) {
        toast.error(response.message || "Failed to send fee message");
        return;
      }

      toast.success(response?.message || "Fee message sent successfully");
      setIsOpen(false);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to send fee message";
      console.error("Failed to send fee message:", message);
      toast.error(message);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <Button
        type="button"
        variant="outline"
        onClick={() => setIsOpen(true)}
        className="border-blue-600 text-blue-700 hover:bg-blue-50"
      >
        <MessageSquareText className="mr-2 h-4 w-4" />
        Send Fee Message
      </Button>
      <DialogContent
        aria-describedby={undefined}
        className="max-h-[90vh] overflow-y-auto sm:max-w-lg"
      >
        <DialogHeader>
          <DialogTitle>Send Fee Message</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="fee-message-days-left">Days Left</Label>
            <Input
              id="fee-message-days-left"
              type="number"
              min="0"
              step="1"
              required
              value={daysLeft}
              onChange={(event) => setDaysLeft(event.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="fee-message-session-year">Session Year</Label>
            <select
              id="fee-message-session-year"
              required
              disabled={isLoadingSessions || sessionYears.length === 0}
              value={sessionYear}
              onChange={(event) => setSessionYear(event.target.value)}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="">
                {isLoadingSessions
                  ? "Loading session years..."
                  : "Select session year"}
              </option>
              {sessionYears.map((session) => (
                <option key={session._id} value={session.sessionYear}>
                  {session.sessionYear}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="fee-message-course">Course</Label>
            <select
              id="fee-message-course"
              required
              value={course}
              onChange={(event) => {
                setCourse(event.target.value as Course | "");
                setSelectedBatches([]);
              }}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="">Select course</option>
              <option value="nurture">Nurture</option>
              <option value="enthuse">Enthuse</option>
              <option value="achiever">Achiever</option>
              <option value="cwnts">CWNTS</option>
            </select>
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">
              Batches ({selectedBatches.length}/10)
            </legend>
            <div className="max-h-48 space-y-2 overflow-y-auto rounded-md border p-3">
              {!course ? (
                <p className="text-sm text-muted-foreground">
                  Select a course to view its batches.
                </p>
              ) : availableBatches.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No batches are available.
                </p>
              ) : (
                availableBatches.map((batch) => {
                  const checked = selectedBatches.includes(batch);
                  return (
                    <label
                      key={batch}
                      className="flex cursor-pointer items-center gap-2 text-sm"
                    >
                      <Checkbox
                        checked={checked}
                        disabled={!checked && selectedBatches.length >= 10}
                        onCheckedChange={(value) => toggleBatch(batch, value)}
                      />
                      <span>{batch}</span>
                    </label>
                  );
                })
              )}
            </div>
          </fieldset>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Send To</legend>
            <div className="flex flex-col gap-2 sm:flex-row sm:gap-6">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  name="fee-message-send-to"
                  value="ONLY_INCOMMING"
                  checked={sendTo === "ONLY_INCOMMING"}
                  onChange={() => setSendTo("ONLY_INCOMMING")}
                />
                Only Incoming
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  name="fee-message-send-to"
                  value="BOTH"
                  checked={sendTo === "BOTH"}
                  onChange={() => setSendTo("BOTH")}
                />
                Both
              </label>
            </div>
          </fieldset>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSending}
              onClick={() => setIsOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSending || isLoadingSessions}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {isSending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Send Message
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
