import { Button } from "@/components/ui/button";
import { Counter } from "@/types/counters";
import { Session } from "@/types/SessionDetails";
import { CalendarSearch, Pin, School2 } from "lucide-react";
import React, { useState } from "react";

type Props = {
  counters: Counter[];
  sessions: Session[];
  courseName: string;
  courseSessionId: string;
  currentSessionYear: string;
};

const ViewUpdateSessionYearAndRollNumberSeries: React.FC<Props> = ({
  counters,
  sessions,
  courseName,
  courseSessionId,
  currentSessionYear,
}) => {
  const [updateCourseSessionYear, setUpdateCourse] = useState<string>();

  return (
    <div>
      <div className="p-4 bg-cyan-50 text-black w-fit rounded-xl border-2 border-cyan-800 min-w-[400px]">
        <h2 className="font-bold flex items-center justify-start px-2 gap-2 text-xl text-center py-2 bg-cyan-600 text-white rounded-xl border-2 border-white">
          <School2 size={24} />: <span>{courseName?.toUpperCase()}</span>
        </h2>
        <div>
          <h3 className="font-semibold text-lg flex flex-row gap-2 my-4 text-brand-d">
            <CalendarSearch /> Session Year: {currentSessionYear ?? "-"}
          </h3>
        </div>

        {updateCourseSessionYear === "nurture" ? (
          <div className="flex flex-row items-center justify-between">
            <div className="flex flex-row items-center justify-center">
              <select
                className="px-4 py-2 bg-brand-n border-2 border-brand-d rounded-sm text-white"
                // onChange={(e) => {
                //   handleCouseSessionYearChange(e, "nurture");
                // }}
              >
                {Array.isArray(sessions) &&
                  sessions.map((sess, idx) => (
                    // <>
                    <option key={idx} value={sess._id}>
                      {sess.sessionYear}
                    </option>
                    // </>
                  ))}
              </select>
            </div>
            <div className="flex flex-row items-center justify-center gap-4">
              <Button
                // onClick={udateCourseSessionYearChange}
                className="bg-green-600 hover:bg-green-700"
              >
                Save
              </Button>
              <Button
                className="bg-red-600 hover:bg-red-700"
                // onClick={() => {
                //   setUpdateCourseSessionYear({
                //     type: "",
                //     details: null,
                //     update: null,
                //   });
                // }}
              >
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <Button
            className="bg-brand-n flex flex-row gap-2 items-center justify-start hover:bg-brand-d text-white font-bold"
            onClick={() => {
              // setUpdateCourseSessionYear({
              //   type: "nurture",
              //   details: sessionSubmission?.formSubmissionSessionYears?.nurture,
              //   update: sessionSubmission?.formSubmissionSessionYears?.nurture,
              // });
            }}
          >
            <Pin size={24} /> Update Session Year & Roll Number Series
          </Button>
        )}
      </div>
    </div>
  );
};

export default ViewUpdateSessionYearAndRollNumberSeries;
