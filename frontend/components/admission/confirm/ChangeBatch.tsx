import { useAppSelector } from "@/components/redux/hooks";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { updateStudentStatus } from "@/server/update-students";
import { Batch, PhaseAndBatch, PhaseDates, Phases } from "@/types/Batch";
// import { UpdateBatchAndStatusType } from "@/types/update-student-f-1";
// import { Users } from "lucide-react";
import React, { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";

type Props = {
  course: "achiever" | "nurture" | "enthuse" | "cw-nts" | "study-material";
  batch: string;
  response: React.Dispatch<React.SetStateAction<any>>;
  rollNo: number;
};

const ChangeBatch: React.FC<Props> = ({ course, batch, response, rollNo }) => {
  const [batchOptions, setBatchOptions] = useState<string[]>([]); // nurture and enthuse
  const [batchOptionsAchiever, setBatchOptionsAchiever] = useState<
    PhaseAndBatch[]
  >([]); // nurture and enthuse

  // fetch batches from redux
  const BATCHES = useAppSelector((state) => state.batches);

  // console.log(BATCHES);
  const [selectedBatch, setSelectedBatch] = useState<string>(batch);

  const fetchBatches = useCallback(() => {
    const nurtureEnthuseBatches: string[] = [];
    if (course === "nurture" || course === "enthuse") {
      BATCHES.filter((batch: Batch) =>
        course === "nurture"
          ? batch.name.toLowerCase().includes("mnp")
          : batch.name.toLowerCase().includes("mep"),
      ).map((batch: Batch) => {
        nurtureEnthuseBatches.push(batch.name);
      });
      setBatchOptions([...nurtureEnthuseBatches]);
    } else if (course === "achiever") {
      const phaseMap: { [key: string]: Batch[] } = {};
      BATCHES.filter((batch: Batch) => batch.name.toLowerCase().includes("maz"))
        .sort((a: Batch, b: Batch) => (a?.priority || 0) - (b?.priority || 0))
        .forEach((b: Batch) => {
          const name = b.name.split("-")[0].trim(); // Assuming phase is the first part of the batch name
          const PHASE = Phases[name.charAt(name.length - 1).toLowerCase()]; // Extract phase (last character)

          if (phaseMap[PHASE]) {
            phaseMap[PHASE].push(b);
          } else {
            phaseMap[PHASE] = [b];
          }
        });

      const achieverOptions = Object.keys(phaseMap).map((phase) => ({
        phase,
        batches: phaseMap[phase],
      }));

      setBatchOptionsAchiever(achieverOptions);
    } else {
      setBatchOptions([]);
      setBatchOptionsAchiever([]);
    }
  }, []);

  // fetchBatches();
  useEffect(() => {
    fetchBatches();
  }, [course, BATCHES]);

  const handleChangeBatch = async () => {
    try {
      if (
        !selectedBatch ||
        !batch ||
        batch?.toLowerCase() === selectedBatch?.toLowerCase()
      ) {
        // return;
        toast.error("Please select a different batch");
        return;
      }
      const payload = { rollNumber: rollNo, batch: selectedBatch };
      const response = await updateStudentStatus(payload);

      if (response?.success) {
        toast.success("Batch changed successfully");
      }
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Error changing batch");
    }
  };

  return (
    <div className="flex flex-col gap-4 justify-start items-start my-8">
      <div className="bg-white text-center flex items-center justify-center flex-row w-full px-2 py-2 rounded-lg border-black border-2 ">
        {/* <span className="font-bold text-md text-gray-700 me-4">BATCH:</span> */}
        <span className="text-4xl text-center font-bold text-brand-d">
          {rollNo} | {selectedBatch?.toUpperCase() || "N/A"}
        </span>
      </div>
      <div className="flex flex-row gap-4 justify-start items-start ">
        <div className="w-[70%]">
          {["nurture", "enthuse"].includes(course) ? (
            <Select
              value={selectedBatch || ""}
              onValueChange={(value) => {
                setSelectedBatch(value);
                response((state: any) => ({
                  ...state,
                  batch: selectedBatch,
                }));
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder={`Select Batch To Change`} />
              </SelectTrigger>
              <SelectContent>
                {batchOptions?.map((option) => (
                  <SelectItem key={option} value={option}>
                    <div className="flex items-center space-x-2">
                      <span>{option}</span>
                      {/* {field.key === "status" && ( */}
                      <span className={`px-1 py-0.5 rounded text-xs`}>●</span>
                      {/* )} */}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            // <>
            <Select
              value={selectedBatch || ""}
              onValueChange={(value) => {
                setSelectedBatch(value);
                response((state: any) => ({
                  ...state,
                  batch: selectedBatch,
                }));
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder={`Select Batch To Change`} />
              </SelectTrigger>
              {/* <Select */}
              <SelectContent>
                {batchOptionsAchiever.map((option) => (
                  <SelectGroup key={`${option.phase}`}>
                    <SelectLabel className="w-full bg-brand-n text-white font-bold">{`PHASE ${option.phase.toUpperCase()} | ${PhaseDates[option.phase]} `}</SelectLabel>
                    {option.batches.map((batch) => (
                      <SelectItem key={batch.name} value={batch.name}>
                        <span className="text-sm flex items-center space-x-2">
                          <span className="font-bold">
                            {batch?.name?.toUpperCase() || "N/A"}
                          </span>

                          <span
                            className={`px-2 py-1 rounded text-xs font-medium ${batch?.gender?.toUpperCase() === "MALE" ? "text-blue-700 bg-blue-100 border-blue-200" : batch?.gender?.toUpperCase() === "FEMALE" ? "text-green-700 bg-green-100 border-green-200" : "text-gray-700 bg-gray-100 border-gray-200"}`}
                          >
                            {batch?.gender?.toUpperCase()}
                          </span>
                          <span
                            className={`px-2 py-1 rounded text-xs font-medium ${batch?.medium === "ENGLISH" ? "text-blue-700 bg-blue-100 border-blue-200" : batch?.medium === "HINDI" ? "text-green-700 bg-green-100 border-green-200" : "text-gray-700 bg-gray-100 border-gray-200"}`}
                          >
                            {batch?.medium?.toUpperCase()}
                          </span>
                          <span
                            className={`${batch?.timing?.toUpperCase() === "MORNING" ? "bg-blue-400" : "bg-orange-400"} ${batch?.isAdmissionOpen ? "border-green-200" : "border-red-200"} border rounded-md px-2 py-1`}
                          >
                            {batch?.timing?.toUpperCase()}
                          </span>
                          <span
                            className={`px-2 py-1 rounded text-xs font-medium ${batch?.isAdmissionOpen ? "text-green-700 bg-green-100 border-green-200" : "text-red-700 bg-red-100 border-red-200"}`}
                          >
                            {batch?.isAdmissionOpen ? "OPEN" : "CLOSED"}
                          </span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectGroup>
                ))}
              </SelectContent>
            </Select>
            // </>
          )}
        </div>
        <div className="w-[30%]">
          <button
            onClick={() => {
              handleChangeBatch();
            }}
            className="px-4 py-2  rounded-md bg-brand-n text-white  font-medium hover:bg-brand-d  transition"
          >
            Save Batch
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChangeBatch;
