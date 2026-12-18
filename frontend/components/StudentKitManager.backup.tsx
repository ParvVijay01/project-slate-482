// "use client";

// import React, { useEffect, useState } from "react";
// import { Button, Input } from "@heroui/react";
// import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
// import {
//   fetStudentKitInfoByRollNumber,
//   updateStudentKitDetails,
// } from "@/server/sessions";
// import toast from "react-hot-toast";
// import { KitAssignment, KitItem, subKitItem } from "@/types/kits";
// import { Box, Edit, Save, Trash2, Users } from "lucide-react";
// import Image from "next/image";
// import { getAllKits } from "@/server/server";

// type Student = {
//   _id: string;
//   name: string;
//   rollNo: number;
//   batch: string;
//   image: { url: string; public_id: string };
//   kit: string[]; // array of kit IDs
// };

// export default function StudentKitManager({}: // kits,
// // setRefetch,
// {
//   // kits: KitItem[];
//   // setRefetch: React.Dispatch<React.SetStateAction<number>>;
// }) {
//   const [rollNo, setRollNo] = useState(""); //^ student roll number
//   const [student, setStudent] = useState<Student | null>(null); //^ sstudent details
//   const [selectedKits, setSelectedKits] = useState<string[]>([]); //^ selected kit IDs
//   const [loading, setLoading] = useState(false); //^ loading state
//   const [selectedKit, setSelectedKit] = React.useState<KitItem | null>(null); //^ currently selected kit (single kit item)
//   // const [updateIndex, setUpdateIndex] = React.useState<number | null>(null);
//   const [assignedKits, setAssignedKits] = useState<KitAssignment[]>(); //^ kits assigned to student (kit items array)
//   const [initiallyAssignedKits, setInitiallyAssignedKits] = useState<
//     KitAssignment[]
//   >([]); //^ kits which are already assigned to student (to prevent unchecking them)

//   const [kits, setKitItems] = useState<KitItem[]>([]); //^ all available kits
//   const [arrangedKits, setArrangedKits] = useState<{
//     [key: string]: subKitItem[];
//   } | null>(null); //^ all available kits
//   async function fetchKits() {
//     try {
//       setLoading(true);
//       const kits = await getAllKits(); //^ fetch all kits
//       console.log(kits);

//       // setSelectedTab(ROLE === "SUPER_ADMIN" ? "TAB-1" : "TAB-2");
//       // filter kits having most subitems on top
//       kits.sort(
//         (a: KitItem, b: KitItem) =>
//           (b.subkits?.length ?? 0) - (a.subkits?.length ?? 0)
//       );

//       // arrange kits by category
//       // const categorizedKits: { [key: string]: subKitItem[] } = {
//       //   Physics: [],
//       //   Chemistry: [],
//       //   Biology: [],
//       // };
//       // if (kits && kits.length > 0) {
//       //   kits.forEach((kit: KitItem) => {
//       //     // subkit filtering
//       //     if (kit?.subkits && kit.subkits.length > 0) {
//       //       if (kit.isModule) {
//       //         kit.subkits.map((subkit) => {
//       //           if (
//       //             subkit.name.startsWith("p") ||
//       //             subkit.name.startsWith("P")
//       //           ) {
//       //             categorizedKits["Physics"].push(subkit);
//       //           } else if (
//       //             subkit.name.startsWith("c") ||
//       //             subkit.name.startsWith("C")
//       //           ) {
//       //             categorizedKits["Chemistry"].push(subkit);
//       //           } else if (
//       //             subkit.name.startsWith("b") ||
//       //             subkit.name.startsWith("B")
//       //           ) {
//       //             categorizedKits["Biology"].push(subkit);
//       //           }
//       //         });
//       //       } else {
//       //         categorizedKits[kit.name] = [];
//       //         categorizedKits[kit.name].push(...(kit.subkits || []));
//       //       }
//       //     } else {
//       //       // having no subkits
//       //       categorizedKits[kit.name] = [];
//       //       categorizedKits[kit.name].push();
//       //     }
//       //   });
//       // }

//       // setArrangedKits(categorizedKits);

