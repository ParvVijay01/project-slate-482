import {
  COURSE_BATCH_MAPPER,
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
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  createKitSet,
  getAllKitsForSetCreation,
  getAllKitsWithNoSubkits,
  updateSetQuantity,
} from "@/server/server";
import { Batch } from "@/types/Batch";
import { CourseAndBatch, KitItem, KitSet } from "@/types/kits";
import {
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Save,
  Layers,
  Globe,
  ListOrdered,
  Tag,
  Package,
  PackagePlus,
  ToggleLeft,
  Hash,
  BookOpen,
  Edit3,
  AlertTriangle,
  X,
} from "lucide-react";
import React, { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";

const initialValue: KitSet = {
  _id: "",
  name: "",
  setCode: 0,
  priority: 0,
  medium: "",
  targetCourse: [],
  targetBatch: [],
  enableDistribution: false,
  subject: "",
  kits: [],
};

const FieldLabel = ({
  icon,
  children,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
}) => (
  <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-600 mb-1.5">
    <span className="text-gray-400">{icon}</span>
    {children}
  </label>
);

const CreateSet = () => {
  const [loading, setLoading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [action, setAction] = useState<"CREATE" | "UPDATE">("CREATE");
  const [refresh, setRefresh] = useState<number>(1);
  // const [setQtyAndlimit, setSetQtyAndLimit] = useState<{
  //   qty: number;
  //   limit: number;
  // }>({
  //   qty: 0,
  //   limit: 0,
  // });
  const [expandBatchSelection, setExpandBatchSelection] =
    useState<boolean>(false);
  const [expandedKitType, setExpandedKitType] = useState<string>("");
  const [kits, setKits] = useState<{ type: string; kits: KitItem[] }[]>([]);
  const [existedSets, setExistedKits] = useState<KitSet[]>([]);
  const [selectedSettDetails, setSelectedSetDetails] =
    useState<KitSet>(initialValue);
  const BATCHES = useAppSelector((state: RootState) => state.batches);

  // Update set quantity modal state
  const [qtyModal, setQtyModal] = useState<{
    open: boolean;
    newQty: number;
    loading: boolean;
  }>({ open: false, newQty: 0, loading: false });

  const batchNames: CourseAndBatch[] = useMemo(() => {
    return sortBatch([...BATCHES.map((batch: Batch) => batch.name)]);
  }, [BATCHES]);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const RESPONSE = await getAllKitsForSetCreation();
        let LOWEST_NUMBER = 99999999999;
        setExistedKits(RESPONSE?.sets ?? []);
        const kitsetlist: { type: string; kits: KitItem[] }[] = [];

        if (Array.isArray(RESPONSE.kits) && RESPONSE.kits.length > 0) {
          for (const k of RESPONSE.kits) {
            const isKitExists: { type: string; kits: KitItem[] } | undefined =
              kitsetlist.find(
                (kit) =>
                  kit?.type?.trim()?.toLowerCase() ===
                  k?.kitType?.trim()?.toLowerCase(),
              );

            // if (
            //   k?.kitType?.trim()?.toLowerCase() === "module" &&
            //   k?.totalQty < LOWEST_NUMBER
            // ) {
            //   LOWEST_NUMBER = k?.totalQty;
            // }

            if (isKitExists) {
              isKitExists.kits.push(k);
            } else {
              kitsetlist.push({ type: k.kitType, kits: [k] });
            }
          }
        } else {
          toast.error("Failed to fetch kits");
          setKits([]);
          return;
        }

        setKits(kitsetlist);
        // setSetQtyAndLimit({
        //   qty: 0,
        //   limit: LOWEST_NUMBER,
        // });
      } catch (error) {
        toast.error("Failed to fetch kits");
      } finally {
        setLoading(false);
      }
    })();
  }, [refresh]);

  const handleCourseToggle = (course: string, batches: string[]) => {
    const isCourseSelected = selectedSettDetails.targetCourse.includes(course);
    if (isCourseSelected) {
      // Deselect: remove course and all its batches
      const courseBatchPrefix = COURSE_BATCH_MAPPER[course];
      setSelectedSetDetails((prevDetails) => ({
        ...prevDetails,
        targetBatch: prevDetails.targetBatch.filter(
          (b) => !b.toUpperCase().startsWith(courseBatchPrefix.toUpperCase()),
        ),
        targetCourse: prevDetails.targetCourse.filter((c) => c !== course),
      }));
    } else {
      // Select: add course and all its batches
      const allBatchesUppercase = batches.map((b) => b.toUpperCase());
      setSelectedSetDetails((prevDetails) => ({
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
  const handleFieldChange = (field: keyof KitSet, value: any) => {
    setSelectedSetDetails((prevDetails) => ({
      ...prevDetails,
      [field]: value,
    }));
  };

  const handlePetKitQTYChange = (value: number) => {
    // if (value < 1 || value > setQtyAndlimit.limit) {
    //   toast.error("Invalid value");
    //   return;
    // }
    // setSetQtyAndLimit((prev) => ({
    //   ...prev,
    //   qty: value,
    // }));

    setSelectedSetDetails((prev) => ({
      ...prev,
      kits: prev.kits.map((kit) => ({
        ...kit,
        quantity: value,
      })),
    }));
  };

  const handleKitSelection = (kit_id: string, checked: boolean) => {
    const isExists = selectedSettDetails.kits.some(
      (kit) => kit?.kit === kit_id,
    );
    if (checked && !isExists) {
      if (!isExists) {
        setSelectedSetDetails((prev) => ({
          ...prev,
          kits: [...prev.kits, { kit: kit_id }],
        }));
      }
    } else {
      setSelectedSetDetails((prev) => ({
        ...prev,
        kits: prev.kits.filter((kit) => kit?.kit !== kit_id),
      }));
    }
  };

  const validateFormInput = (): { message: string; status: boolean } => {
    if (!selectedSettDetails.name || selectedSettDetails.name.length < 1) {
      return { message: "invalid set name", status: false };
    }
    if (
      !selectedSettDetails.targetCourse ||
      selectedSettDetails.targetCourse.length < 1
    ) {
      return { message: "invalid set target course", status: false };
    }
    if (
      !selectedSettDetails.subject ||
      selectedSettDetails.subject.length < 1
    ) {
      return { message: "invalid set Subject", status: false };
    }
    if (!selectedSettDetails.medium || selectedSettDetails.medium.length < 1) {
      return { message: "invalid set Medium", status: false };
    }
    if (!selectedSettDetails.kits || selectedSettDetails.kits.length < 1) {
      return { message: "invalid/Empty set kits", status: false };
    }
    return { message: "", status: true };
  };

  const submitForm = async () => {
    try {
      const validationObject = validateFormInput();
      if (!validationObject.status) {
        toast.error(validationObject.message ?? "Invalid form input");
        return;
      }

      setSaving(true);
      if (action === "CREATE") {
        const setObj = selectedSettDetails.kits.map((kit) => ({
          kit: kit.kit,
        }));
        const resonse = await createKitSet({
          ...selectedSettDetails,
          kits: setObj,
        });
        console.log({
          ...selectedSettDetails,
          kits: setObj,
        });

        // return;
        // console.log(resonse);
        setRefresh((prev) => prev + 1);
        setSelectedSetDetails(initialValue);
        toast.success("Set created successfully");
      }
    } catch (error: any) {
      toast.error(error?.response?.data?.message ?? "Failed to create kit");
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateSetQty = async () => {
    if (!selectedSettDetails.setCode) {
      toast.error("No set selected");
      return;
    }
    // if (qtyModal.newQty < 0 || qtyModal.newQty > setQtyAndlimit.limit) {
    //   toast.error(`Quantity must be between 0 and ${setQtyAndlimit.limit}`);
    //   return;
    // }
    try {
      setQtyModal((prev) => ({ ...prev, loading: true }));
      await updateSetQuantity({
        setCode: selectedSettDetails.setCode,
        quantity: qtyModal.newQty,
      });
      toast.success("Set quantity updated successfully");
      // setSetQtyAndLimit((prev) => ({ ...prev, qty: qtyModal.newQty }));
      setQtyModal({ open: false, newQty: 0, loading: false });
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message ?? "Failed to update set quantity",
      );
      setQtyModal((prev) => ({ ...prev, loading: false }));
    }
  };

  if (loading)
    return (
      <div className="flex items-center justify-center py-16">
        <RefreshCw size={20} className="animate-spin text-brand-n mr-2" />
        <span className="text-sm text-gray-500">Loading sets...</span>
      </div>
    );

  return (
    <div className="space-y-4">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <PackagePlus size={18} className="text-brand-n" />
          <h2 className="text-base font-semibold text-gray-800">
            {action === "CREATE" ? "Create Set" : "Update Set"}
          </h2>
          {action === "UPDATE" && (
            <span className="text-xs font-medium px-2 py-0.5 rounded bg-brand-n/10 text-brand-d border border-brand-n/30">
              Update Mode
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Select
            value={selectedSettDetails?.name}
            onValueChange={(e) => {
              const item = existedSets.find((item) => item.name === e);
              if (item) {
                setSelectedSetDetails(item);
                setAction("UPDATE");
              }
            }}
          >
            <SelectTrigger className="h-8 text-xs w-52 border-gray-300">
              <SelectValue placeholder="Select set to update" />
            </SelectTrigger>
            <SelectContent>
              {existedSets.map((set) => (
                <SelectItem key={set.name} value={set.name} className="text-xs">
                  {set?.name?.toUpperCase()}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            size="sm"
            className="h-8 text-xs bg-brand-n text-white hover:bg-brand-d"
            onClick={submitForm}
            disabled={saving}
          >
            <Save size={13} className="mr-1.5" />
            {saving ? "Saving..." : "Save"}
          </Button>
          {action === "UPDATE" && selectedSettDetails.setCode > 0 && (
            <Button
              size="sm"
              variant="outline"
              className="h-8 text-xs border-brand-n/30 text-brand-n hover:bg-brand-n/5"
              onClick={() =>
                setQtyModal({
                  open: true,
                  newQty: 0,
                  loading: false,
                })
              }
            >
              <Edit3 size={13} className="mr-1.5" />
              Update Qty
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            className="h-8 text-xs border-gray-300 text-gray-600 hover:bg-gray-50"
            onClick={() => {
              setSelectedSetDetails(initialValue);
              setAction("CREATE");
              setExpandBatchSelection(false);
              setExpandedKitType("");
            }}
          >
            <RefreshCw size={13} className="mr-1.5" />
            Reset
          </Button>
        </div>
      </div>

      {/* Form */}
      <div className="bg-white border border-gray-200 rounded-lg p-4 space-y-5">
        {/* Basic Info */}
        <div>
          <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">
            Basic Information
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <FieldLabel icon={<Tag size={12} />}>Name</FieldLabel>
              <Input
                type="text"
                placeholder="Enter set name"
                value={selectedSettDetails.name}
                disabled={action === "UPDATE"}
                onChange={(e) => handleFieldChange("name", e.target.value)}
                className="h-8 text-sm border-gray-300 focus:border-brand-n"
              />
            </div>
            <div>
              <FieldLabel icon={<Hash size={12} />}>Set Code</FieldLabel>
              <Input
                type="number"
                placeholder="Enter set code"
                disabled={action === "UPDATE"}
                onChange={(e) =>
                  handleFieldChange("setCode", e.target.valueAsNumber)
                }
                className="h-8 text-sm border-gray-300 focus:border-brand-n"
              />
            </div>
            <div>
              <FieldLabel icon={<ListOrdered size={12} />}>
                Set Priority
              </FieldLabel>
              <Input
                type="number"
                placeholder="Enter priority"
                value={selectedSettDetails.priority}
                onChange={(e) =>
                  handleFieldChange("priority", e.target.valueAsNumber)
                }
                className="h-8 text-sm border-gray-300 focus:border-brand-n"
              />
            </div>
            <div>
              <FieldLabel icon={<Layers size={12} />}>
                Set Subject
                <span className="text-red-500 font-bold ml-1"></span>
              </FieldLabel>
              <Select
                onValueChange={(e) => handleFieldChange("subject", e)}
                value={selectedSettDetails.subject}
              >
                <SelectTrigger className="h-8 text-sm border-gray-300">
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
                value={selectedSettDetails.medium}
                disabled={action === "UPDATE"}
              >
                <SelectTrigger className="h-8 text-sm border-gray-300">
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
            {/* Distribution Enabled */}
            <div>
              <FieldLabel icon={<ToggleLeft size={12} />}>
                Distribution Enabled
              </FieldLabel>
              <div className="flex gap-2 mt-0.5">
                {["YES", "NO"].map((opt) => {
                  const isSelected =
                    opt === "YES"
                      ? selectedSettDetails.enableDistribution
                      : !selectedSettDetails.enableDistribution;
                  return (
                    <label
                      key={opt}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded border cursor-pointer text-xs font-medium transition-colors ${isSelected
                          ? "bg-brand-n/10 border-brand-n text-brand-n"
                          : "bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100"
                        }`}
                    >
                      <input
                        type="radio"
                        name="enableDistribution"
                        className="sr-only"
                        onChange={() =>
                          handleFieldChange("enableDistribution", opt === "YES")
                        }
                      />
                      {opt}
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="border-t border-gray-100" />

        {/* Course Selection */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">
              Target Courses
            </p>
            <button
              onClick={() => setExpandBatchSelection((prev) => !prev)}
              className="flex items-center gap-1 text-xs text-brand-n font-medium hover:underline"
            >
              {expandBatchSelection ? (
                <>
                  <ChevronUp size={14} /> Collapse
                </>
              ) : (
                <>
                  <ChevronDown size={14} /> Expand
                </>
              )}
            </button>
          </div>

          <div
            className={`overflow-hidden transition-all duration-300 ease-in-out ${expandBatchSelection ? "max-h-[600px]" : "max-h-0"
              }`}
          >
            <div className="border border-gray-200 rounded-lg overflow-hidden overflow-y-auto max-h-[600px]">
              {batchNames.map((batch, idx) => {
                const isCourseSelected =
                  selectedSettDetails.targetCourse.includes(batch.course);
                return (
                  <div
                    key={batch.course}
                    className={idx > 0 ? "border-t border-gray-100" : ""}
                  >
                    <label
                      className={`flex items-center justify-between px-4 py-3 cursor-pointer transition-colors ${isCourseSelected
                          ? "bg-brand-n/5"
                          : "bg-white hover:bg-gray-50"
                        }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-4 h-4 rounded border-2 flex items-center justify-center transition-colors ${isCourseSelected
                              ? "bg-brand-n border-brand-n"
                              : "bg-white border-gray-300"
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
                          className={`text-sm font-semibold uppercase ${isCourseSelected ? "text-brand-n" : "text-gray-700"
                            }`}
                        >
                          {batch.course}
                        </span>
                      </div>
                      <span className="text-xs text-gray-400">
                        {batch.batches.length} batch
                        {batch.batches.length !== 1 ? "es" : ""}
                      </span>
                    </label>
                    {/* Read-only batch chips */}
                    <div className="flex flex-wrap gap-1.5 px-4 pb-3 bg-gray-50 pointer-events-none select-none">
                      {batch.batches.map((b) => (
                        <span
                          key={b}
                          className={`px-2 py-0.5 rounded text-xs font-medium border ${isCourseSelected
                              ? "bg-brand-n/10 border-brand-n/30 text-brand-n"
                              : "bg-white border-gray-200 text-gray-400"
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

          {/* Selected summary */}
          {selectedSettDetails.targetCourse.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {selectedSettDetails.targetCourse.map((c) => (
                <span
                  key={c}
                  className="text-[10px] px-2 py-0.5 rounded-full bg-brand-n/10 text-brand-n border border-brand-n/20 font-medium uppercase"
                >
                  {c}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Kit Type Sections */}
      <div className="space-y-3">
        {kits.map((kit) => (
          <div
            key={kit?.type}
            className="bg-white border border-gray-200 rounded-lg overflow-hidden"
          >
            <button
              className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-gray-50 transition-colors"
              onClick={() => {
                if (expandedKitType === kit?.type?.toUpperCase()) {
                  setExpandedKitType("");
                } else {
                  setExpandedKitType(kit?.type?.toUpperCase());
                }
              }}
            >
              <div className="flex items-center gap-2">
                <Package size={15} className="text-brand-n" />
                <span className="text-sm font-semibold text-gray-800">
                  {kit?.type?.toUpperCase()}
                </span>
                <span className="text-xs text-gray-400">
                  ({kit?.kits?.length} items)
                </span>
              </div>
              {expandedKitType === kit?.type?.toUpperCase() ? (
                <ChevronUp size={16} className="text-gray-400" />
              ) : (
                <ChevronDown size={16} className="text-gray-400" />
              )}
            </button>

            <div
              className={`overflow-hidden transition-all duration-300 ease-in-out ${expandedKitType === kit?.type?.toUpperCase()
                  ? "max-h-[400px]"
                  : "max-h-0"
                }`}
            >
              <div className="border-t border-gray-100 divide-y divide-gray-50 overflow-y-auto max-h-[400px]">
                {kit?.kits?.map((k) => {
                  const isSelected = selectedSettDetails.kits.some(
                    (selected) => selected?.kit === k?._id,
                  );
                  const isDisabled =
                    ["UPDATE"].includes(action) ||
                    k?.medium?.toLowerCase() !==
                    selectedSettDetails?.medium?.toLowerCase();

                  return (
                    <div
                      key={k?._id}
                      className={`px-4 py-2.5 flex items-start gap-3 transition-colors ${isSelected
                          ? "bg-brand-n/10"
                          : "bg-white hover:bg-brand-n/5"
                        } ${isDisabled ? "opacity-50" : ""}`}
                    >
                      <label className="flex items-center gap-2 cursor-pointer mt-0.5">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          disabled={isDisabled}
                          className="sr-only"
                          onChange={(e) => {
                            handleKitSelection(k?._id, e.target.checked);
                          }}
                        />
                        <span
                          className={`w-4 h-4 rounded border flex items-center justify-center ${isSelected
                              ? "bg-brand-n border-brand-n"
                              : "bg-white border-brand-n/30"
                            }`}
                        >
                          {isSelected && (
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
                      </label>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-gray-800">
                          {k?.name?.toUpperCase()}
                        </p>
                        <div className="flex flex-wrap gap-1.5 mt-1">
                          {k?.medium && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand-n/10 text-brand-d border border-brand-n/20">
                              Med: {k.medium.toUpperCase()}
                            </span>
                          )}
                          {k?.moduleSubject && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand-l/10 text-brand-d border border-brand-l/20">
                              Sub: {k.moduleSubject.toUpperCase()}
                            </span>
                          )}
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-100 text-gray-600 border border-gray-200">
                            Qty: {k?.totalQty}
                          </span>
                        </div>
                        {k.targetCourse.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {k.targetCourse.map((c) => (
                              <span
                                key={c}
                                className="text-[10px] px-1.5 py-0.5 rounded bg-brand-d/10 text-brand-d border border-brand-d/20"
                              >
                                {c.toUpperCase()}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Update Set Quantity Modal */}
      {qtyModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() =>
              !qtyModal.loading &&
              setQtyModal({ open: false, newQty: 0, loading: false })
            }
          />
          {/* Modal */}
          <div className="relative bg-white border border-gray-200 rounded-xl w-full max-w-sm mx-4 overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <Edit3 size={15} className="text-blue-500" />
                <span className="text-sm font-semibold text-gray-800">
                  Update Set Quantity
                </span>
              </div>
              <button
                disabled={qtyModal.loading}
                onClick={() =>
                  setQtyModal({ open: false, newQty: 0, loading: false })
                }
                className="p-1 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-50"
              >
                <X size={15} />
              </button>
            </div>

            {/* Body */}
            <div className="px-4 py-4 space-y-4">
              {/* Set info card */}
              <div className="bg-brand-n/5 border border-brand-n/20 rounded-lg px-3 py-2.5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-gray-800">
                    {selectedSettDetails.name?.toUpperCase()}
                  </p>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-brand-n/10 text-brand-d border border-brand-n/20 font-mono">
                    Code: {selectedSettDetails.setCode}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedSettDetails.medium && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-white text-blue-600 border border-blue-200">
                      {selectedSettDetails.medium.toUpperCase()}
                    </span>
                  )}
                  {selectedSettDetails.targetCourse.map((c) => (
                    <span
                      key={c}
                      className="text-[10px] px-1.5 py-0.5 rounded bg-white text-purple-600 border border-purple-200"
                    >
                      {c.toUpperCase()}
                    </span>
                  ))}
                </div>
                {/* <div className="flex items-center gap-3 pt-0.5 text-[11px] text-gray-500">
                  <span>
                    Current Qty:{" "}
                    <span className="font-semibold text-gray-700">
                      {setQtyAndlimit.qty}
                    </span>
                  </span>
                  <span>
                    Max Limit:{" "}
                    <span className="font-semibold text-red-600">
                      {setQtyAndlimit.limit}
                    </span>
                  </span>
                </div> */}
              </div>

              {/* Quantity input */}
              {/* <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-600 mb-1.5">
                  <Layers size={12} className="text-gray-400" />
                  New Quantity{" "}
                  <span className="font-normal text-gray-400">
                    (0 – {setQtyAndlimit.limit})
                  </span>
                </label>
                <input
                  type="number"
                  min={0}
                  max={setQtyAndlimit.limit}
                  value={qtyModal.newQty}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setQtyModal((prev) => ({
                      ...prev,
                      newQty: Math.min(Math.max(0, val), setQtyAndlimit.limit),
                    }));
                  }}
                  className="w-full h-9 px-3 text-sm border border-gray-300 rounded-md focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  placeholder={`Enter qty (0 – ${setQtyAndlimit.limit})`}
                />
                {(qtyModal.newQty < 0 ||
                  qtyModal.newQty > setQtyAndlimit.limit) && (
                  <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                    <AlertTriangle size={11} />
                    Must be between 0 and {setQtyAndlimit.limit}
                  </p>
                )}
              </div> */}
            </div>

            {/* Footer */}
            {/* <div className="flex items-center justify-end gap-2 px-4 py-3 border-t border-gray-100 bg-gray-50">
              <Button
                size="sm"
                variant="outline"
                disabled={qtyModal.loading}
                onClick={() =>
                  setQtyModal({ open: false, newQty: 0, loading: false })
                }
                className="h-8 text-xs border-gray-300 text-gray-600"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                disabled={
                  qtyModal.loading ||
                  qtyModal.newQty < 0 ||
                  qtyModal.newQty > setQtyAndlimit.limit
                }
                onClick={handleUpdateSetQty}
                className="h-8 text-xs bg-brand-n hover:bg-brand-d text-white"
              >
                <Edit3 size={13} className="mr-1.5" />
                {qtyModal.loading ? "Updating..." : "Update Quantity"}
              </Button>
            </div> */}
          </div>
        </div>
      )}
    </div>
  );
};

export default CreateSet;
