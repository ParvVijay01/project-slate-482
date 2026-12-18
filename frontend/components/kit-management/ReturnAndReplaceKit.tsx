import { getAllKits } from "@/server/server";
import { fetStudentKitInfoByRollNumber } from "@/server/sessions";
import {
  assignKit,
  createKitDemand,
  returnKits,
} from "@/server/update-students";
import { KitAssignment, KitItem } from "@/types/kits";
import { StudentFormData } from "@/types/Student";
import {
  CheckCheck,
  Cog,
  FolderSearch,
  MousePointerClick,
  Package,
  ReplaceAll,
  Search,
  Undo2,
  UserCheck,
} from "lucide-react";
import Image from "next/image";
import React, { useEffect } from "react";
import toast from "react-hot-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import { Button } from "../ui/button";
import { Label } from "../ui/label";
import { Input } from "../ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { CreateKitDemand } from "@/types/demand";

// const StudentInterface exten

const ReturnAndReplaceKit = () => {
  const [student, setStudent] = React.useState<StudentFormData | null>(null);
  const [isAddItemDialogOpen, setIsAddItemDialogOpen] = React.useState(false);
  const [studentKits, setStudentKits] = React.useState<KitAssignment[]>([]);
  const [isLoading, setIsLoading] = React.useState<boolean>(false);
  const [returningKit, setReturningKit] = React.useState<{
    returning: boolean;
    returned: boolean;
    returnedDetails?: {
      parentId?: string;
      subkitId?: string;
      qty?: number;
    };
  }>({
    returning: false,
    returned: false,
  });
  const [assingedKit, setAssingedKit] = React.useState<{
    assining: boolean;
    assigned: boolean;
    assignDetails?: {
      parentId?: string;
      subkitId?: string;
      qty?: number;
    };
  }>({
    assining: false,
    assigned: false,
  });
  const [isLoadingStudent, setIsLoadingStudent] =
    React.useState<boolean>(false);
  const [kits, setKits] = React.useState<KitItem[]>([]);
  const rollNumberRef = React.useRef<HTMLInputElement>(null);
  const [selectedKitToReturnOrReplace, setSelectedKitToReturnOrReplace] =
    React.useState<KitItem | null>(null);
  const [selectedKitToReturn, setSelectedKitToReturn] = React.useState<{
    parentName: string;
    parentId: string;
    kitAssignment: KitAssignment;
  } | null>(null);

  const [addKitDemand, setAddKitDemand] =
    React.useState<CreateKitDemand | null>(null);

  useEffect(() => {
    const fetchKits = async () => {
      setIsLoading(true);
      setSelectedKitToReturn(null);
      setSelectedKitToReturnOrReplace(null);
      try {
        const response = await getAllKits();
        if (Array.isArray(response) && response.length >= 0) {
          const returnableKists = response.filter((kit) => {
            if (
              Array.isArray(kit.subkits) &&
              kit.subkits.length > 0 &&
              Number(kit.distribution) !== 0
            ) {
              return kit;
            }
          });
          setKits([...returnableKists]);
          return;
        }
        setKits([...response]);
      } catch (error) {
        console.error("Error fetching kits:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchKits();
  }, [student]);

  const fetchStudentAndKistByRollNumber = async () => {
    if (!rollNumberRef.current?.value) {
      toast.error("Please enter a valid roll number");
      return;
    } else {
      setIsLoadingStudent(true);
      try {
        const rollNumber = rollNumberRef.current.value;
        const response = await fetStudentKitInfoByRollNumber(rollNumber);
        setStudent(response.student);
        setStudentKits(response.student.kits);
        setSelectedKitToReturn(null);
        setSelectedKitToReturnOrReplace(null);
        setReturningKit({ returning: false, returned: false });
      } catch (error) {
        console.error("Error fetching student or kits:", error);
        toast.error("Error fetching student or kits");
      } finally {
        setIsLoadingStudent(false);
      }
    }
  };

  const getSubkitName = (parentId: string, subkitId: string) => {
    const parentKit = kits.find((kit) => kit._id === parentId);
    if (parentKit && parentKit.subkits) {
      const subkit = parentKit.subkits.find((sub) => sub._id === subkitId);
      return subkit ? subkit.name.toUpperCase() : "Unknown Subkit";
    }
  };

  if (isLoading) {
    return <div>Loading...</div>;
  }

  const returnKitItem = async (subkitId: string, qty: number) => {
    // event.preventDefault();

    if (!selectedKitToReturn || !student) {
      toast.error("No kit selected to return or student not found");
      return;
    }
    if (!subkitId || qty < 1) {
      toast.error("Invalid subkit or quantity");
      return;
    }
    try {
      setReturningKit({ returning: true, returned: false });
      const returnObject = {
        oldKit: {
          _id: selectedKitToReturn.parentId,
          qty,
          subkits: [{ _id: subkitId, qty }],
        },
      };

      // try {
      await returnKits(student.rollNo, returnObject);

      toast.success("Kit item returned successfully");
      // setSelectedKitToReturn(null);
      setReturningKit({
        returning: false,
        returned: true,
        returnedDetails: {
          parentId: selectedKitToReturn.parentId,
          subkitId,
          qty,
        },
      });
    } catch (error) {
      console.error("Error returning kit:", error);
      toast.error("Failed to return kit. Please try again.");
      setReturningKit({ returning: false, returned: false });
      // return;
    } finally {
      setReturningKit((prev) => ({
        ...prev,
        returning: false,
      }));
    }
  };

  const reassignKitItem = async () => {
    try {
      const reasignObj = {
        newKit: {
          _id: assingedKit.assignDetails?.parentId || "",
          qty: assingedKit.assignDetails?.qty || 0,
          subkits: [
            {
              _id: assingedKit.assignDetails?.subkitId || "",
              qty: assingedKit.assignDetails?.qty || 0,
            },
          ],
        },
      };
      setAssingedKit({ assining: true, assigned: false });
      await assignKit(student?.rollNo || "", reasignObj);

      toast.success("Kit reassigned successfully");
      setSelectedKitToReturnOrReplace(null);
      setSelectedKitToReturn(null);
      setAssingedKit({ assining: false, assigned: true });
      setReturningKit({ returning: false, returned: false });
      setAssingedKit({ assining: false, assigned: true });
      if (rollNumberRef?.current) {
        rollNumberRef?.current?.focus();
      }
    } catch (error) {
      toast.error("Failed to reassign kit. Please try again.");
      setAssingedKit({ assining: false, assigned: false });
      console.error("Error reassigning kit:", error);
    } finally {
      setAssingedKit((prev) => ({ ...prev, assining: false }));
    }
  };

  const createKitDemandHandler = async () => {
    try {
      if (!addKitDemand) {
        toast.error("Please fill all the fields");
        return;
      }

      if (addKitDemand.subkit.qty < 1) {
        toast.error("Quantity must be at least 1");
        return;
      }

      if (!addKitDemand.parentId) {
        toast.error("Invalid parent kit selected");
        return;
      }

      if (addKitDemand.parentQty < 1) {
        toast.error("Parent quantity must be at least 1");
        return;
      }
      await createKitDemand(addKitDemand);
      toast.success("Kit demand added successfully");
      setIsAddItemDialogOpen(false);
    } catch (error) {
      toast.error("Failed to add kit demand. Please try again.");
      console.error("Error adding kit demand:", error);
    } finally {
      setAddKitDemand(null);
    }
  };

  const getDisable = (skid: string) => {
    if (!assingedKit.assignDetails?.subkitId) {
      return false;
    }

    const KIT = kits.find(
      (kit) => kit._id === assingedKit.assignDetails?.parentId
    );

    const SUBKIT = KIT?.subkits?.find((subkit) => subkit._id === skid);

    if ((SUBKIT?.totalQty || 0) < 1) {
      return true;
    }

    if (assingedKit.assignDetails?.subkitId) {
      if (assingedKit.assignDetails.subkitId === skid) {
        return false;
      } else {
        return true;
      }
    }
  };
  return (
    <div>
      <div>
        <h2 className="font-bold text-2xl text-center bg-brand-l text-white py-2 my-4 flex items-center justify-center gap-2">
          <ReplaceAll /> Return and Replace Kit{" "}
        </h2>
      </div>
      {/* student and input sectiion */}
      <div className="flex flex-row flex-wrap justify-start items-center gap-8">
        <div className="flex flex-col gap-2 max-w-52">
          <label
            htmlFor="rollNumber"
            className="text-md font-semibold flex items-center gap-2"
          >
            <FolderSearch size={20} /> Search By Roll Number
          </label>
          <input
            className="text-lg border-2 border-brand-n rounded-sm ps-2 py-1 outline-brand-n"
            type="number"
            ref={rollNumberRef}
            id="rollNumber"
            onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
              if (e.key === "Enter") {
                fetchStudentAndKistByRollNumber();
              }
            }}
          />
          <button
            className="p-2 rounded-sm border-2 border-brand-d text-white bg-brand-l hover:border-black flex items-center gap-2 justify-center"
            onClick={fetchStudentAndKistByRollNumber}
          >
            {" "}
            {isLoadingStudent ? (
              "Searching..."
            ) : (
              <>
                {" "}
                <Search /> Search
              </>
            )}
          </button>
        </div>
        <div className="min-w-96">
          {student && (
            <div className="flex flex-row justify-between bg-gray-50  items-center ">
              <div className=" p-4 rounded bg-cyan-50">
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
                  <b>Course:</b>{" "}
                  {student?.course
                    ? student.course.charAt(0).toUpperCase() +
                      student.course.slice(1)
                    : "N/A"}
                </p>
                <p>
                  <b>T-Shirt Size:</b> {student.tShirtSize || "N/A"}
                </p>
              </div>
              <div>
                <Image
                  src={
                    student?.image?.url || "https://placehold.co/200x200/png"
                  }
                  alt={student.name}
                  className="w-[100px] h-[100px] rounded-lg"
                  width={40}
                  height={40}
                  style={{
                    width: "100px !important",
                    height: "100px !important",
                  }}
                />
              </div>
            </div>
          )}
        </div>
        {/* select the kits */}
      </div>
      {/* kit selection section */}
      <div className="mt-8 bg-cyan-50/30 border-2 border-cyan-500 p-4 rounded-lg">
        <div className="my-4 flex flex-row gap-2">
          <MousePointerClick size={24} className="text-black/70" />
          <h2 className="text-xl font-semibold text-black/70">
            Select Kit to Return
          </h2>
        </div>
        <div className="">
          <div>
            {Array.isArray(kits) && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <select
                  className="text-lg border-2 border-brand-n rounded-sm ps-2 py-1 outline-brand-n"
                  disabled={!student}
                  onChange={(e) => {
                    const selectedKit =
                      kits.find((kit) => kit._id === e.target.value) || null;
                    setSelectedKitToReturnOrReplace(selectedKit);
                    // get the kit which is assiged to the student
                    const studentKit = studentKits.find(
                      (studentKit) => studentKit._id === e.target.value
                    );
                    if (studentKit) {
                      setSelectedKitToReturn({
                        parentName: selectedKit?.name || "",
                        parentId: selectedKit?._id || "",
                        kitAssignment: studentKit,
                      });
                    } else {
                      setSelectedKitToReturn(null);
                    }
                  }}
                >
                  {!student && (
                    <span className="text-red-400">
                      Please search for a student first
                    </span>
                  )}
                  <option value="">Select Kit</option>
                  {kits.map((kit) => (
                    <option
                      key={kit._id}
                      value={kit._id}
                      className="border-2 border-gray-300 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow text-lg border-brand-n  ps-2 py-1 outline-brand-n font-semibold mb-2"
                    >
                      {kit.name.toUpperCase()}

                      {/* </div> */}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
          <div>
            {selectedKitToReturn ? (
              <div className="mt-4 flex flex-col gap-2 p-4 border-2 border-gray-300 rounded-lg">
                {/* <h3 className="text-lg font-semibold mb-2">
                  Selected Kit to Return:
                </h3> */}
                <div>
                  <div>
                    <b className="text-xl text-black/90 font-bold">
                      Kit to Return:
                    </b>
                  </div>
                </div>
                <div className="flex flex-row justify-start items-center w-fit gap-4 bg-white/90 p-2 rounded-lg border-2 border-gray-200">
                  <h3 className="text-xl text-black/70 font-bold ">
                    {selectedKitToReturn.parentName.toUpperCase()}
                  </h3>
                  <ul>
                    {Array.isArray(selectedKitToReturn.kitAssignment.SUBKITS) &&
                      selectedKitToReturn.kitAssignment.SUBKITS.map(
                        (subkit) => (
                          <li
                            key={subkit._id}
                            className="mb-1 text-xl font-bold text-brand-n gap-4 flex flex-row flex-wrap items-center justify-start "
                          >
                            <div className="flex flex-row justify-start items-center">
                              <b className="text-xl text-black/70 font-bold">
                                {getSubkitName(
                                  selectedKitToReturn.parentId,
                                  subkit._id
                                )}
                                (qty) :
                              </b>{" "}
                              {subkit.qty}
                            </div>
                            {/* <div> */}
                            {returningKit.returning ? (
                              <button className="py-1 px-2 text-lg flex justify-center items-center gap-2  rounded border-red-700 bg-red-500 text-white font-bold hover:bg-red-600">
                                <span>Returning...</span>{" "}
                                <Undo2 className="font-bold" size={20} />
                              </button>
                            ) : returningKit.returned &&
                              returningKit.returnedDetails?.subkitId ===
                                subkit._id &&
                              returningKit.returnedDetails?.parentId ===
                                selectedKitToReturn.parentId ? (
                              <button className="py-1 px-2 text-lg flex justify-center items-center gap-2  rounded border-green-700 bg-green-500 text-white font-bold hover:bg-green-600">
                                {/* <span> */}
                                <span>Returned</span>{" "}
                                <CheckCheck className="font-bold" size={20} />
                                {/* </span> */}
                              </button>
                            ) : (
                              <button
                                onClick={() =>
                                  returnKitItem(subkit._id, subkit.qty)
                                }
                                className="py-1 px-2 text-lg flex justify-center items-center gap-2  rounded border-red-700 bg-red-500 text-white font-bold hover:bg-red-600"
                              >
                                <span>Return Kit Item</span>{" "}
                                <Undo2 className="font-bold" size={20} />
                              </button>
                            )}

                            {/* </div> */}
                          </li>
                        )
                      )}
                  </ul>
                </div>

                {/* <p>
                  <b>Total Quantity:</b> {selectedKitToReturn.kitAssignment.qty}
                </p> */}
              </div>
            ) : (
              <p className="mt-4 text-red-500"> Nothing to return </p>
            )}
          </div>
        </div>
      </div>
      {/* reassign new kit */}
      <div className="mt-8 bg-green-50/30 border-2 border-green-500 p-4 rounded-lg">
        <div className="flex justify-between items-center gap-4">
          <div className="flex justify-start items-center gap-4">
            <UserCheck className="font-bold text-brand-d" />{" "}
            <h2 className="font-bold text-xl text-brand-d">Reassign New Kit</h2>
          </div>
          <div className="flex flex-row gap-3">
            <button
              onClick={reassignKitItem}
              className="p-2 flex justify-center items-center gap-2  rounded border-green-700 bg-green-500 text-white font-bold hover:bg-green-600"
            >
              {assingedKit.assining ? "Assigning..." : "Assign Kit"}
            </button>
            <Dialog
              open={isAddItemDialogOpen}
              onOpenChange={setIsAddItemDialogOpen}
            >
              <DialogTrigger asChild>
                <Button className="bg-teal-600 hover:bg-teal-700 py-3 text-white hover:shadow-xl transition-all duration-300 transform hover:scale-105">
                  <Cog className="mr-1 h-5 w-5" />
                  Add Kit Demand
                </Button>
              </DialogTrigger>
              <DialogContent
                aria-describedby={undefined}
                className="max-w-md border-teal-200"
              >
                <DialogHeader>
                  <DialogTitle className="text-teal-800 flex items-center gap-2">
                    <Package className="h-5 w-5" />
                    Update Kit Item
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  {/* name */}
                  <div className="space-y-2">
                    <Label
                      htmlFor="itemName"
                      className="text-teal-700 font-medium"
                    >
                      Item Name
                    </Label>
                    <Input
                      id="itemName"
                      value={selectedKitToReturnOrReplace?.name ?? ""}
                      disabled={true}
                      placeholder="Enter item name"
                      className="border-teal-200 focus:border-teal-500 focus:ring-teal-500"
                    />
                  </div>

                  {Array.isArray(selectedKitToReturnOrReplace?.subkits) &&
                    selectedKitToReturnOrReplace?.subkits.length > 0 && (
                      <>
                        {/* Target Course   */}
                        <div className="space-y-2">
                          <Label
                            htmlFor="itemDistribution"
                            className="text-teal-700 font-medium"
                          >
                            Select Subkit
                          </Label>
                          <Select
                            value={addKitDemand?.subkit.subkitId || ""}
                            onValueChange={(value) => {
                              setAddKitDemand({
                                onlyParent: false,
                                parentId: selectedKitToReturnOrReplace._id,
                                parentName: selectedKitToReturnOrReplace.name,
                                parentQty: 0,
                                subkit: {
                                  subkitName:
                                    selectedKitToReturnOrReplace?.subkits?.find(
                                      (subkit) => subkit._id === value
                                    )?.name ?? "",
                                  subkitId: value,
                                  qty: 0,
                                },
                              });
                            }}
                          >
                            <SelectTrigger className="border-teal-200 focus:border-teal-500 focus:ring-teal-200">
                              <SelectValue placeholder="Select target course" />
                            </SelectTrigger>
                            <SelectContent>
                              {selectedKitToReturnOrReplace?.subkits?.map(
                                (course) => (
                                  <SelectItem
                                    key={course._id}
                                    value={course?._id || "N/A"}
                                  >
                                    {course.name.charAt(0).toUpperCase() +
                                      course.name.slice(1).replace(/-/g, " ")}
                                  </SelectItem>
                                )
                              )}
                            </SelectContent>
                          </Select>
                        </div>
                      </>
                    )}

                  {/* Quantity */}
                  <div className="space-y-2">
                    <Label
                      htmlFor="itemQuantity"
                      className="text-teal-700 font-medium"
                    >
                      Quantity
                    </Label>
                    <Input
                      id="itemQuantity"
                      type="number"
                      // value={updateKit?.totalQty?.toString() ?? "0"}
                      onChange={(e) => {
                        setAddKitDemand((prev) => {
                          if (!prev) return prev;
                          return {
                            ...prev,
                            parentQty: e.target.valueAsNumber,
                            subkit: {
                              ...prev.subkit,
                              qty: e.target.valueAsNumber,
                            },
                          };
                        });
                      }}
                      placeholder="Enter quantity"
                      className="border-teal-200 focus:border-teal-500 focus:ring-teal-500"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 mt-6">
                  <Button
                    variant="outline"
                    onClick={() => setIsAddItemDialogOpen(false)}
                    className="border-teal-300 text-teal-700 hover:bg-teal-50"
                  >
                    Cancel
                  </Button>
                  <Button
                    // onClick={handleUpdateKitItem}
                    onClick={createKitDemandHandler}
                    className="bg-teal-600 hover:bg-teal-700 text-white"
                  >
                    Save
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {selectedKitToReturn &&
          returningKit.returned &&
          selectedKitToReturnOrReplace &&
          selectedKitToReturnOrReplace.subkits && (
            <div className="mt-8 justify-evenly flex flex-wrap gap-4">
              {selectedKitToReturnOrReplace.subkits.map((subkit) => (
                <div
                  key={subkit._id}
                  className="p-4 border-2 border-gray-300 rounded-lg mb-4 flex flex-row gap-2 items-center justify-center w-fit"
                >
                  <h3 className="text-lg font-semibold text-brand-d">
                    {subkit.name.toUpperCase()}
                  </h3>
                  <p>
                    <b>(QTY):</b> {subkit.totalQty}
                  </p>
                  <input
                    type="number"
                    className="bg-green-100 border-2 border-green-600 outline-green-600 text-lg ps-2 py-1 rounded-sm "
                    disabled={getDisable(subkit?._id || "")}
                    max={selectedKitToReturnOrReplace.distribution}
                    value={
                      assingedKit.assignDetails?.subkitId === subkit?._id
                        ? assingedKit.assignDetails?.qty
                        : 0
                    }
                    onChange={(e) => {
                      if (e.target.value === "") return;

                      if (
                        Number(e.target.value) ===
                        Number(selectedKitToReturnOrReplace?.distribution || 0)
                      ) {
                        setAssingedKit((prev) => {
                          return {
                            ...prev,
                            assignDetails: {
                              parentId: selectedKitToReturnOrReplace._id,
                              qty: Number(e.target.value),
                              subkitId: subkit._id,
                            },
                          };
                        });
                      } else {
                        console.log(e.target.valueAsNumber);
                      }
                    }}
                    // max={selectedKitToReturnOrReplace.distribution}
                    id={`quantity-${subkit._id}`}
                  />
                </div>
              ))}
            </div>
          )}
      </div>
    </div>
  );
};

export default ReturnAndReplaceKit;