//       setKitItems(kits);
//     } catch (err) {
//       console.error("Error fetching kits:", err);
//       toast.error("Failed to fetch kits");
//       setKitItems([]);
//     } finally {
//       setLoading(false);
//     }
//   }
//   useEffect(() => {
//     fetchKits();
//   }, []);

//   //& 🔍 1) Search student by Roll Number
//   const searchStudent = async () => {
//     if (!rollNo) return alert("Enter roll number");

//     try {
//       setLoading(true);

//       const res = await fetStudentKitInfoByRollNumber(rollNo);

//       const found = res.student;
//       setStudent(found);
//       setAssignedKits(found.kits || []);
//       // Store initially assigned kits to prevent unchecking them
//       setInitiallyAssignedKits(found.kits || []);

//       // Auto-check already assigned kits
//       if (Array.isArray(found.kit)) {
//         if (found.kit.length > 0) {
//           const ids = found.kit.map((kit: KitItem) => kit._id);
//           setSelectedKits(ids);
//         } else {
//           setSelectedKits([]);
//         }
//       }

//       // setSelectedKits(found.kit || []);
//     } catch (err: any) {
//       toast.error(
//         err?.response?.data?.message || "unable to fetch student details"
//       );
//       setStudent(null);
//       setSelectedKits([]);
//       setInitiallyAssignedKits([]);
//       alert("Error searching student");
//     } finally {
//       setLoading(false);
//       setRollNo("");
//     }
//   };

//   useEffect(() => {
//     const fetchStudent = async () => {
//       searchStudent();
//     };

//     if (
//       Number(rollNo) > 0 &&
//       (String(rollNo).length == 4 || String(rollNo).length == 7)
//     )
//       fetchStudent();
//   }, [rollNo]);
//   // console.log(student);

//   const getIsNeedToDisable = (kitID: string, subkitId: string) => {
//     // assignedKits?.kits
//     const assignedKit = assignedKits?.find((kit) => kit._id === kitID);
//     if (!assignedKit) return false;

//     if (
//       Array.isArray(assignedKit?.SUBKITS) &&
//       assignedKit.SUBKITS?.length > 0
//     ) {
//       const assignedSubkit = assignedKit.SUBKITS.find(
//         (subkit) => subkit._id === subkitId
//       );
//       if (assignedSubkit) {
//         return true;
//       }
//     }
//     return false;
//   };

//   const handleParentKitAdd = (kitId: string) => {
//     const kit = kits.find((kit) => kit._id === kitId);
//     if (!kit) return;
//     setAssignedKits((prev) => {
//       if (!prev) return [{ _id: kit._id, qty: kit.distribution }];
//       return [...prev, { _id: kit._id, qty: kit.distribution }];
//     });
//   };

//   const handleKitAssignmentNumber = (
//     kitId: string,
//     value: string,
//     subkitId: string
//   ) => {
//     const kit = kits.find((kit) => kit._id === kitId);
//     if (!kit) return;

//     setAssignedKits((prev = []) => {
//       // Check if kit already exists
//       const existingKit = prev.find((k) => k._id === kitId);

//       if (subkitId === "") {
//         // console.log("updating parent kit only");
//         if (existingKit) {
//           // Update qty of the kit
//           return prev.map((k) =>
//             k._id === kitId ? { ...k, qty: Number(value) } : k
//           );
//         } else {
//           // Add new kit
//           return [...prev, { _id: kit._id, qty: Number(value) }];
//         }
//       }

//       if (!existingKit) {
//         // Create new kit entry
//         return [
//           ...prev,
//           {
//             _id: kit._id,
//             qty: Number(value),
//             SUBKITS: [{ _id: subkitId, qty: Number(value) }],
//           },
//         ];
//       }

//       // Update existing kit
//       const updatedKits = prev.map((k) => {
//         if (k._id !== kitId) return k;

//         const existingSubkit = k.SUBKITS?.find((s) => s._id === subkitId);

//         let updatedSubkits;

//         if (existingSubkit) {
//           // update qty of this subkit
//           updatedSubkits = k.SUBKITS!.map((s) =>
//             s._id === subkitId ? { ...s, qty: Number(value) } : s
//           );
//         } else {
//           // add new subkit
//           updatedSubkits = [
//             ...(k.SUBKITS ?? []),
//             { _id: subkitId, qty: Number(value) },
//           ];
//         }

