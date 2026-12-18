import {
  AllSessions,
  CreateNewSession,
  Session,
  SessionDatabaseManager,
  SessionDatabaseManagerString,
  UpdateYearDetail,
} from "@/types/SessionDetails";
import React, { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  createNewSessionYearAPI,
  fetchAllSessionsAndCurrentSession,
  updatCourseSessionYear,
  updateCurrentSessionAPI,
  updateSessionYearDetails,
} from "@/server/sessions";
import AlertSubmitter from "@/server/confirmAlert";
import "react-confirm-alert/src/react-confirm-alert.css"; // Import css
import {
  ArrowUp01,
  BookUser,
  CalendarDays,
  CalendarRange,
  CalendarSearch,
  Check,
  CircleX,
  Edit3,
  Eye,
  Hash,
  IndianRupee,
  LibraryBig,
  NotebookTabs,
  Pencil,
  Pin,
  Save,
  School2,
  Settings,
  WaypointsIcon,
  X,
} from "lucide-react";
import ConfirmUpdateSessionDetailsDialog from "../ConfirmUpdateSessionDetailsDialog";
import { Button } from "@/components/ui/button";
import { Counter } from "@/types/counters";
import ViewUpdateSessionYearAndRollNumberSeries from "./ViewUpdateSessionYearAndRollNumberSeries";
// import { Button } from "react-day-picker";

