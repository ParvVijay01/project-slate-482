import {
  COURSE_BATCH_MAPPER,
  kitType,
  medium,
  moduleSubject,
  sortBatch,
} from "@/components/constants/KitContants";
import { useAppSelector } from "@/components/redux/hooks";
import { RootState } from "@/components/redux/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  createKit,
  getAllKitsWithNoSubkits,
  updateKitByIdUpdated,
} from "@/server/server";
import { Batch } from "@/types/Batch";
import { CourseAndBatch, KitItem } from "@/types/kits";
import React, {
  startTransition,
  useActionState,
  useEffect,
  useMemo,
  useState,
} from "react";
import toast from "react-hot-toast";
import {
  PackagePlus,
  RefreshCw,
  Save,
  ChevronDown,
  Boxes,
  Tag,
  Layers,
  Globe,
  SlidersHorizontal,
  ListOrdered,
  BookOpen,
} from "lucide-react";

const DD_MAPPER: { [key: string]: number } = {
  "Set Per Student": 0,
  "Single Item Per Student": 1,
  "Double Item Per Student": 2,
};
const DD_MAPPER_REVERSE: { [key: number]: string } = {
  0: "Set Per Student",
  1: "Single Item Per Student",
  2: "Double Item Per Student",
};
const initialKit: KitItem = {
  name: "",
  description: "",
  kitType: "",
  totalQty: 0,
  moduleSubject: "",
  medium: "",
  targetBatch: [],
  targetCourse: [],
  isModule: false,
  priority: 1,
  distribution: 1,
  subkits: [],
  _id: "",
};

const FieldLabel = ({
  icon,
  children,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
}) => (
  <label className="flex items-center gap-1.5 text-xs font-semibold text-brand-d mb-1.5">
    <span className="text-brand-n">{icon}</span>
    {children}
  </label>
);