//         return {
//           ...k,
//           qty: Number(value),
//           SUBKITS: updatedSubkits,
//         };
//       });

//       return updatedKits;
//     });
//   };

//   console.log(assignedKits);

//   const getValue = (kitId: string, subkitId: string) => {
//     const KIT = assignedKits?.find((kit) => kit._id === kitId);
//     return Number(KIT?.SUBKITS?.find((s) => s._id === subkitId)?.qty ?? 0);
//   };

//   // Helper function to check if all subkits are selected for a given kit
//   const areAllSubkitsSelected = (kit: KitItem): boolean => {
//     if (!kit.subkits || kit.subkits.length === 0) return false;

//     const assignedKit = assignedKits?.find((k) => k._id === kit._id);
//     if (!assignedKit || !assignedKit.SUBKITS) return false;

//     return kit.subkits.every((subkit) =>
//       assignedKit.SUBKITS?.some((s) => s._id === subkit._id)
//     );
//   };

//   // Helper function to check if some (but not all) subkits are selected
//   const areSomeSubkitsSelected = (kit: KitItem): boolean => {
//     if (!kit.subkits || kit.subkits.length === 0) return false;

//     const assignedKit = assignedKits?.find((k) => k._id === kit._id);
//     if (!assignedKit || !assignedKit.SUBKITS) return false;

//     const selectedCount = kit.subkits.filter((subkit) =>
//       assignedKit.SUBKITS?.some((s) => s._id === subkit._id)
//     ).length;

//     return selectedCount > 0 && selectedCount < kit.subkits.length;
//   };

//   // Helper function to check if all subkits have enough stock for "Select All"
//   const canSelectAllSubkits = (kit: KitItem): boolean => {
//     if (!kit.subkits || kit.subkits.length === 0) return false;

//     return kit.subkits.every(
//       (subkit) => subkit.totalQty != null && subkit.totalQty >= 1
//     );
//   };

//   // Helper function to check if a subkit was initially assigned (cannot be unchecked)
//   const isSubkitInitiallyAssigned = (
//     kitId: string,
//     subkitId: string
//   ): boolean => {
//     const initialKit = initiallyAssignedKits.find((kit) => kit._id === kitId);
//     if (!initialKit || !initialKit.SUBKITS) return false;
//     return initialKit.SUBKITS.some((subkit) => subkit._id === subkitId);
//   };

//   // Helper function to check if a parent kit was initially assigned
//   const isKitInitiallyAssigned = (kitId: string): boolean => {
//     return initiallyAssignedKits.some((kit) => kit._id === kitId);
//   };

//   // Handler for "Select All Subkits" checkbox
//   const handleSelectAllSubkits = (kit: KitItem, checked: boolean) => {
//     setAssignedKits((prev = []) => {
//       const existingKit = prev.find((k) => k._id === kit._id);

//       if (checked) {
//         // Select all subkits - add all subkits with qty = 1
//         const allSubkits =
//           kit.subkits
//             ?.filter((subkit) => subkit._id)
//             .map((subkit) => ({ _id: subkit._id!, qty: 1 })) || [];

//         if (!existingKit) {
//           // Create new kit entry with all subkits
//           return [
//             ...prev,
//             {
//               _id: kit._id,
//               qty: 1,
//               SUBKITS: allSubkits,
//             },
//           ];
//         } else {
//           // Update existing kit to include all subkits
//           return prev.map((k) => {
//             if (k._id !== kit._id) return k;

//             return {
//               ...k,
//               qty: 1,
//               SUBKITS: allSubkits,
//             };
//           });
//         }
//       } else {
//         // Unselect all subkits - but keep initially assigned ones
//         if (!existingKit) return prev;

//         return prev
//           .map((k) => {
//             if (k._id !== kit._id) return k;

//             // Keep only initially assigned subkits, remove newly added ones
//             const initialKit = initiallyAssignedKits.find(
//               (ik) => ik._id === kit._id
//             );
//             const subkitsToKeep =
//               k.SUBKITS?.filter((subkit) =>
//                 initialKit?.SUBKITS?.some((is) => is._id === subkit._id)
//               ) || [];

