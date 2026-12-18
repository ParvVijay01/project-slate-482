import { KitItem } from "@/types/kits";
import React, { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Package,
  Box,
  Archive,
  CheckCircle,
  Trash2,
  Save,
  Cog,
  ArrowUp01,
  PackagePlus,
  Ban,
  Download,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  getAllKits,
  updateKitById,
  exportInventoryStock,
} from "@/server/server";
import { Button } from "@/components/ui/button";
// import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "../ui/checkbox";
import { useSelector } from "react-redux";
import { RootState } from "../redux/store";
import { createKitDemand, updateKitQuantity } from "@/server/update-students";
import { CreateKitDemand } from "@/types/demand";

const TARGET_COURSE_OPTIONS = [
  "nurture",
  "enthuse",
  "achiever",
  "cw-nts",
  "study-material",
] as const;

type ManageKitProps = {
  kitItems: KitItem[];
  setRefetch: React.Dispatch<React.SetStateAction<number>>;
};

const ManageKit: React.FC<ManageKitProps> = () => {
  const [searchTerm, setSearchTerm] = React.useState("");
  const [refetch, setRefetch] = React.useState(0);
  const updateQtyDirect = React.useRef<HTMLInputElement>(null);
  const updateQtyDate = React.useRef<HTMLInputElement>(null);
  const [updateQTYDirectNS, setUpdateQTYDirectNS] =
    React.useState<boolean>(false);
  const updateSubkitQty = React.useRef<HTMLInputElement>(null);
  const [updateSubkitQtyDetails, setUpdateSubkitQtyDetails] = React.useState<{
    subkitName: string;
    subkitId: string;
    SKqty: number;
  } | null>(null);
  const [selectedKit, setSelectedKit] = React.useState<KitItem | null>(null);
  const [updateIndex, setUpdateIndex] = React.useState<number | null>(null);
  const [isAddItemDialogOpen, setIsAddItemDialogOpen] = React.useState(false);
  const [kitItems, setKitItems] = useState<KitItem[]>([]);
  const [filterBy, setFilterBy] = React.useState<
    "all" | "low-stock" | "out-of-stock"
  >("all");
  const [updating, setUpdating] = useState<boolean>(false);
  const [isAddItemDemandDialogOpen, setIsAddItemDemandDialogOpen] =
    React.useState(false);
  const [isDownloadingInventory, setIsDownloadingInventory] = useState(false);

  // useEffect(() => {
  //   setRefetch((prev) => prev + 1);
  // }, []);
  // Get user role from Redux store
  const ROLE = useSelector((state: RootState) => state.auth.role);
  useEffect(() => {
    async function fetchKits() {
      try {
        const kits = await getAllKits();
        // filter kits having most subitems on top
        kits.sort(
          (a: KitItem, b: KitItem) =>
            (b.subkits?.length ?? 0) - (a.subkits?.length ?? 0),
        );
        setKitItems(kits);
      } catch (err) {
        console.error("Error fetching kits:", err);
        toast.error("Failed to fetch kits");
        setKitItems([]);
      }
    }
    fetchKits();
  }, [ROLE, refetch]);

  // Filter kits based on search and filter criteria
  const filteredKits = React.useMemo(() => {
    let filtered = kitItems.filter(
      (kit) =>
        kit.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        kit.description?.toLowerCase().includes(searchTerm.toLowerCase()),
    );

    switch (filterBy) {
      case "low-stock":
        filtered = filtered.filter(
          (kit) => kit.totalQty > 0 && kit.totalQty <= 50,
        );
        break;
      case "out-of-stock":
        filtered = filtered.filter((kit) => kit.totalQty === 0);
        break;
      default:
        break;
    }

    return filtered;
  }, [kitItems]);

  const getStockStatus = (qty: number) => {
    if (qty === 0)
      return {
        status: "Out of Stock",
        color: "text-red-600 bg-red-50",
        icon: "🚫",
      };
    if (qty <= 10)
      return {
        status: "Low Stock",
        color: "text-orange-600 bg-orange-50",
        icon: "⚠️",
      };
    return {
      status: "In Stock",
      color: "text-green-600 bg-green-50",
      icon: "✅",
    };
  };

  const handleUpdateSubkit = (index: number, field: string, value: any) => {
    setSelectedKit((prev) => {
      if (!prev || !prev.subkits) return prev;

      const subkits = [...prev.subkits];
      if (!subkits[index]) return prev;

      subkits[index] = {
        ...subkits[index],
        [field]: value,
      };

      return { ...prev, subkits };
    });
  };

  const [updateKit, setUpdateKit] = React.useState<KitItem | null>(null);

  const [addKitDemand, setAddKitDemand] =
    React.useState<CreateKitDemand | null>(null);

  const createKitDemandHandler = async () => {
    // console.log(addKitDemand);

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
      // console.log(addKitDemand);

      // return;

      const response = await createKitDemand(addKitDemand);
      // console.log(response);

      toast.success("Kit demand added successfully");
      setIsAddItemDemandDialogOpen(false);
    } catch (error) {
      toast.error("Failed to add kit demand. Please try again.");
      console.error("Error adding kit demand:", error);
    } finally {
      setAddKitDemand(null);
    }
  };

  const updateKitQTY = async (data: any) => {
    try {
      setUpdating(true);
      const response = await updateKitQuantity(data);

      toast.success("Kit updated successfully");
      setRefetch((pre) => pre + 1);
      setUpdateSubkitQtyDetails(null);
      setUpdateQTYDirectNS(false);
    } catch (error) {
      console.log(error);
    } finally {
      setUpdating(false);
    }
  };

  const handleUpdateKitItem = async () => {
    if (!updateKit) return;
    try {
      const response = await updateKitById({
        kitId: updateKit._id,
        data: {
          name: updateKit.name,
          totalQty: updateKit.totalQty,
          distribution: updateKit.distribution,
          isModule: updateKit.isModule,
          targetCourse: updateKit.targetCourse,
          description: updateKit.description,
          priority: updateKit.priority,
        },
      });

      // console.log(updateKit);
      toast.success("Kit updated successfully");
      setIsAddItemDialogOpen(false);
      setUpdateKit(null);
      setRefetch((prev) => prev + 1);
    } catch (error) {
      console.error("Error updating kit:", error);
      toast.error("Error updating kit");
    }
  };

  const handleDownloadInventory = async () => {
    setIsDownloadingInventory(true);
    try {
      const blob = await exportInventoryStock();

      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      const today = new Date().toISOString().split("T")[0];
      link.download = `inventory_stock_${today}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast.success("Inventory stock exported successfully!");
    } catch (error: any) {
      console.error("Error downloading inventory:", error);
      const errorMessage = error.message || "Failed to export inventory stock";
      toast.error(errorMessage);
    } finally {
      setIsDownloadingInventory(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#139bab]/5 via-blue-50 to-cyan-50 p-6">
      <div className=" mx-auto space-y-8">
        {/* Header Section */}
        <div className="bg-white/90 backdrop-blur-sm rounded-2xl  border border-[#139bab]/20 overflow-hidden">
          <div className="bg-gradient-to-r from-[#139bab] to-[#0d7a87] p-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-8 h-8 bg-white/20 rounded-2xl flex items-center justify-center">
                  <Package className="h-8 w-8 text-white" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-white mb-2">
                    Inventory Management Dashboard
                  </h1>
                </div>
              </div>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="p-6 bg-gradient-to-r from-gray-50 to-white">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Box className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-gray-600 text-sm">
                      Total Inventory Items
                    </p>
                    <p className="text-2xl font-bold text-gray-800">
                      {kitItems.length}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                    <CheckCircle className="h-5 w-5 text-green-600" />
                  </div>
                  <div>
                    <p className="text-gray-600 text-sm">In Stock</p>
                    <p className="text-2xl font-bold text-gray-800">
                      {kitItems.filter((kit) => kit.totalQty > 100).length}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                    <Archive className="h-5 w-5 text-red-600" />
                  </div>
                  <div>
                    <p className="text-gray-600 text-sm">Low In Stock</p>
                    <p className="text-2xl font-bold text-gray-800">
                      {kitItems.filter((kit) => kit.totalQty <= 100).length}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        {filteredKits.length === 0 ? (
          <div className="text-center text-gray-600">
            <p>No kits found matching the criteria.</p>
          </div>
        ) : (
          <div className="flex  justify-start items-center gap-2 min-w-2xl overflow-auto">
            <select
              name=""
              id=""
              className="bg-white text-black border-2 border-gray-200 shadow-md mx-3 my-2 rounded-lg p-4 min-w-[250px] text-left hover:scale-105 transform transition-all duration-200"
              onChange={(e) => {
                const kitId = e.target.value;
                const selected = filteredKits.find((kit) => kit._id === kitId);
                if (selected) {
                  setSelectedKit(selected);
                  setUpdateKit(selected);
                  setUpdateQTYDirectNS(false);
                  setAddKitDemand({
                    parentId: selected._id,
                    parentName: selected.name,
                    parentQty: selected.totalQty,
                    subkit: {
                      subkitName: "",
                      subkitId: "",
                      qty: 0,
                    },
                  });
                }
              }}
            >
              <option key={0} value={""}>
                Select Inventory
              </option>
              {filteredKits.map((kit) => {
                return (
                  <option
                    key={kit._id}
                    value={kit._id}
                    className={`py-8 font-semibold ${
                      kit.totalQty < 100
                        ? "px-1 py-1 rounded-sm bg-red-200 border-2 border-red-800"
                        : "px-1 py-1 rounded-sm bg-green-200 border-2 border-green-800"
                    }`}
                    style={{
                      border: "2px solid black",
                    }}
                  >
                    {kit.name?.toUpperCase() ?? "N/A"}
                  </option>
                );
              })}
            </select>

            {/* Download Inventory Button */}
            <Button
              onClick={handleDownloadInventory}
              disabled={isDownloadingInventory}
              className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white shadow-md mx-2 my-2 rounded-lg px-6 py-4 min-w-[200px] flex items-center gap-2 transition-all duration-200 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isDownloadingInventory ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                  Downloading...
                </>
              ) : (
                <>
                  <Download className="h-5 w-5" />
                  Download Inventory
                </>
              )}
            </Button>

            {/* Stock Detail Badge */}
            {selectedKit && (
              <div className="flex flex-row gap-3 justify-center items-center">
                <div
                  className={`bg-white text-black border-2 border-gray-200 shadow-md mx-2 my-2 rounded-lg p-4 min-w-[250px] text-left hover:scale-105 transform transition-all duration-200`}
                  // onClick={() => setSelectedKit(kit)}
                >
                  {selectedKit?.name?.toUpperCase() ?? "N/A"}
                  <span
                    className={`${
                      getStockStatus(selectedKit?.totalQty ?? 0).color
                    } ms-2 rounded-full px-2 py-1 text-xs font-semibold`}
                  >
                    {" "}
                    {`${getStockStatus(selectedKit?.totalQty ?? 0).icon} `}{" "}
                    {getStockStatus(selectedKit?.totalQty ?? 0).status}
                  </span>
                </div>
                <div
                  className={`px-3 py-3 ${
                    Number(updateKit?.totalQty || 0) < 100
                      ? "bg-red-400 text-white border-red-700 border-2 rounded-sm flex items-center gap-2 h-fit"
                      : "bg-green-400 text-white border-green-700 border-2 rounded-sm flex items-center gap-2 h-fit"
                  } `}
                >
                  <p className="flex flex-row gap-2">
                    <Box /> Stock:{" "}
                    <b>{updateKit?.totalQty?.toString() ?? "0"}</b>{" "}
                  </p>
                </div>
              </div>
            )}

            {/* stock update badge for those kits having 0 subkits */}
            {updateKit?.subkits?.length === 0 && (
              <div>
                {updateQTYDirectNS && (
                  <div className="mr-2">
                    <input
                      type="number"
                      className="border-2 border-brand-n  outline-brand-n rounded-sm ps-2 "
                      ref={updateQtyDirect}
                    />
                    <input
                      type="date"
                      className="border-2 border-brand-n  outline-brand-n rounded-sm ps-2 "
                      ref={updateQtyDate}
                    />
                  </div>
                )}
                {updateQTYDirectNS ? (
                  <div className="w-full flex flex-row gap-[10%]">
                    {" "}
                    <button
                      onClick={() => {
                        if (updateQtyDirect?.current) {
                          if (!updateQtyDirect?.current?.value) {
                            toast.error("Please Enter a valid number");
                          }

                          const updateObject = {
                            onlyParent: true,
                            parentName: updateKit.name,
                            parentId: updateKit._id,
                            Pqty: updateQtyDirect?.current?.valueAsNumber,
                            subkitName: null,
                            subkitId: null,
                            date: updateQtyDate?.current?.value,
                            SKqty: null,
                          };

                          updateKitQTY(updateObject);
                        }
                      }}
                      className="px-2 py-1 w-[45%] text-sm mt-1 bg-green-400 text-white border-green-700 border-2 rounded-sm"
                    >
                      {updating ? "Saving..." : "Save"}
                    </button>{" "}
                    <button
                      onClick={() => {
                        setUpdateQTYDirectNS(false);
                      }}
                      className="px-2 w-[45%] py-1 text-sm mt-1 bg-red-400 text-white border-red-700 border-2 rounded-sm"
                    >
                      Cancel
                    </button>{" "}
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      setUpdateQTYDirectNS(true);
                    }}
                    className="px-3 py-3 bg-brand-l text-white border-brand-d border-2 rounded-sm flex flex-row gap-2"
                  >
                    <ArrowUp01 /> Update QTY
                  </button>
                )}
              </div>
            )}
            {selectedKit && (
              <Dialog
                open={isAddItemDialogOpen}
                onOpenChange={setIsAddItemDialogOpen}
              >
                <DialogTrigger asChild>
                  <Button className="bg-teal-600 hover:bg-teal-700 py-3 text-white hover:shadow-xl transition-all duration-300 transform hover:scale-105">
                    <Cog className="mr-1 h-5 w-5" />
                    Update Details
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
                        value={updateKit?.name?.toUpperCase() ?? ""}
                        onChange={(e) =>
                          setUpdateKit((prev) => {
                            if (!prev) return prev;
                            return {
                              ...prev,
                              name: e.target.value,
                            };
                          })
                        }
                        placeholder="Enter item name"
                        className="border-teal-200 focus:border-teal-500 focus:ring-teal-500"
                      />
                    </div>

                    {/* is module */}
                    <div
                      className="space-y-2 bg-red-100  w-full flex items-center gap-2 my-2 p-2 rounded-lg border-2 border-dashed border-red-500 pb-2"
                      onClick={() => {
                        setUpdateKit((prev) => {
                          if (!prev) return prev;

                          return {
                            ...prev,
                            isModule: prev.isModule ? false : true,
                          };
                        });
                      }}
                    >
                      <Label
                        htmlFor="ismod"
                        className="text-black  font-bold pt-2"
                      >
                        Is Module
                      </Label>
                      <Checkbox
                        id="ismod"
                        checked={updateKit?.isModule}
                        onCheckedChange={(checked) =>
                          setUpdateKit((prev) => {
                            if (!prev) return prev;
                            return {
                              ...prev,
                              isModule: checked as boolean,
                            };
                          })
                        }
                        // placeholder="Enter item name"
                        className="border-red-500 focus:border-red-500 border-2 focus:ring-red-500 mt-0 pt-0"
                      />
                    </div>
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
                        value={updateKit?.totalQty?.toString() ?? "0"}
                        disabled={true}
                        onChange={(e) =>
                          setUpdateKit((prev) => {
                            if (!prev) return prev;
                            return {
                              ...prev,
                              totalQty: Number(e.target.value),
                            };
                          })
                        }
                        placeholder="Enter quantity"
                        className={`border-teal-200 focus:border-teal-500 focus:ring-teal-500 ${
                          updateKit?.totalQty && updateKit?.totalQty < 100
                            ? "bg-red-200"
                            : "bg-green-200"
                        }`}
                      />
                    </div>
                    {/* Target Course (multi-select) */}
                    <div className="space-y-2">
                      <Label
                        htmlFor="targetCourse"
                        className="text-teal-700 font-medium"
                      >
                        Target Course
                      </Label>
                      <div className="flex flex-wrap gap-2 p-2 border border-teal-200 rounded-md">
                        {TARGET_COURSE_OPTIONS.map((course) => (
                          <label
                            key={course}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border cursor-pointer transition-all duration-200 text-sm ${
                              (updateKit?.targetCourse ?? []).includes(course)
                                ? "bg-teal-100 border-teal-500 text-teal-800 font-medium"
                                : "bg-gray-50 border-gray-200 text-gray-600 hover:bg-teal-50"
                            }`}
                          >
                            <Checkbox
                              checked={(updateKit?.targetCourse ?? []).includes(
                                course,
                              )}
                              onCheckedChange={(checked) => {
                                setUpdateKit((prev) => {
                                  if (!prev) return prev;
                                  const currentCourses =
                                    prev.targetCourse ?? [];
                                  return {
                                    ...prev,
                                    targetCourse: checked
                                      ? [...currentCourses, course]
                                      : currentCourses.filter(
                                          (c) => c !== course,
                                        ),
                                  };
                                });
                              }}
                              className="h-4 w-4 border-teal-400"
                            />
                            {course.charAt(0).toUpperCase() +
                              course.slice(1).replace(/-/g, " ")}
                          </label>
                        ))}
                      </div>
                    </div>
                    {/* Distribution */}
                    <div className="space-y-2">
                      <Label
                        htmlFor="itemDistribution"
                        className="text-teal-700 font-medium"
                      >
                        Distribution
                      </Label>
                      <Select
                        value={updateKit?.distribution?.toString() ?? "1"}
                        onValueChange={(value) =>
                          setUpdateKit((prev) => {
                            if (!prev) return prev;
                            return {
                              ...prev,
                              distribution: Number(value) as 0 | 1 | 2,
                            };
                          })
                        }
                      >
                        <SelectTrigger className="border-teal-200 focus:border-teal-500 focus:ring-teal-200">
                          <SelectValue placeholder="Select distribution" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="1">1 Item per Student</SelectItem>
                          <SelectItem value="2">2 Items per Student</SelectItem>
                          <SelectItem value="0">1 Set per Student</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {/* Description */}
                    <div className="space-y-2">
                      <Label
                        htmlFor="itemDescription"
                        className="text-teal-700 font-medium"
                      >
                        Description
                      </Label>
                      <Input
                        id="itemDescription"
                        value={updateKit?.description ?? ""}
                        onChange={(e) =>
                          setUpdateKit((prev) => {
                            if (!prev) return prev;
                            return {
                              ...prev,
                              description: e.target.value,
                            };
                          })
                        }
                        placeholder="Enter item description"
                        className="border-teal-200 focus:border-teal-500 focus:ring-teal-500"
                      />
                    </div>
                    {/* Priority */}
                    <div className="space-y-2">
                      <Label
                        htmlFor="itemPriority"
                        className="text-teal-700 font-medium"
                      >
                        Priority
                      </Label>
                      <Input
                        id="itemPriority"
                        type="number"
                        min={1}
                        value={updateKit?.priority ?? 1}
                        onChange={(e) =>
                          setUpdateKit((prev) => {
                            if (!prev) return prev;
                            return {
                              ...prev,
                              priority: Number(e.target.value),
                            };
                          })
                        }
                        placeholder="Enter priority (1 = highest)"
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
                      onClick={handleUpdateKitItem}
                      className="bg-teal-600 hover:bg-teal-700 text-white"
                    >
                      Update
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            )}
          </div>
        )}

        {selectedKit && (
          <div className="bg-white/90 backdrop-blur-sm rounded-2xl  border-[#139bab]/20 overflow-hidden">
            <div className="bg-gradient-to-r from-[#139bab]/10 to-blue-50 p-4 border-b border-[#139bab]/20">
              <h3 className="text-xl font-bold text-[#139bab] flex items-center gap-2">
                <Box className="h-5 w-5" />
                Sub-kit Items for "{selectedKit.name}"
              </h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700 border-b border-gray-200">
                      S.N
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700 border-b border-gray-200">
                      Name
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700 border-b border-gray-200">
                      Quantity
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700 border-b border-gray-200">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {selectedKit.subkits && selectedKit.subkits.length > 0 ? (
                    selectedKit.subkits.map((subkit, index) => (
                      <tr
                        key={subkit._id}
                        className="hover:bg-gradient-to-r hover:from-[#139bab]/5 hover:to-blue-50/30 transition-all duration-200"
                      >
                        <td className="px-6 py-4 text-sm font-medium text-gray-900">
                          <div className="w-8 h-8 bg-[#139bab] text-white rounded-full flex items-center justify-center text-xs font-bold">
                            {index + 1}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <input
                            onChange={(e) => {
                              handleUpdateSubkit(index, "name", e.target.value);
                            }}
                            type="text"
                            disabled={index != updateIndex}
                            value={subkit.name?.toUpperCase()}
                            className={`w-full px-3 py-2 border rounded-lg text-sm transition-all duration-200 ${
                              index != updateIndex
                                ? "border-gray-200 bg-gray-50 text-gray-700 cursor-not-allowed"
                                : "border-[#139bab]/30 bg-white text-gray-900 focus:ring-2 focus:ring-[#139bab]/20 focus:border-[#139bab] outline-none"
                            }`}
                          />
                        </td>
                        <td className="px-6 py-4">
                          <input
                            // onChange={(e) => {
                            //   handleUpdateSubkit(
                            //     index,
                            //     "totalQty",
                            //     e.target.valueAsNumber
                            //   );
                            // }}
                            value={subkit.totalQty}
                            type="number"
                            disabled={true}
                            className={`w-20 px-3 py-2 border rounded-lg text-sm transition-all duration-200  ${
                              index != updateIndex
                                ? "border-gray-200 bg-gray-50 text-gray-700 cursor-not-allowed"
                                : "border-[#139bab]/30 bg-white text-gray-900 focus:ring-2 focus:ring-[#139bab]/20 focus:border-[#139bab] outline-none"
                            }   ${
                              subkit.totalQty && subkit.totalQty < 100
                                ? "bg-red-200"
                                : "bg-green-200"
                            }`}
                          />
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            {updateSubkitQtyDetails?.subkitId &&
                            updateSubkitQtyDetails?.subkitId === subkit._id ? (
                              <div className="flex flex-row gap-2">
                                <input
                                  type="number"
                                  className="max-w-28 ps-2 border-2 border-brand-d outline-brand-d rounded-sm"
                                  ref={updateSubkitQty}
                                />
                                <input
                                  type="date"
                                  className="border-2 border-brand-n  outline-brand-n rounded-sm ps-2 "
                                  ref={updateQtyDate}
                                />
                                <button
                                  onClick={() => {
                                    if (updateSubkitQty?.current) {
                                      if (!updateSubkitQty?.current?.value) {
                                        toast.error(
                                          "Please Enter a valid number",
                                        );
                                      }

                                      const updateObject = {
                                        onlyParent: false,
                                        parentName: selectedKit.name,
                                        parentId: selectedKit._id,
                                        Pqty: updateSubkitQty?.current
                                          ?.valueAsNumber,
                                        subkitName: subkit.name,
                                        subkitId: subkit._id,
                                        date: updateQtyDate?.current?.value,
                                        SKqty:
                                          updateSubkitQty?.current
                                            ?.valueAsNumber,
                                      };
                                      // console.log(updateObject);

                                      updateKitQTY(updateObject);
                                    }
                                  }}
                                  className="px-3 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-all duration-200 flex items-center gap-2 text-sm font-medium shadow-sm hover:shadow-md transform hover:-translate-y-0.5"
                                >
                                  <Save className="h-4 w-4" />
                                  {updating ? "Saving..." : "Save"}
                                </button>
                                <button
                                  onClick={() => {
                                    setUpdateSubkitQtyDetails(null);
                                  }}
                                  className="px-3 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-all duration-200 flex items-center gap-2 text-sm font-medium shadow-sm hover:shadow-md transform hover:-translate-y-0.5"
                                >
                                  <Ban className="h-4 w-4" />
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <div className="flex flex-row gap-2">
                                <Dialog
                                  open={isAddItemDemandDialogOpen}
                                  onOpenChange={() => {
                                    setIsAddItemDemandDialogOpen(
                                      !isAddItemDemandDialogOpen,
                                    );
                                    setAddKitDemand({
                                      parentId: selectedKit._id,
                                      parentName: selectedKit.name,
                                      parentQty: selectedKit.totalQty,
                                      subkit: {
                                        subkitName: subkit.name,
                                        subkitId: subkit?._id || "NA",
                                        qty: 0,
                                      },
                                    });
                                  }}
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
                                        Add Kit Demand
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
                                          value={selectedKit?.name ?? ""}
                                          disabled={true}
                                          placeholder="Enter item name"
                                          className="border-teal-200 focus:border-teal-500 focus:ring-teal-500"
                                        />
                                      </div>

                                      <div className="space-y-2">
                                        <Label
                                          htmlFor="itemName"
                                          className="text-teal-700 font-medium"
                                        >
                                          Subkit Name
                                        </Label>
                                        <Input
                                          id="itemName"
                                          value={
                                            addKitDemand?.subkit.subkitName?.toUpperCase() ||
                                            ""
                                          }
                                          disabled={true}
                                          placeholder="Enter item name"
                                          className="border-teal-200 focus:border-teal-500 focus:ring-teal-500"
                                        />
                                      </div>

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
                                          // value={
                                          //   updateKit?.totalQty?.toString() ??
                                          //   "0"
                                          // }
                                          onChange={(e) => {
                                            setAddKitDemand((prev) => {
                                              if (!prev) return prev;
                                              return {
                                                ...prev,
                                                parentQty:
                                                  e.target.valueAsNumber,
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
                                        onClick={() =>
                                          setIsAddItemDemandDialogOpen(false)
                                        }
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
                                <button
                                  onClick={() => {
                                    setUpdateSubkitQtyDetails({
                                      subkitName: subkit.name,
                                      subkitId: subkit?._id || "N/A",
                                      SKqty: 0,
                                    });
                                  }}
                                  className="px-3 py-2 bg-cyan-500 text-white rounded-lg hover:bg-cyan-600 transition-all duration-200 flex items-center gap-2 text-sm font-medium shadow-sm hover:shadow-md transform hover:-translate-y-0.5"
                                >
                                  <PackagePlus className="h-4 w-4" />
                                  Update Qty
                                </button>
                                {/* <button className="px-3 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-all duration-200 flex items-center gap-2 text-sm font-medium shadow-sm hover:shadow-md transform hover:-translate-y-0.5">
                                  <Trash2 className="h-4 w-4" />
                                  Delete
                                </button> */}
                              </div>
                            )}

                            {/* )} */}
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="px-6 py-12 text-center">
                        <div className="flex flex-col items-center gap-3">
                          <Box className="h-12 w-12 text-gray-300" />
                          <div>
                            <p className="text-gray-500 font-medium">
                              No subkits available
                            </p>
                            <p className="text-gray-400 text-sm">
                              This kit doesn't have any sub-kit items yet.
                            </p>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ManageKit;