const CurrentSessionDetails = () => {
  const [sessionDetails, setSessionDetails] =
    useState<SessionDatabaseManager | null>(null);
  const [allSessions, setAllSessions] = useState<Session[]>([]);
  const [counters, setCounter] = useState<Counter[]>([]);
  const [createNewSession, setCreateNewSession] = useState<CreateNewSession>({
    sessionYear: "",
    counter: 0,
    rollNumberPrefix: 0,
  });
  const [updateCourseSessionYear, setUpdateCourseSessionYear] = useState<{
    type: String;
    details: UpdateYearDetail | null;
    update: UpdateYearDetail | null;
  }>();
  // const [currentSession, setCurrentSessin] = useState<string>();
  const [loading, setLoading] = useState<boolean>(false);
  const [updateSessionYear, setUpdateSessionYear] = useState<boolean>(false);
  const [isPWDVerified, setIsPWDVerified] = useState<boolean>(false);

  //! Modal opener
  // const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [updated, setIsUpdated] = useState<number>(0);

  // const ref = useRef<HTMLInputElement>(null);
  const [showModal, setShowModal] = useState(false);
  const [updateCurrentSession, setUpdateCurrentSession] = useState<string>();

  const [sessionSubmission, setSessionSubmission] =
    useState<SessionDatabaseManagerString>({
      sessionYear: "",
      sessionYearForFormSubmissions: "",
      sessionYearForDataFetch: "",
      formSubmissionSessionYears: null,
      rollNumberPrefix: 0,
      totalFees: {
        nurture: 0,
        achiever: 0,
        enthuse: 0,
        formFee: 0,
        nts_fees: 0,
      },
    });

  useEffect(() => {
    const fetchSessionsAndSettings = async () => {
      try {
        setLoading(true);
        const response = await fetchAllSessionsAndCurrentSession();
        setSessionDetails(response.data.CURRENT_SESSION);
        console.log(response);

        setAllSessions([...response.data.ALL_SESSIONS]);
        setCounter([...response.data.counters]);
        // setCurrentSessin(response.data.CURRENT_SESSION.sessionYear._id);
        setSessionSubmission({
          sessionYear: response.data.CURRENT_SESSION.sessionYear._id,
          sessionYearForFormSubmissions:
            response.data.CURRENT_SESSION.sessionYearForFormSubmissions._id,
          sessionYearForDataFetch:
            response.data.CURRENT_SESSION.sessionYearForDataFetch._id,
          formSubmissionSessionYears:
            response.data.CURRENT_SESSION.formSubmissionSessionYears,
          rollNumberPrefix: response.data.CURRENT_SESSION.rollNumberPrefix,
          totalFees: {
            nurture: response.data.CURRENT_SESSION.totalFees.nurture,
            achiever: response.data.CURRENT_SESSION.totalFees.achiever,
            enthuse: response.data.CURRENT_SESSION.totalFees.enthuse,
            formFee: response.data.CURRENT_SESSION.totalFees.formFee,
            nts_fees: response.data.CURRENT_SESSION.totalFees.nts_fees,
          },
        });
      } catch (err: any) {
        console.log(err);
        toast.error("Unable to fetch session and setting details");
        // console.log();
      } finally {
        setLoading(false);
      }
    };
    fetchSessionsAndSettings();
  }, [updated]);
  // console.log(allSessions);
  // console.log(sessionDetails);

  const handleUpdateCurrentSession = async () => {
    // console.log(sessionSubmission.sessionYear, sessionDetails?.sessionYear._id);
    try {
      if (!updateCurrentSession) {
        toast.error("Please select a session year");
        return;
      }
      updateCurrentSessionAPI(updateCurrentSession);
      setIsUpdated((prev) => prev + 1);
      toast.success("Current Session year updated");
      setUpdateSessionYear(false);
    } catch (error: any) {
      toast.error(
        error.response.data.message || "Unable to update session details",
      );
    }
  };

  const handleAddNewSessionYear = async () => {
    // if (ref.current) {
    // const data = { sessionName: ref.current?.value };
    // console.log(createNewSession);
    // return;

    try {
      const response = await AlertSubmitter(
        "Confirm Your Action",
        "Are you sure you want to add new session year",
        createNewSession,
        createNewSessionYearAPI,
      );
      // console.log(response);

      if (response) {
        setAllSessions(response);
        toast.success("Session year added");
        setCreateNewSession({
          sessionYear: "",
          counter: 0,
          rollNumberPrefix: 0,
        });
      }
    } catch (error: any) {
      console.log(error);
      toast.error(
        error?.response?.data?.message || "Unable to add new session year",
      );
    }
    // }
  };

  const handleCouseSessionYearChange = (e: any, type: string) => {
    // const select_event = e.target as HTMLSelectElement;
    // console.log(e.target.value);

    const session = allSessions.find((sess) => sess._id === e.target.value);
    setUpdateCourseSessionYear({
      type,
      details: sessionSubmission?.formSubmissionSessionYears?.nurture,
      update: session as UpdateYearDetail,
    });

    setSessionSubmission((prev) => ({
      ...prev,
      formSubmissionSessionYears: {
        ...prev.formSubmissionSessionYears,
        [`${type}`]: session,
      },
    }));
  };

  const udateCourseSessionYearChange = async () => {
    try {
      const response = await updatCourseSessionYear(
        updateCourseSessionYear?.update?._id,
        updateCourseSessionYear?.type,
      );

      console.log(response);
      setUpdateCourseSessionYear({
        type: "",
        details: null,
        update: null,
      });
      toast.success("Session Year Updated For The Selected Course");

      return;
    } catch (error: any) {
      toast.error(error?.response?.data?.message ?? "something went wrong");
    }
  };

  // console.log(createNewSession);
  useEffect(() => {
    console.log("STATE CHANGED:", createNewSession);
  }, [createNewSession]);

  return (
    <div className="w-full space-y-8">
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        {/* Session Management Card */}
        <div className="bg-white/90 backdrop-blur-sm rounded-2xl border border-[#139bab]/20 overflow-hidden">
          <div className="bg-brand-n p-6">
            <h2 className="text-2xl font-bold text-white mb-2 flex flex-row gap-3">
              <CalendarRange size={20} /> Session Management
            </h2>
            <p className="text-white text-sm">
              Add new session years and manage existing ones
            </p>
          </div>

          <div className="p-6 space-y-6">
            <div className="space-y-4">
              <div className="space-y-4">
                <div className="grid  grid-cols-1 gap-2">
                  {/* session year input field */}
                  <div>
                    <label
                      htmlFor="session-year"
                      className="text-lg font-semibold text-gray-800 flex items-center gap-2"
                    >
                      <LibraryBig />
                      Enter Session Year
                    </label>
                    <input
                      // ref={ref}
                      value={createNewSession.sessionYear}
                      onChange={(e) => {
                        setCreateNewSession((prev) => {
                          if (!prev) return prev;

                          return { ...prev, sessionYear: e.target.value };
                        });
                      }}
                      type="text"
                      id="session-year"
                      placeholder="e.g., 2025–2026"
                      className="w-full px-4 py-3 text-lg rounded-xl border-2 border-[#139bab]/20 focus:outline-none focus:ring-4 focus:ring-[#139bab]/20 focus:border-[#139bab] bg-gradient-to-r from-white to-[#139bab]/5 placeholder-gray-400 transition-all duration-300"
                    />
                  </div>
                  {/* rollnumber counter  */}
                  <div className="hidden">
                    <label
                      htmlFor="session-year"
                      className="text-lg font-semibold text-gray-800 flex items-center gap-2"
                    >
                      <ArrowUp01 />
                      Enter Roll No. Prefix
                    </label>
                    <input
                      type="number"
                      placeholder="e.g., 10001"
                      value={createNewSession.rollNumberPrefix}
                      onChange={(e) => {
                        setCreateNewSession((prev) => {
                          if (!prev) return prev;

                          return {
                            ...prev,
                            rollNumberPrefix: e.target.valueAsNumber,
                          };
                        });
                      }}
                      className="w-full px-4 py-3 text-lg rounded-xl border-2 border-[#139bab]/20 focus:outline-none focus:ring-4 focus:ring-[#139bab]/20 focus:border-[#139bab] bg-gradient-to-r from-white to-[#139bab]/5 placeholder-gray-400 transition-all duration-300"
                    />
                  </div>
                  {/* rollNo prefix  */}
                  <div className="hidden">
                    <label
                      htmlFor="session-year"
                      className="text-lg font-semibold text-gray-800 flex items-center gap-2"
                    >
                      <WaypointsIcon />
                      Enter Roll No. Counter
                    </label>
                    <input
                      type="number"
                      placeholder="e.g., 26"
                      value={createNewSession.counter}
                      onChange={(e) => {
                        setCreateNewSession((prev) => {
                          if (!prev) return prev;
                          return {
                            ...prev,
                            counter: e.target.valueAsNumber,
                          };
                        });
                      }}
                      className="w-full px-4 py-3 text-lg rounded-xl border-2 border-[#139bab]/20 focus:outline-none focus:ring-4 focus:ring-[#139bab]/20 focus:border-[#139bab] bg-gradient-to-r from-white to-[#139bab]/5 placeholder-gray-400 transition-all duration-300"
                    />
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    onClick={handleAddNewSessionYear}
                    // disabled={
                    //   !createNewSession?.counter ||
                    //   !createNewSession?.rollNumberPrefix ||
                    //   !createNewSession?.sessionYear
                    // }
                    className="flex justify-center items-center gap-2 px-6 py-3 text-white bg-brand-n hover:bg-brand-d content-center active:scale-95 rounded-xl transition-all duration-300 shadow-lg hover:shadow-xl font-semibold transform hover:-translate-y-0.5"
                  >
                    <CalendarRange size={20} /> Add Session
                  </button>
                  <button
                    onClick={() => {
                      setShowModal(true);
                    }}
                    className="flex justify-center items-center gap-2 px-6 py-3 text-white bg-green-600 hover:bg-green-700 active:scale-95 rounded-xl transition-all duration-300 shadow-lg hover:shadow-xl font-semibold transform hover:-translate-y-0.5"
                  >
                    <Eye /> View All Sessions
                  </button>
                </div>
              </div>
            </div>
          </div>
          {showModal && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-2xl shadow-2xl border border-[#139bab]/20 w-full max-w-4xl max-h-[80vh] overflow-hidden">
                {/* Modal Header */}
                <div className="bg-gradient-to-r from-[#139bab] to-[#0d7a87] p-6 flex justify-between items-center">
                  <div>
                    <h3 className="text-2xl font-bold text-white">
                      📋 All Session Years
                    </h3>
                    <p className="text-[#139bab]/20 text-sm mt-1">
                      Complete list of session years
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setShowModal(false);
                    }}
                    className="p-2 hover:bg-white/20 rounded-xl transition-colors duration-300"
                  >
                    <CircleX size={32} className="text-white" />
                  </button>
                </div>

                {/* Modal Content */}
                <div className="p-6">
                  {allSessions.length > 0 ? (
                    <div className="grid grid-cols-1 gap-4 max-h-96 overflow-y-auto pr-2">
                      <table className="table-auto w-full rounded-sm">
                        <thead className="bg-cyan-300 ">
                          <tr className="px-20 rounded-sm">
                            <td>S.N.</td>
                            <td>Name</td>
                            <td>Roll No.</td>
                            <td>Roll No. Prefix</td>
                          </tr>
                        </thead>
                        <tbody>
                          {allSessions.map((sess, idx) => {
                            return (
                              <tr className="bg-cyan-50" key={idx}>
                                <td>{idx + 1}</td>
                                <td>{sess.sessionYear}</td>
                                <td>{sess?.counter ?? "N/A"}</td>
                                <td>{sess?.rollNumberPrefix ?? "N/A"}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <div className="text-6xl mb-4">📅</div>
                      <p className="text-gray-500 text-lg">No sessions found</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Current Session Display */}
        <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl border border-[#139bab]/20 overflow-hidden">
          {updateSessionYear ? (
            <div className="bg-gradient-to-r from-[#139bab]/10 to-blue-50 p-6">
              <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
                <Settings size={20} />
                Update Current Session
              </h3>

              <div className="space-y-6">
                <div className="bg-white/80 backdrop-blur-sm p-4 rounded-xl border border-[#139bab]/20">
                  <label
                    htmlFor="sessionYear"
                    className="block text-lg font-semibold text-[#139bab] mb-3"
                  >
                    Select Session Year
                  </label>
                  <div className="relative">
                    <select
                      id="sessionYear"
                      className="w-full rounded-xl border-2 border-[#139bab]/20 bg-white text-gray-900 py-3 px-4 focus:ring-4 focus:ring-[#139bab]/20 focus:border-[#139bab] outline-none text-lg font-medium transition-all duration-300"
                      defaultValue={sessionDetails?.sessionYear._id}
                      onChange={(e) => {
                        setUpdateCurrentSession(e.target.value);
                      }}
                    >
                      <option value="">Select Session Year</option>
                      {allSessions.length > 0 &&
                        allSessions.map((sess, index) => (
                          <option key={index} value={sess._id}>
                            {sess.sessionYear}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row justify-end gap-3 pt-4">
                  {/* <ConfirmUpdateSessionDetailsDialog
                    viewModal={isAddDialogOpen}
                    setModal={setIsAddDialogOpen}
                    handleUpdateSessionDetails={handleUpdateSessionDetails}
                    /> */}
                  <button
                    onClick={() => {
                      handleUpdateCurrentSession();
                      // setUpdateSessionYear(false);
                    }}
                    className="flex items-center justify-center gap-2 bg-brand-n to-gray-500 text-white font-semibold py-3 px-6 rounded-xl hover:bg-brand-d transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                  >
                    <Save size={18} />
                    Save
                  </button>
                  <button
                    onClick={() => setUpdateSessionYear(false)}
                    className="flex items-center justify-center gap-2 bg-red-600 text-white font-semibold py-3 px-6 rounded-xl hover:bg-red-700 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                  >
                    <CircleX />
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div>
              <div className="bg-gradient-to-r from-[#139bab]/10 to-blue-50 p-6">
                <h3 className="text-xl font-bold text-gray-800 mb-2 flex items-center gap-2">
                  <span className="text-2xl">📅</span>
                  Current Session
                </h3>
                <p className="text-gray-600 text-sm">
                  Active session year for the system
                </p>
              </div>

              <div className="p-6 space-y-6">
                <div className="text-center">
                  <div className="bg-gradient-to-r from-[#139bab]/5 to-blue-50 p-6 rounded-2xl border border-[#139bab]/20">
                    <div className="w-16 h-16 bg-gradient-to-r from-[#139bab] to-[#0d7a87] rounded-full flex items-center justify-center mx-auto mb-4">
                      <CalendarDays size={32} className="text-white" />
                    </div>
                    <h4 className="text-2xl font-bold text-[#139bab] mb-2">
                      {sessionDetails?.sessionYear.sessionYear || "N/A"}
                    </h4>
                    <p className="text-gray-600">Current Active Session</p>
                  </div>
                </div>

                <button
                  onClick={() => setUpdateSessionYear(true)}
                  className="w-full bg-gradient-to-r from-[#139bab] to-[#0d7a87] text-white font-semibold py-3 px-6 rounded-xl hover:from-[#0d7a87] hover:to-[#139bab] transition-all duration-300 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 flex items-center justify-center gap-2"
                >
                  <Edit3 size={20} />
                  Update Current Session
                </button>

                {sessionDetails?.updatedAt && (
                  <div className="text-center text-sm text-gray-500 bg-gray-50 p-3 rounded-xl">
                    <span className="text-xs">⏰</span> Last updated:{" "}
                    <span className="font-semibold text-[#139bab]">
                      {new Date(sessionDetails?.updatedAt).toLocaleDateString(
                        "en-IN",
                      )}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Session Details Panel */}
      <div className="w-full">
        {/* {updateSessionYear ? ( */}
        <div className="bg-white/90 backdrop-blur-sm rounded-2xl border border-[#139bab]/20 overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#139bab]/10 to-blue-50 p-6 border-b border-[#139bab]/20">
            <h2 className="text-2xl font-bold text-gray-800 mb-2 flex items-center gap-3">
              <div className=" bg-brand-n rounded-full flex items-center justify-center">
                {/* <span className="text-white text-xl">⚙️</span> */}
                <Settings className="text-white" />
              </div>
              Admission Configuration
            </h2>
            <p className="text-gray-600 ml-13">Configure form submissions</p>
          </div>
        </div>
        <div className="flex flex-row gap-4 flex-wrap items-center justify-center my-12">
          {[
            {
              sessionYear:
                sessionSubmission?.formSubmissionSessionYears?.nurture
                  ?.sessionYear,
              course: "nurture",
              sessionYearId:
                sessionSubmission?.formSubmissionSessionYears?.nurture
                  ?.sessionYear?._id,
            },
            {
              sessionYear:
                sessionSubmission?.formSubmissionSessionYears?.enthuse
                  ?.sessionYear,
              course: "enthuse",
              sessionYearId:
                sessionSubmission?.formSubmissionSessionYears?.enthuse
                  ?.sessionYear?._id,
            },
            {
              sessionYear:
                sessionSubmission?.formSubmissionSessionYears?.achiever
                  ?.sessionYear,
              course: "achiever",
              sessionYearId:
                sessionSubmission?.formSubmissionSessionYears?.achiever
                  ?.sessionYear?._id,
            },
            {
              sessionYear:
                sessionSubmission?.formSubmissionSessionYears?.nts?.nts,
              course: "nts",
              sessionYearId:
                sessionSubmission?.formSubmissionSessionYears?.nurture
                  ?.sessionYear?._id,
            },
          ].map((sessionYear) => (
            <ViewUpdateSessionYearAndRollNumberSeries
              counters={counters}
              sessions={allSessions}
              courseName={sessionYear.course}
              courseSessionId={sessionYear.sessionYearId}
              currentSessionYear={sessionYear.sessionYear}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default CurrentSessionDetails;