//             return {
//               ...k,
//               SUBKITS: subkitsToKeep,
//             };
//           })
//           .filter((k) => k.SUBKITS && k.SUBKITS.length > 0); // Remove kit if no subkits remain
//       }
//     });
//   };

//   // console.log(assignedKits);

//   if (loading) {
//     return (
//       <div className="flex items-center justify-center h-64">
//         <p className="text-gray-500 text-lg">Loading...</p>
//       </div>
//     );
//   }

//   const assignKitToStudent = async () => {
//     if (!student || !assignedKits || assignedKits.length === 0) {
//       toast.error("Please select at least one kit to assign");
//       return;
//     }

//     try {
//       setLoading(true);
//       await updateStudentKitDetails(student._id, { kits: assignedKits });
//       // return;
//       toast.success("Kit assigned successfully!");
//       // setRefetch((prev) => prev + 1);
//       fetchKits();
//       setStudent(null);
//       setAssignedKits([]);
//       setInitiallyAssignedKits([]);
//       setSelectedKit(null);
//     } catch (err: any) {
//       toast.error(
//         err?.response?.data?.message || "Failed to assign kit to student"
//       );
//     } finally {
//       setLoading(false);
//     }
//   };

//   const disableCheckBoxes = (
//     kitId: string,
//     subkitId: string,
//     isSubkit: boolean
//   ) => {
//     const KIT = kits.find((kit) => kit._id === kitId);
//     if (!isSubkit) {
//       if (KIT?.totalQty != null && KIT.totalQty < 1) return true;
//       const isAssignedAlready = assignedKits?.find((kit) => kit._id === kitId);
//       if (isAssignedAlready) return true;
//       return false;
//     }
//     const SUBKIT = KIT?.subkits?.find((subkit) => subkit._id === subkitId);
//     // console.log(SUBKIT?.totalQty && SUBKIT.totalQty < 1);

//     if (SUBKIT?.totalQty != null && SUBKIT.totalQty < 1) return true;

//     const assignedKit = assignedKits?.find((kit) => kit._id === kitId);
//     const isAssignedAlready = assignedKit?.SUBKITS?.find(
//       (subkit) => subkit._id === subkitId
//     );
//     if (isAssignedAlready) return true;

//     return false;
//   };

//   const disableCheckNumber = (
//     kitId: string,
//     subkitId: string,
//     isSubkit: boolean,
//     type: number
//   ) => {
//     // console.log(kitId, subkitId, isSubkit, type);

//     const KIT = kits.find((kit) => kit._id === kitId);
//     if (!isSubkit) {
//       if (KIT?.totalQty != null && KIT.totalQty < 1) return true;
//       const isAssignedAlready = assignedKits?.find((kit) => kit._id === kitId);
//       if (isAssignedAlready) return isAssignedAlready.qty >= type;
//       return false;
//     }

//     const assignedKit = assignedKits?.find((kit) => kit._id === kitId); //& parent kit

//     //^ check any of it subkit is assigned more than type
//     if (assignedKit?.SUBKITS) {
//       for (const subkit of assignedKit.SUBKITS) {
//         if (subkit.qty >= type) {
//           return true;
//         } else if (subkit.qty <= type) {
//           if (subkit._id === subkitId) {
//             return false;
//           } else {
//             return true;
//           }
//         }
//       }
//     }

//     // if (assignedKit?.SUBKITS && assignedKit.SUBKITS.length >= type) {
//     //   return true;
//     // }

//     // const isAssignedAlready = assignedKit?.SUBKITS?.find(
//     //   (subkit) => subkit._id === subkitId
//     // ); //& subkit

//     // if (isAssignedAlready && isAssignedAlready.qty >= type) {
//     //   return true;
//     // } else if (isAssignedAlready && isAssignedAlready.qty <= type) {
//     //   return false;
//     // } else {
//     //   // console.log("Locking", assignedKit?.SUBKITS);