const CreateAndUpdateKit = () => {
  const BATCHES = useAppSelector((state: RootState) => state.batches);
  const [action, setAction] = useState<"CREATE" | "UPDATE">("CREATE");
  const [existingKits, setExistingKits] = useState<KitItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [isPending, setIsPending] = useState<boolean>(false);
  const [refresh, setRefresh] = useState<number>(1);
  const [kitDetails, setKitDetails] = useState<KitItem>(initialKit);

  const batchNames: CourseAndBatch[] = useMemo(() => {
    return sortBatch([...BATCHES.map((batch: Batch) => batch.name)]);
  }, [BATCHES]);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const response = await getAllKitsWithNoSubkits();
        setExistingKits(response);
      } catch (error) {
        toast.error("Failed to fetch kits");
      } finally {
        setLoading(false);
      }
    })();
  }, [refresh]);

  const handleFieldChange = (field: keyof KitItem, value: any) => {
    setKitDetails((prevDetails) => ({
      ...prevDetails,
      [field]: value,
    }));
  };

  const handleCourseToggle = (course: string, batches: string[]) => {
    const isCourseSelected = kitDetails.targetCourse.includes(course);
    if (isCourseSelected) {
      // Deselect: remove course and all its batches
      const courseBatchPrefix = COURSE_BATCH_MAPPER[course];
      setKitDetails((prevDetails) => ({
        ...prevDetails,
        targetBatch: prevDetails.targetBatch.filter(
          (b) => !b.toUpperCase().startsWith(courseBatchPrefix.toUpperCase()),
        ),
        targetCourse: prevDetails.targetCourse.filter((c) => c !== course),
      }));
    } else {
      // Select: add course and all its batches
      const allBatchesUppercase = batches.map((b) => b.toUpperCase());
      setKitDetails((prevDetails) => ({
        ...prevDetails,
        targetBatch: [
          ...prevDetails.targetBatch.filter(
            (b) => !allBatchesUppercase.includes(b.toUpperCase()),
          ),
          ...allBatchesUppercase,
        ],
        targetCourse: [...prevDetails.targetCourse, course],
      }));
    }
  };

  const validateFormInput = (): Boolean => {
    if (kitDetails.distribution < 0 || kitDetails.distribution > 2) {
      return false;
    }
    if (
      !kitDetails.medium ||
      !kitDetails.moduleSubject ||
      !kitDetails.kitType
    ) {
      return false;
    }
    if (action === "CREATE") {
      if (!kitDetails.name) {
        return false;
      }
    }
    return true;
  };

  const [state, dispatchAction, _] = useActionState(
    async (prevState: KitItem) => {
      try {
        let response;
        if (!validateFormInput()) {
          toast.error("Invalid form input");
          return initialKit;
        }
        setIsPending(true);

        if (action === "CREATE") {
          response = await createKit(kitDetails);
        } else {
          const updateObj = {
            distribution: kitDetails.distribution,
            targetCourse: kitDetails.targetCourse,
            targetBatch: kitDetails.targetBatch,
            medium: kitDetails.medium,
            moduleSubject: kitDetails.moduleSubject,
            kitType: kitDetails.kitType,
          };
          response = await updateKitByIdUpdated(updateObj, kitDetails._id);
        }
        setRefresh((prev) => prev + 1);
        setKitDetails(initialKit);
        setAction("CREATE");
        toast.success(`Kit ${action.toLowerCase()} successfully`);

        return response.data as KitItem;
      } catch (error: any) {
        toast.error(error?.response?.data?.message ?? "Failed to create kit");
        return initialKit;
      } finally {
        setIsPending(false);
      }
    },
    initialKit,
  );

  if (loading)
    return (
      <div className="flex items-center justify-center py-16">
        <RefreshCw size={20} className="animate-spin text-brand-n mr-2" />
        <span className="text-sm text-brand-n">Loading kits...</span>
      </div>
    );

  return (
    <div className="space-y-4">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Boxes size={18} className="text-brand-n" />
          <h2 className="text-base font-semibold text-brand-d">
            {action === "CREATE" ? "Create Kit Item" : "Update Kit Item"}
          </h2>
          {action === "UPDATE" && (
            <span className="text-xs font-medium px-2 py-0.5 rounded bg-brand-n/10 text-brand-d border border-brand-n/30">
              Update Mode
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Select
            value={kitDetails?._id}
            onValueChange={(e) => {
              const item = existingKits.find((item) => item._id === e);
              if (item) {
                setKitDetails(item);
                setAction("UPDATE");
              }
            }}
          >
            <SelectTrigger className="h-8 text-xs w-52 border-brand-n/30 focus:border-brand-n">
              <SelectValue placeholder="Select kit to update" />
            </SelectTrigger>
            <SelectContent>
              {existingKits.map((kit) => (
                <SelectItem key={kit._id} value={kit._id} className="text-xs">
                  {kit?.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            size="sm"
            className="h-8 text-xs bg-brand-n text-white hover:bg-brand-d"
            onClick={() => {
              startTransition(() => {
                dispatchAction();
              });
            }}
          >
            <Save size={13} className="mr-1.5" />
            {isPending
              ? "Saving..."
              : action === "CREATE"
                ? "Create"
                : "Update"}
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="h-8 text-xs border-brand-n/30 text-brand-n hover:bg-brand-n/5"
            onClick={() => {
              setKitDetails(initialKit);
              setAction("CREATE");
            }}
          >
            <RefreshCw size={13} className="mr-1.5" />
            Reset
          </Button>
        </div>
      </div>

      {/* Form */}
      <div className="bg-white border border-brand-n/20 rounded-lg p-4 space-y-5">
        {/* Row 1: Basic Info */}
        <div>
          <p className="text-xs font-bold text-brand-n uppercase tracking-wider mb-3">
            Basic Information
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <FieldLabel icon={<Tag size={12} />}>Name</FieldLabel>
              <Input
                type="text"
                placeholder="Enter kit name"
                value={kitDetails.name}
                disabled={action === "UPDATE"}
                onChange={(e) => handleFieldChange("name", e.target.value)}
                className="h-8 text-sm border-brand-n/30 focus:border-brand-n"
              />
            </div>
            <div>
              <FieldLabel icon={<BookOpen size={12} />}>Description</FieldLabel>
              <Input
                type="text"
                placeholder="Enter kit description"
                value={kitDetails.description}
                disabled={action === "UPDATE"}
                onChange={(e) =>
                  handleFieldChange("description", e.target.value)
                }
                className="h-8 text-sm border-brand-n/30 focus:border-brand-n"
              />
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="border-t border-brand-n/10" />

        {/* Row 2: Kit Properties */}
        <div>
          <p className="text-xs font-bold text-brand-n uppercase tracking-wider mb-3">
            Kit Properties
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <FieldLabel icon={<Tag size={12} />}>Kit Type</FieldLabel>
              <Select
                onValueChange={(e) => handleFieldChange("kitType", e)}
                value={kitDetails.kitType}
              >
                <SelectTrigger className="h-8 text-sm border-brand-n/30 focus:border-brand-n">
                  <SelectValue placeholder="Select kit type" />
                </SelectTrigger>
                <SelectContent>
                  {kitType.map((type) => (
                    <SelectItem key={type} value={type} className="text-xs">
                      {type.toUpperCase()}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <FieldLabel icon={<BookOpen size={12} />}>
                Module/Kit Subject
              </FieldLabel>
              <Select
                onValueChange={(e) => handleFieldChange("moduleSubject", e)}
                value={kitDetails.moduleSubject}
              >
                <SelectTrigger className="h-8 text-sm border-brand-n/30 focus:border-brand-n">
                  <SelectValue placeholder="Select subject" />
                </SelectTrigger>
                <SelectContent>
                  {moduleSubject.map((subject) => (
                    <SelectItem
                      key={subject}
                      value={subject}
                      className="text-xs"
                    >
                      {subject.toUpperCase()}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <FieldLabel icon={<Globe size={12} />}>Medium</FieldLabel>
              <Select
                onValueChange={(e) => handleFieldChange("medium", e)}
                value={kitDetails.medium}
              >
                <SelectTrigger className="h-8 text-sm border-brand-n/30 focus:border-brand-n">
                  <SelectValue placeholder="Select medium" />
                </SelectTrigger>
                <SelectContent>
                  {medium.map((m) => (
                    <SelectItem key={m} value={m} className="text-xs">
                      {m.toUpperCase()}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="border-t border-brand-n/10" />

        {/* Row 3: Distribution & Module */}
        <div>
          <p className="text-xs font-bold text-brand-n uppercase tracking-wider mb-3">
            Distribution Settings
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Is Module */}
            <div>
              <FieldLabel icon={<Layers size={12} />}>Is Module</FieldLabel>
              <div className="flex gap-2">
                {["YES", "NO"].map((opt) => {
                  const isSelected =
                    opt === "YES" ? kitDetails.isModule : !kitDetails.isModule;
                  return (
                    <label
                      key={opt}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded border cursor-pointer text-xs font-medium transition-colors ${
                        isSelected
                          ? "bg-brand-n/10 border-brand-n text-brand-n"
                          : "bg-white border-brand-n/20 text-brand-d hover:bg-brand-n/5"
                      }`}
                    >
                      <input
                        type="radio"
                        name="isModule"
                        className="sr-only"
                        onChange={() =>
                          handleFieldChange("isModule", opt === "YES")
                        }
                      />
                      {opt}
                    </label>
                  );
                })}
              </div>
            </div>
            <div>
              <FieldLabel icon={<ListOrdered size={12} />}>Priority</FieldLabel>
              <Input
                type="number"
                placeholder="Enter priority"
                value={kitDetails.priority}
                onChange={(e) =>
                  handleFieldChange("priority", Number(e.target.valueAsNumber))
                }
                className="h-8 text-sm border-brand-n/30 focus:border-brand-n"
              />
            </div>
            <div>
              <FieldLabel icon={<SlidersHorizontal size={12} />}>
                Distribution Mode
              </FieldLabel>
              <Select
                value={DD_MAPPER_REVERSE[kitDetails.distribution]}
                onValueChange={(e) => {
                  handleFieldChange("distribution", Number(DD_MAPPER[e]));
                }}
              >
                <SelectTrigger className="h-8 text-sm border-brand-n/30 focus:border-brand-n">
                  <SelectValue placeholder="Select distribution mode" />
                </SelectTrigger>
                <SelectContent>
                  {[
                    { mode: "Set Per Student", value: 0 },
                    { mode: "Single Item Per Student", value: 1 },
                    { mode: "Double Item Per Student", value: 2 },
                  ].map((m) => (
                    <SelectItem key={m.mode} value={m.mode} className="text-xs">
                      {m.mode}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="border-t border-brand-n/10" />

        {/* Course Selection */}
        <div>
          <p className="text-xs font-bold text-brand-n uppercase tracking-wider mb-3">
            Target Courses
          </p>
          <div className="border border-brand-n/20 rounded-lg overflow-hidden">
            {batchNames.map((batch, idx) => {
              const isCourseSelected = kitDetails.targetCourse.includes(
                batch.course,
              );
              return (
                <div
                  key={batch.course}
                  className={idx > 0 ? "border-t border-brand-n/10" : ""}
                >
                  <label
                    className={`flex items-center justify-between px-4 py-3 cursor-pointer transition-colors ${
                      isCourseSelected
                        ? "bg-brand-n/5"
                        : "bg-white hover:bg-brand-n/5"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-4 h-4 rounded border-2 flex items-center justify-center transition-colors ${
                          isCourseSelected
                            ? "bg-brand-n border-brand-n"
                            : "bg-white border-brand-n/30"
                        }`}
                      >
                        {isCourseSelected && (
                          <svg
                            viewBox="0 0 10 8"
                            fill="none"
                            className="w-2.5 h-2.5"
                          >
                            <path
                              d="M1 4l3 3 5-6"
                              stroke="white"
                              strokeWidth="1.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        )}
                      </span>
                      <input
                        type="checkbox"
                        className="sr-only"
                        checked={isCourseSelected}
                        onChange={() =>
                          handleCourseToggle(batch.course, batch.batches)
                        }
                      />
                      <span
                        className={`text-sm font-semibold uppercase ${
                          isCourseSelected ? "text-brand-n" : "text-brand-d"
                        }`}
                      >
                        {batch.course}
                      </span>
                    </div>
                    <span className="text-xs text-brand-n/60">
                      {batch.batches.length} batch
                      {batch.batches.length !== 1 ? "es" : ""}
                    </span>
                  </label>
                  {/* Read-only batch chips */}
                  <div className="flex flex-wrap gap-1.5 px-4 pb-3 bg-brand-n/5 pointer-events-none select-none">
                    {batch.batches.map((b) => (
                      <span
                        key={b}
                        className={`px-2 py-0.5 rounded text-xs font-medium border ${
                          isCourseSelected
                            ? "bg-brand-n/10 border-brand-n/30 text-brand-n"
                            : "bg-white border-brand-n/20 text-brand-n/40"
                        }`}
                      >
                        {b.toUpperCase()}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateAndUpdateKit;
