import React from "react";
import Image from "next/image";
import { StudentInfoProps } from "./types";
import { ColorLegend } from "./ColorLegend";

export const StudentInfo: React.FC<StudentInfoProps> = ({ student }) => {
  if (!student) return null;

  return (
    <div className="w-full flex flex-row gap-3 justify-between mx-auto  rounded-xl shadow p-3 mb-3 ">
      <div className="flex flex-row justify-between bg-cyan-50 px-10 gap-5 items-center rounded-lg">
        <div className="p-4 rounded bg-cyan-50">
          <p>
            <b>Name:</b> {student?.name?.toUpperCase() || "N/A"}
          </p>
          <p>
            <b>Roll No:</b> {student.rollNo}
          </p>
          <p>
            <b>Batch:</b> {student.batch}
          </p>
          <p>
            <b>Course:</b> {student?.course?.toUpperCase() ?? "N/A"}
          </p>
          <p>
            <b>T-Shirt Size:</b> {student.tShirtSize || "N/A"}
          </p>
          <p>
            <b>Medium:</b> {student?.medium?.toUpperCase() ?? "N/A"}
          </p>
        </div>
        <div>
          <Image
            src={student?.image?.url || "https://placehold.co/200x200/png"}
            alt={student.name}
            className="w-[100px] h-[100px] rounded-lg"
            width={100}
            height={100}
            style={{
              width: "100px !important",
              height: "100px !important",
            }}
          />
        </div>
      </div>
      <ColorLegend />
    </div>
  );
};