//     //   if (!assignedKit?.SUBKITS) {
//     //     // && assignedKit?.SUBKITS?.length == 0) {
//     //     return false;
//     //   } else if (assignedKit?.SUBKITS && assignedKit.SUBKITS.length < type) {
//     //     // console.log("Locking");
//     //     return false;
//     //   } else {
//     //     return true;
//     //   }
//     // }
//     // {
//     //   // check wether student already has assigned a different subkit of same parent kit
//     //   if (assignedKit?.SUBKITS && assignedKit.SUBKITS.length == 0) {
//     //     return false;
//     //   } else {
//     //     return false;
//     //   }
//     // }

//     // const SUBKIT = KIT?.subkits?.find((subkit) => subkit._id === subkitId);
//     // // console.log(SUBKIT?.totalQty && SUBKIT.totalQty < 1);

//     // if (SUBKIT?.totalQty != null && SUBKIT.totalQty < 1) return true;

//     // return false;
//   };

//   if (loading) {
//     return (
//       <div className="flex items-center justify-center h-64">
//         <p className="text-gray-500 text-lg">Loading...</p>
//       </div>
//     );
//   }

//   // const renderArrangedKitsUI = () => {
//   //   if (!arrangedKits) return <></>;
//   //   for (const category in arrangedKits) {
//   //     <>
//   //       <h2 className="text-2xl font-bold text-gray-800 my-4 uppercase ">
//   //         {category}
//   //       </h2>
//   //       {arrangedKits[category].length > 0 && (
//   //         <div>
//   //           {arrangedKits[category].map((subkit, index) => (
//   //             <div>
//   //               <div>
//   //                 <p
//   //                   key={subkit._id}
//   //                   className="text-gray-700 py-2 px-4 border-b border-gray-200"
//   //                 >
//   //                   {subkit.name}
//   //                 </p>
//   //                 <input type="checkbox" name={subkit._id} id={subkit._id} />
//   //               </div>
//   //               <div>
//   //                 <p className="font-bold">STOCK</p>{" "}
//   //                 <span>{subkit.totalQty}</span>
//   //               </div>
//   //             </div>
//   //           ))}
//   //         </div>
//   //       )}
//   //     </>;
//   //   }
//   // };

//   return (
//     <Card className="bg-white border border-teal-100  transition-shadow duration-300">
//       <CardHeader className="bg-gradient-to-r from-teal-50 to-cyan-50 border-b border-teal-100 flex flex-row gap-5 items-center justify-between p-2">
//         <CardTitle className="flex text-lg items-center gap-3 text-teal-800">
//           <div className="p-2 bg-teal-100 rounded-lg">
//             <Users size={20} className="h-6 w-6 text-teal-600" />
//           </div>
//           Student Kit Assignment
//         </CardTitle>
//         <div className="flex gap-3 ">
//           <input
//             type="number"
//             placeholder="Enter Roll Number"
//             value={rollNo}
//             onChange={(e) => setRollNo(e.target.value)}
//             className="flex-1 py-2 px-4 text-xl ps-3 border border-brand-n rounded-xl outline-brand-n"
//           />
//           <Button
//             color="primary"
//             className="rounded-2xl bg-brand-n text-white"
//             onPress={searchStudent}
//             isLoading={loading}
//           >
//             Search
//           </Button>
//         </div>
//       </CardHeader>
//       <CardContent className="p-6">
//         <div className="w-full max-w-2xl mx-auto bg-white rounded-xl shadow p-6">
//           {student && (
//             <div className="flex flex-row justify-between items-center ">
//               <div className="bg-gray-100 p-4 rounded mb-4">
//                 <p>
//                   <b>Name:</b> {student.name}
//                 </p>
//                 <p>
//                   <b>Roll No:</b> {student.rollNo}
//                 </p>
//                 <p>
//                   <b>Batch:</b> {student.batch}
//                 </p>
//               </div>
//               <div>
//                 <Image
//                   src={
//                     student?.image?.url || "https://placehold.co/200x200/png"
//                   }
//                   alt={student.name}
//                   width={100}
//                   height={100}
//                 />
//               </div>
//             </div>
//           )}

//           {/* Kit Checklist */}
//         </div>

