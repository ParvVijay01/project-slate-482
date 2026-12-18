"use client";

import React, { useEffect, useState } from "react";
import { Button } from "@heroui/react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { extraKitAssignment } from "@/server/sessions";
import toast from "react-hot-toast";
import { KitAssignment, KitItem } from "@/types/kits";
import { Box, Package } from "lucide-react";
import { getAllKits } from "@/server/server";

export default function ExtraKitAssignment() {
  const [loading, setLoading] = useState(false);
  const [selectedKit, setSelectedKit] = useState<KitItem | null>(null);
  const [assignedKits, setAssignedKits] = useState<KitAssignment[]>([]);
  const [kits, setKitItems] = useState<KitItem[]>([]);

  // Form fields
  const [askedBy, setAskedBy] = useState("");
  const [reason, setReason] = useState("");
  const [date, setDate] = useState("");

  async function fetchKits() {
    try {
      setLoading(true);
      const kits = await getAllKits();
      kits.sort(
        (a: KitItem, b: KitItem) =>
          (b.subkits?.length ?? 0) - (a.subkits?.length ?? 0)
      );
      setKitItems(kits);
    } catch (err) {
      console.error("Error fetching kits:", err);
      toast.error("Failed to fetch kits");
      setKitItems([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchKits();
  }, []);

  const handleKitAssignmentNumber = (
    kitId: string,
    value: string,
    subkitId: string
  ) => {
    const kit = kits.find((kit) => kit._id === kitId);
    if (!kit) return;

    setAssignedKits((prev = []) => {
      const existingKit = prev.find((k) => k._id === kitId);

      if (subkitId === "") {
        if (existingKit) {
          return prev.map((k) =>
            k._id === kitId ? { ...k, qty: Number(value) } : k
          );
        } else {
          return [...prev, { _id: kit._id, qty: Number(value) }];
        }
      }

      if (!existingKit) {
        return [
          ...prev,
          {
            _id: kit._id,
            qty: Number(value),
            SUBKITS: [{ _id: subkitId, qty: Number(value) }],
          },
        ];
      }

      const updatedKits = prev.map((k) => {
        if (k._id !== kitId) return k;

        const existingSubkit = k.SUBKITS?.find((s) => s._id === subkitId);
        let updatedSubkits;

        if (existingSubkit) {
          updatedSubkits = k.SUBKITS!.map((s) =>
            s._id === subkitId ? { ...s, qty: Number(value) } : s
          );
        } else {
          updatedSubkits = [
            ...(k.SUBKITS ?? []),
            { _id: subkitId, qty: Number(value) },
          ];
        }

        return {
          ...k,
          qty: Number(value),
          SUBKITS: updatedSubkits,
        };
      });

      return updatedKits;
    });
  };

  const getValue = (kitId: string, subkitId: string) => {
    const KIT = assignedKits?.find((kit) => kit._id === kitId);
    return Number(KIT?.SUBKITS?.find((s) => s._id === subkitId)?.qty ?? 0);
  };

  const getParentKitValue = (kitId: string) => {
    const KIT = assignedKits?.find((kit) => kit._id === kitId);
    return Number(KIT?.qty ?? 0);
  };

  const handleToggleSubkit = (kitId: string, subkitId: string) => {
    const kit = kits.find((k) => k._id === kitId);
    if (!kit) return;

    setAssignedKits((prev = []) => {
      const existingKit = prev.find((k) => k._id === kitId);
      const isChecked = existingKit?.SUBKITS?.some((s) => s._id === subkitId);

      if (!isChecked) {
        if (!existingKit) {
          return [
            ...prev,
            {
              _id: kitId,
              qty: 1,
              SUBKITS: [{ _id: subkitId, qty: 1 }],
            },
          ];
        } else {
          return prev.map((k) => {
            if (k._id !== kitId) return k;
            return {
              ...k,
              SUBKITS: [...(k.SUBKITS ?? []), { _id: subkitId, qty: 1 }],
            };
          });
        }
      } else {
        return prev
          .map((k) => {
            if (k._id !== kitId) return k;
            return {
              ...k,
              SUBKITS: k.SUBKITS?.filter((s) => s._id !== subkitId),
            };
          })
          .filter((k) => !k.SUBKITS || k.SUBKITS.length > 0);
      }
    });
  };

  const handleToggleParentKit = (kitId: string) => {
    const kit = kits.find((k) => k._id === kitId);
    if (!kit) return;

    setAssignedKits((prev = []) => {
      const existingKit = prev.find((k) => k._id === kitId);

      if (!existingKit) {
        return [...prev, { _id: kitId, qty: 1 }];
      } else {
        return prev.filter((k) => k._id !== kitId);
      }
    });
  };

  const isSubkitSelected = (kitId: string, subkitId: string) => {
    const kit = assignedKits?.find((k) => k._id === kitId);
    return kit?.SUBKITS?.some((s) => s._id === subkitId) ?? false;
  };

  const isParentKitSelected = (kitId: string) => {
    return assignedKits?.some((k) => k._id === kitId) ?? false;
  };

  const assignKits = async () => {
    if (!askedBy.trim()) {
      toast.error("Please enter who is asking for the kit");
      return;
    }
    if (!reason.trim()) {
      toast.error("Please enter the reason");
      return;
    }
    if (!date) {
      toast.error("Please select a date");
      return;
    }
    if (!assignedKits || assignedKits.length === 0) {
      toast.error("Please select at least one kit to assign");
      return;
    }

    try {
      setLoading(true);
      await extraKitAssignment(askedBy, reason, date, assignedKits);
      toast.success("Extra kits assigned successfully!");

      // Reset form
      setAskedBy("");
      setReason("");
      setDate("");
      setAssignedKits([]);
      setSelectedKit(null);

      // Refresh kits to update stock
      fetchKits();
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message || "Failed to assign extra kits"
      );
    } finally {
      setLoading(false);
    }
  };

  if (loading && kits.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-500 text-lg">Loading...</p>
      </div>
    );
  }

  return (
    <Card className="bg-white border border-teal-100 transition-shadow duration-300">
      <CardHeader className="bg-gradient-to-r from-teal-50 to-cyan-50 border-b border-teal-100">
        <CardTitle className="flex text-lg items-center gap-3 text-teal-800">
          <div className="p-2 bg-teal-100 rounded-lg">
            <Package size={20} className="h-6 w-6 text-teal-600" />
          </div>
          Extra Stationary/Kit Assignment (No Limit)
        </CardTitle>
      </CardHeader>
      <CardContent className="p-6">
        {/* Form Fields */}
        <div className="mb-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Asked By *
              </label>
              <input
                type="text"
                placeholder="Enter name"
                value={askedBy}
                onChange={(e) => setAskedBy(e.target.value)}
                className="w-full py-2 px-4 border border-gray-300 rounded-xl outline-teal-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Reason *
              </label>
              <input
                type="text"
                placeholder="Enter reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full py-2 px-4 border border-gray-300 rounded-xl outline-teal-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Date *
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full py-2 px-4 border border-gray-300 rounded-xl outline-teal-500"
              />
            </div>
          </div>
        </div>

        {/* Kit Selection */}
        <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl border border-[#139bab]/20 overflow-hidden px-2">
          <div className="flex flex-row gap-1 flex-wrap justify-center items-center py-2 overflow-auto min-w-[350px]">
            {kits.length > 0 &&
              kits.map((kit, index) => (
                <button
                  key={index}
                  className={`text-black border-2 border-gray-200 ${
                    selectedKit?._id === kit._id
                      ? "shadow-lg bg-[#139bab] text-white"
                      : "shadow-sm bg-white text-black"
                  } rounded-lg px-4 py-1 w-fit text-center hover:scale-105 transform transition-all duration-200`}
                  onClick={() => {
                    const selected = kits.find((KIT) => kit._id === KIT._id);
                    setSelectedKit(selected || null);
                  }}
                >
                  {kit.name?.toUpperCase()}
                </button>
              ))}
          </div>

          <div className="flex flex-row gap-5 justify-between items-center bg-gradient-to-r from-[#139bab]/10 to-blue-50 p-4 border-b border-[#139bab]/20">
            <h3 className="text-xl font-bold text-[#139bab] flex items-center gap-2">
              <Box className="h-5 w-5" />
              Select Kit Items
            </h3>
            <button
              onClick={assignKits}
              disabled={loading}
              className="px-3 py-2 bg-green-600 border shadow-md rounded-full hover:bg-green-500 text-white flex items-center gap-2 hover:shadow-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Saving..." : "Save Assignment"}
            </button>
          </div>

          <div className="p-4">
            {/* Grid Layout for Kits/Subkits */}
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
              {/* Parent Kit without subkits */}
              {selectedKit?.subkits?.length === 0 && (
                <div
                  className={`relative p-3 border-2 rounded-xl shadow-md transition-all duration-200 ${
                    isParentKitSelected(selectedKit._id)
                      ? "bg-[#139bab]/10 border-[#139bab] cursor-pointer hover:shadow-lg"
                      : "bg-white border-gray-300 cursor-pointer hover:border-[#139bab] hover:shadow-lg"
                  }`}
                  onClick={() => handleToggleParentKit(selectedKit._id)}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 bg-[#139bab] text-white rounded-full flex items-center justify-center text-xs font-bold">
                        1
                      </div>
                      <span className="text-lg text-gray-800 break-words">
                        {selectedKit?.name?.toUpperCase() ?? "N/A"}
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={isParentKitSelected(selectedKit._id)}
                      onChange={(e) => {
                        e.stopPropagation();
                      }}
                      className="transform scale-110 pointer-events-none text-xl"
                    />
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-[10px] text-gray-500">Stock:</span>
                    <span className="text-xs font-semibold text-gray-700">
                      {selectedKit?.totalQty ?? 0}
                    </span>
                  </div>
                  <div className="mt-2">
                    <label className="text-[10px] text-gray-500 block mb-1">
                      Quantity:
                    </label>
                    <input
                      type="number"
                      min={0}
                      placeholder="Enter qty"
                      value={getParentKitValue(selectedKit._id) || ""}
                      onChange={(e) => {
                        e.stopPropagation();
                        handleKitAssignmentNumber(
                          selectedKit._id,
                          e.target.value,
                          ""
                        );
                      }}
                      onClick={(e) => e.stopPropagation()}
                      className="w-full px-2 py-1.5 border border-gray-300 rounded-lg text-xs"
                    />
                  </div>
                </div>
              )}

              {/* Subkits */}
              {selectedKit?.subkits && selectedKit.subkits.length > 0 ? (
                selectedKit.subkits.map((subkit, index) => {
                  const getSubject = () => {
                    if (!selectedKit.isModule) return null;
                    const firstChar = subkit?.name?.charAt(0)?.toLowerCase();
                    if (firstChar === "p")
                      return { name: "Physics", color: "bg-blue-500" };
                    if (firstChar === "c")
                      return { name: "Chemistry", color: "bg-green-500" };
                    if (firstChar === "b")
                      return { name: "Biology", color: "bg-purple-500" };
                    return null;
                  };
                  const subject = getSubject();

                  return (
                    <div
                      key={subkit._id}
                      className={`relative p-3 border-2 rounded-xl shadow-md transition-all duration-200 ${
                        isSubkitSelected(selectedKit._id, subkit?._id ?? "")
                          ? "bg-[#139bab]/10 border-[#139bab] cursor-pointer hover:shadow-lg"
                          : "bg-white border-gray-300 cursor-pointer hover:border-[#139bab] hover:shadow-lg"
                      }`}
                      onClick={() =>
                        handleToggleSubkit(selectedKit._id, subkit?._id ?? "")
                      }
                    >
                      {/* Subject Badge */}
                      {subject && (
                        <div
                          className={`absolute top-2 right-2 ${subject.color} text-white text-[10px] px-2 py-0.5 rounded-full font-semibold`}
                        >
                          {subject.name.charAt(0)}
                        </div>
                      )}
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 bg-[#139bab] text-white rounded-full flex items-center justify-center text-xs font-bold">
                            {index + 1}
                          </div>
                          <span className=" font-medium text-gray-800 break-words text-lg">
                            {subkit?.name?.toUpperCase() ?? "N/A"}
                          </span>
                        </div>
                        <input
                          type="checkbox"
                          checked={isSubkitSelected(
                            selectedKit._id,
                            subkit?._id ?? ""
                          )}
                          onChange={(e) => {
                            e.stopPropagation();
                          }}
                          className="transform scale-110 pointer-events-none"
                        />
                      </div>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-[10px] text-gray-500">
                          Stock:
                        </span>
                        <span className="text-xs font-semibold text-gray-700">
                          {subkit?.totalQty ?? 0}
                        </span>
                      </div>
                      <div className="mt-2">
                        <label className="text-[10px] text-gray-500 block mb-1">
                          Quantity:
                        </label>
                        <input
                          type="number"
                          min={0}
                          placeholder="Enter qty"
                          value={
                            getValue(selectedKit._id, subkit?._id ?? "") || ""
                          }
                          onChange={(e) => {
                            e.stopPropagation();
                            handleKitAssignmentNumber(
                              selectedKit._id,
                              e.target.value,
                              subkit?._id ?? ""
                            );
                          }}
                          onClick={(e) => e.stopPropagation()}
                          className="w-full px-2 py-1.5 border border-gray-300 rounded-lg text-xs"
                        />
                      </div>
                    </div>
                  );
                })
              ) : selectedKit && selectedKit.subkits?.length !== 0 ? (
                <div className="col-span-full px-6 py-12 text-center">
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
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