//         {student && (
//           <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl border border-[#139bab]/20 overflow-hidden px-2 ">
//             <div className="flex flex-row gap-1 flex-wrap justify-center items-center py-2 overflow-auto min-w-[350px]">
//               {kits.length > 0 &&
//                 kits.map((kit, index) => (
//                   <button
//                     key={index}
//                     className={` text-black border-2 border-gray-200 ${
//                       selectedKit?._id === kit._id
//                         ? "shadow-lg bg-[#139bab] text-white"
//                         : "shadow-sm bg-white text-black"
//                     }  rounded-lg px-4 py-1 w-fit text-center hover:scale-105 transform transition-all duration-200`}
//                     onClick={() => {
//                       //  const kitId = e.target.value;
//                       const selected = kits.find((KIT) => kit._id === KIT._id);
//                       setSelectedKit(selected || null);
//                     }}
//                   >
//                     {kit.name}
//                   </button>
//                 ))}
//             </div>

//             <div className="flex flex-row gap-5 justify-between items-center bg-gradient-to-r from-[#139bab]/10 to-blue-50 p-4 border-b border-[#139bab]/20">
//               <h3 className="text-xl font-bold text-[#139bab] flex items-center gap-2">
//                 <Box className="h-5 w-5" />
//                 Sub-kit Items for "{student?.name ?? ""}"
//               </h3>
//               <button
//                 onClick={assignKitToStudent}
//                 className="px-3 py-2 bg-green-600 border shadow-md rounded-full hover:bg-green-500 text-white flex items-center gap-2 hover:shadow-lg transition-all duration-200"
//               >
//                 Save
//               </button>
//             </div>

//             <div className="overflow-x-auto">
//               {/* {renderArrangedKitsUI()} */}
//               <table className="w-full">
//                 <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
//                   <tr>
//                     <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700 border-b border-gray-200">
//                       S.N
//                     </th>
//                     <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700 border-b border-gray-200">
//                       Name
//                     </th>
//                     <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700 border-b border-gray-200">
//                       Quantity/Assignment
//                     </th>
//                     <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700 border-b border-gray-200">
//                       Stock
//                     </th>
//                   </tr>
//                 </thead>
//                 <tbody className="divide-y divide-gray-100">
//                   {selectedKit &&
//                     selectedKit.distribution === 0 &&
//                     selectedKit.subkits &&
//                     selectedKit.subkits.length > 0 && (
//                       <tr className="bg-blue-50/50 border-b-2 border-blue-200">
//                         <td className="px-6 py-4 text-sm font-medium text-gray-900">
//                           <div className="w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold">
//                             ★
//                           </div>
//                         </td>
//                         <td className="px-6 py-4 text-sm font-bold text-blue-700">
//                           Select All Subkits
//                         </td>
//                         <td className="px-6 py-4">
//                           <input
//                             type="checkbox"
//                             checked={areAllSubkitsSelected(selectedKit)}
//                             ref={(input) => {
//                               if (input) {
//                                 input.indeterminate =
//                                   areSomeSubkitsSelected(selectedKit) &&
//                                   !areAllSubkitsSelected(selectedKit);
//                               }
//                             }}
//                             disabled={!canSelectAllSubkits(selectedKit)}
//                             title={
//                               !canSelectAllSubkits(selectedKit)
//                                 ? "Not enough stock to assign full kit"
//                                 : ""
//                             }
//                             onChange={(e) => {
//                               handleSelectAllSubkits(
//                                 selectedKit,
//                                 e.target.checked
//                               );
//                             }}
//                             className="transform scale-125"
//                           />
//                           {!canSelectAllSubkits(selectedKit) && (
//                             <span className="ml-2 text-xs text-red-500 font-medium">
//                               Insufficient stock
//                             </span>
//                           )}
//                         </td>
//                         <td className="px-6 py-4 text-sm text-blue-600 font-medium">
//                           Full Kit
//                         </td>
//                       </tr>
//                     )}

//                   {selectedKit?.subkits?.length == 0 && (
//                     <tr>
//                       <td className="px-6 py-4 text-sm font-medium text-gray-900">
//                         <div className="w-8 h-8 bg-[#139bab] text-white rounded-full flex items-center justify-center text-xs font-bold">
//                           1
//                         </div>
//                       </td>
//                       <td className="px-6 py-4 text-sm font-medium text-gray-900">
//                         <div className="w text-black rounded-full flex items-center justify-start text-xs font-bold">
//                           {selectedKit?.name ?? "N/A"}
//                         </div>
//                       </td>
//                       <td className="px-6 py-4 text-sm font-medium text-gray-900">
//                         {selectedKit?.distribution == 1 ? (
//                           <div>
//                             <input
//                               type="checkbox"
//                               disabled={disableCheckBoxes(
//                                 selectedKit._id,
//                                 "",
//                                 false
//                               )}
//                               onChange={(e) => {
//                                 if (e.target.checked) {
//                                   handleParentKitAdd(selectedKit._id);
//                                 } else {
//                                   if (isKitInitiallyAssigned(selectedKit._id)) {
//                                     toast.error(
//                                       "Cannot unassign already assigned items"
//                                     );
//                                     e.target.checked = true;
//                                     return;
//                                   }
//                                 }
//                               }}
//                               checked={assignedKits?.some(
//                                 (kit) => kit._id === selectedKit._id
//                               )}
//                             />
//                           </div>
//                         ) : selectedKit?.distribution == 2 ? (
//                           <div>
//                             <input
//                               type="number"
//                               min={0}
//                               max={2}
//                               disabled={disableCheckNumber(
//                                 selectedKit._id,
//                                 "",
//                                 false,
//                                 2
//                               )}
//                               onChange={(e) => {
//                                 handleKitAssignmentNumber(
//                                   selectedKit._id,
//                                   e.target.value,
//                                   ""
//                                 );
//                               }}
//                             />
//                           </div>
//                         ) : (
//                           <div>
//                             {" "}
//                             <input
//                               type="checkbox"
//                               disabled={disableCheckBoxes(
//                                 selectedKit._id,
//                                 "",
//                                 false
//                               )}
//                             />
//                           </div>
//                         )}
//                       </td>
//                       <td className="px-6 py-4 text-sm font-medium text-gray-900">
//                         {selectedKit?.totalQty ?? 0}
//                       </td>
//                     </tr>
//                   )}

//                   {selectedKit?.subkits && selectedKit.subkits.length > 0 ? (
//                     selectedKit.subkits.map((subkit, index) => (
//                       <tr
//                         key={subkit._id}
//                         className="hover:bg-gradient-to-r hover:from-[#139bab]/5 hover:to-blue-50/30 transition-all duration-200"
//                       >
//                         <td className="px-6 py-4 text-sm font-medium text-gray-900">
//                           <div className="w-8 h-8 bg-[#139bab] text-white rounded-full flex items-center justify-center text-xs font-bold">
//                             {index + 1}
//                           </div>
//                         </td>
//                         <td className="px-6 py-4">{subkit?.name ?? "N/A"}</td>
//                         <td className="px-6 py-4">
//                           {selectedKit?.distribution == 1 ? (
//                             <div>
//                               <input
//                                 type="checkbox"
//                                 disabled={disableCheckBoxes(
//                                   selectedKit._id,
//                                   subkit?._id ?? "",
//                                   true
//                                 )}
//                                 checked={getIsNeedToDisable(
//                                   selectedKit._id,
//                                   subkit?._id ?? ""
//                                 )}
//                                 onChange={(e) => {
//                                   setAssignedKits((prev) => {
//                                     if (!prev)
//                                       return [
//                                         {
//                                           _id: selectedKit._id,
//                                           qty: selectedKit.distribution,
//                                           SUBKITS: [
//                                             { _id: subkit?._id ?? "", qty: 1 },
//                                           ],
//                                         },
//                                       ];
//                                     const existingKit = prev.find(
//                                       (kit) => kit._id === selectedKit._id
//                                     );
//                                     if (!existingKit) {
//                                       return [
//                                         ...prev,
//                                         {
//                                           _id: selectedKit._id,
//                                           qty: selectedKit.distribution,
//                                           SUBKITS: [
//                                             { _id: subkit?._id ?? "", qty: 1 },
//                                           ],
//                                         },
//                                       ];
//                                     }
//                                     return prev;
//                                   });
//                                 }}
//                               />
//                             </div>
//                           ) : selectedKit?.distribution == 2 ? (
//                             <div>
//                               <input
//                                 type="number"
//                                 min={0}
//                                 max={2}
//                                 disabled={disableCheckNumber(
//                                   selectedKit._id,
//                                   subkit?._id ?? "",
//                                   true,
//                                   2
//                                 )}
//                                 onChange={(e) => {
//                                   handleKitAssignmentNumber(
//                                     selectedKit._id,
//                                     e.target.valueAsNumber > 2
//                                       ? "2"
//                                       : e.target.value,
//                                     subkit?._id ?? ""
//                                   );
//                                 }}
//                                 value={getValue(
//                                   selectedKit._id,
//                                   subkit?._id ?? ""
//                                 )}
//                                 className="border "
//                               />
//                             </div>
//                           ) : (
//                             <div>
//                               {" "}
//                               <input
//                                 type="checkbox"
//                                 disabled={disableCheckBoxes(
//                                   selectedKit._id,
//                                   subkit?._id ?? "",
//                                   true
//                                 )}
//                                 checked={getIsNeedToDisable(
//                                   selectedKit._id,
//                                   subkit?._id ?? ""
//                                 )}
//                                 onChange={(e) => {
//                                   const checked = e.target.checked;

//                                   if (
//                                     !checked &&
//                                     isSubkitInitiallyAssigned(
//                                       selectedKit._id,
//                                       subkit?._id ?? ""
//                                     )
//                                   ) {
//                                     toast.error(
//                                       "Cannot unassign already assigned items"
//                                     );
//                                     return;
//                                   }

//                                   setAssignedKits((prev = []) => {
//                                     const existingKit = prev.find(
//                                       (k) => k._id === selectedKit._id
//                                     );

//                                     if (!existingKit) {
//                                       if (!checked) return prev;
//                                       return [
//                                         ...prev,
//                                         {
//                                           _id: selectedKit._id,
//                                           qty:
//                                             selectedKit.distribution === 0
//                                               ? 1
//                                               : selectedKit.distribution,
//                                           SUBKITS: [
//                                             { _id: subkit?._id ?? "", qty: 1 },
//                                           ],
//                                         },
//                                       ];
//                                     }

//                                     return prev.map((kit) => {
//                                       if (kit._id !== selectedKit._id)
//                                         return kit;

//                                       const exists = kit.SUBKITS?.some(
//                                         (s) => s._id === subkit?._id
//                                       );

//                                       let updatedSubkits;

//                                       if (checked) {
//                                         if (!exists) {
//                                           updatedSubkits = [
//                                             ...(kit.SUBKITS ?? []),
//                                             { _id: subkit?._id ?? "", qty: 1 },
//                                           ];
//                                         } else {
//                                           updatedSubkits = kit.SUBKITS;
//                                         }
//                                       } else {
//                                         updatedSubkits = kit.SUBKITS?.filter(
//                                           (s) => s._id !== subkit?._id
//                                         );
//                                       }

//                                       return {
//                                         ...kit,
//                                         qty:
//                                           selectedKit.distribution === 0
//                                             ? 1
//                                             : kit.qty,
//                                         SUBKITS: updatedSubkits,
//                                       };
//                                     });
//                                   });
//                                 }}
//                               />
//                             </div>
//                           )}
//                         </td>
//                         <td className="px-6 py-4">{subkit?.totalQty ?? 0}</td>
//                       </tr>
//                     ))
//                   ) : (
//                     <tr>
//                       <td colSpan={4} className="px-6 py-12 text-center">
//                         <div className="flex flex-col items-center gap-3">
//                           <Box className="h-12 w-12 text-gray-300" />
//                           <div>
//                             <p className="text-gray-500 font-medium">
//                               No subkits available
//                             </p>
//                             <p className="text-gray-400 text-sm">
//                               This kit doesn't have any sub-kit items yet.
//                             </p>
//                           </div>
//                         </div>
//                       </td>
//                     </tr>
//                   )}
//                 </tbody>
//               </table>
//             </div>
//           </div>
//         )}
//       </CardContent>
//     </Card>
//   );
// }
