// "use client";

// import React, { useEffect, useState } from "react";
// import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
// import {
//   getKitDistributionCount,
//   getExtraDistributionCount,
// } from "@/server/sessions";
// import toast from "react-hot-toast";
// import {
//   Package,
//   TrendingUp,
//   Calendar,
//   Users,
//   AlertCircle,
// } from "lucide-react";

// interface DistributionData {
//   success: boolean;
//   sessionYear: string;
//   totals: {
//     totalKitsDistributed: number;
//     totalSubkitsDistributed: number;
//   };
//   kits: Array<{
//     _id: string;
//     distributedQty: number;
//     name: string;
//   }>;
//   subkits: Array<{
//     _id: string;
//     distributedQty: number;
//     name: string;
//   }>;
// }

// interface ExtraDistribution {
//   _id: string;
//   askedBy: string;
//   reason: string;
//   date: string;
//   kits: Array<{
//     _id: {
//       _id: string;
//       name: string;
//     };
//     qty: number;
//     date: string;
//     SUBKITS?: Array<{
//       _id: {
//         _id: string;
//         name: string;
//       };
//       qty: number;
//       date: string;
//     }>;
//   }>;
//   createdAt: string;
//   updatedAt: string;
// }

// interface ExtraDistributionData {
//   success: boolean;
//   count: number;
//   data: ExtraDistribution[];
// }

// const KitDistributionDetails = () => {
//   const [loading, setLoading] = useState(false);
//   const [distributionData, setDistributionData] =
//     useState<DistributionData | null>(null);
//   const [extraDistributionData, setExtraDistributionData] =
//     useState<ExtraDistributionData | null>(null);
//   const [sessionYear, setSessionYear] = useState("");
//   const [error, setError] = useState<string | null>(null);

//   // Generate current session year (e.g., 2025-2026)
//   useEffect(() => {
//     const currentYear = new Date().getFullYear();
//     const currentMonth = new Date().getMonth();
//     // If month is between January-March, use previous year
//     const academicYear =
//       currentMonth < 3
//         ? `${currentYear - 1}-${currentYear}`
//         : `${currentYear}-${currentYear + 1}`;
//     setSessionYear(academicYear);
//   }, []);

//   const fetchDistributionData = async () => {
//     if (!sessionYear) return;

//     try {
//       setLoading(true);
//       setError(null);
//       const data = await getKitDistributionCount(sessionYear);
//       setDistributionData(data);
//     } catch (err: any) {
//       const errorMessage =
//         err?.response?.data?.message || "Failed to fetch distribution data";
//       setError(errorMessage);
//       toast.error(errorMessage);
//       console.error("Error fetching distribution data:", err);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const fetchExtraDistributionData = async () => {
//     try {
//       setLoading(true);
//       setError(null);
//       const data = await getExtraDistributionCount();
//       setExtraDistributionData(data);
//     } catch (err: any) {
//       const errorMessage =
//         err?.response?.data?.message ||
//         "Failed to fetch extra distribution data";
//       setError(errorMessage);
//       toast.error(errorMessage);
//       console.error("Error fetching extra distribution data:", err);
//     } finally {
//       setLoading(false);
//     }
//   };

//   useEffect(() => {
//     if (sessionYear) {
//       fetchDistributionData();
//       fetchExtraDistributionData();
//     }
//   }, [sessionYear]);

//   const formatDate = (dateString: string) => {
//     return new Date(dateString).toLocaleDateString("en-US", {
//       year: "numeric",
//       month: "short",
//       day: "numeric",
//     });
//   };

//   const getSubjectColor = (name: string) => {
//     const firstChar = name.charAt(0).toLowerCase();
//     if (firstChar === "p") return "bg-blue-100 text-blue-700";
//     if (firstChar === "c") return "bg-green-100 text-green-700";
//     if (firstChar === "b") return "bg-purple-100 text-purple-700";
//     return "bg-gray-100 text-gray-700";
//   };

//   if (loading && !distributionData && !extraDistributionData) {
//     return (
//       <div className="flex items-center justify-center h-64">
//         <div className="text-center">
//           <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600 mx-auto mb-4"></div>
//           <p className="text-gray-500 text-lg">Loading distribution data...</p>
//         </div>
//       </div>
//     );
//   }

//   return (
//     <div className="space-y-6">
//       {/* Header */}
//       <Card className="bg-gradient-to-r from-teal-50 to-cyan-50 border-teal-200">
//         <CardHeader>
//           <CardTitle className="flex items-center gap-3 text-teal-800">
//             <div className="p-2 bg-teal-100 rounded-lg">
//               <TrendingUp size={24} className="text-teal-600" />
//             </div>
//             Kit Distribution Details
//           </CardTitle>
//         </CardHeader>
//       </Card>

//       {/* Session Year Selector */}
//       <Card>
//         <CardContent className="p-4">
//           <div className="flex items-center gap-4">
//             <label className="text-sm font-medium text-gray-700">
//               Session Year:
//             </label>
//             <input
//               type="text"
//               value={sessionYear}
//               onChange={(e) => setSessionYear(e.target.value)}
//               placeholder="e.g., 2025-2026"
//               className="px-4 py-2 border border-gray-300 rounded-lg outline-teal-500"
//             />
//             <button
//               onClick={() => {
//                 fetchDistributionData();
//                 fetchExtraDistributionData();
//               }}
//               disabled={loading}
//               className="px-4 py-2 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
//             >
//               {loading ? "Loading..." : "Refresh"}
//             </button>
//           </div>
//         </CardContent>
//       </Card>

//       {/* Error Display */}
//       {error && (
//         <Card className="border-red-200 bg-red-50">
//           <CardContent className="p-4">
//             <div className="flex items-center gap-3 text-red-700">
//               <AlertCircle size={20} />
//               <span>{error}</span>
//             </div>
//           </CardContent>
//         </Card>
//       )}

//       {/* Distribution Statistics */}
//       {distributionData && (
//         <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
//           {/* Total Stats */}
//           <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
//             <CardContent className="p-6">
//               <div className="flex items-center justify-between">
//                 <div>
//                   <p className="text-sm text-blue-600 font-medium mb-1">
//                     Total Kits Distributed
//                   </p>
//                   <p className="text-3xl font-bold text-blue-700">
//                     {distributionData.totals.totalKitsDistributed}
//                   </p>
//                 </div>
//                 <Package size={40} className="text-blue-600 opacity-60" />
//               </div>
//             </CardContent>
//           </Card>

//           <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
//             <CardContent className="p-6">
//               <div className="flex items-center justify-between">
//                 <div>
//                   <p className="text-sm text-purple-600 font-medium mb-1">
//                     Total Subkits Distributed
//                   </p>
//                   <p className="text-3xl font-bold text-purple-700">
//                     {distributionData.totals.totalSubkitsDistributed}
//                   </p>
//                 </div>
//                 <Package size={40} className="text-purple-600 opacity-60" />
//               </div>
//             </CardContent>
//           </Card>
//         </div>
//       )}

//       {/* Kits Distribution */}
//       {distributionData && distributionData.kits.length > 0 && (
//         <Card>
//           <CardHeader className="bg-gradient-to-r from-gray-50 to-gray-100">
//             <CardTitle className="text-lg flex items-center gap-2">
//               <Package size={20} />
//               Kits Distribution
//             </CardTitle>
//           </CardHeader>
//           <CardContent className="p-4">
//             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
//               {distributionData.kits.map((kit) => (
//                 <div
//                   key={kit._id}
//                   className="p-4 border-2 border-gray-200 rounded-xl hover:border-teal-400 hover:shadow-md transition-all"
//                 >
//                   <div className="flex items-center justify-between">
//                     <div>
//                       <p className="text-sm font-semibold text-gray-800">
//                         {kit.name}
//                       </p>
//                       <p className="text-xs text-gray-500 mt-1">
//                         Distributed: {kit.distributedQty}
//                       </p>
//                     </div>
//                     <div className="text-2xl font-bold text-teal-600">
//                       {kit.distributedQty}
//                     </div>
//                   </div>
//                 </div>
//               ))}
//             </div>
//           </CardContent>
//         </Card>
//       )}

//       {/* Subkits Distribution */}
//       {distributionData && distributionData.subkits.length > 0 && (
//         <Card>
//           <CardHeader className="bg-gradient-to-r from-gray-50 to-gray-100">
//             <CardTitle className="text-lg flex items-center gap-2">
//               <Package size={20} />
//               Subkits Distribution
//             </CardTitle>
//           </CardHeader>
//           <CardContent className="p-4">
//             <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
//               {distributionData.subkits.map((subkit) => (
//                 <div
//                   key={subkit._id}
//                   className={`p-3 border-2 rounded-xl transition-all ${getSubjectColor(
//                     subkit.name
//                   )}`}
//                 >
//                   <p className="text-xs font-semibold truncate">
//                     {subkit.name}
//                   </p>
//                   <p className="text-2xl font-bold mt-1">
//                     {subkit.distributedQty}
//                   </p>
//                 </div>
//               ))}
//             </div>
//           </CardContent>
//         </Card>
//       )}

//       {/* Extra Distributions */}
//       {extraDistributionData && extraDistributionData.data.length > 0 && (
//         <Card>
//           <CardHeader className="bg-gradient-to-r from-orange-50 to-orange-100">
//             <CardTitle className="text-lg flex items-center gap-2">
//               <Users size={20} />
//               Extra Stationary/Kit Assignment ({extraDistributionData.count})
//             </CardTitle>
//           </CardHeader>
//           <CardContent className="p-4">
//             <div className="space-y-4">
//               {extraDistributionData.data.map((distribution) => (
//                 <Card
//                   key={distribution._id}
//                   className="border-2 border-orange-200 hover:shadow-lg transition-shadow"
//                 >
//                   <CardContent className="p-4">
//                     {/* Header Info */}
//                     <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-orange-200">
//                       <div className="flex items-center gap-2">
//                         <Users size={16} className="text-orange-600" />
//                         <span className="font-semibold text-gray-800">
//                           {distribution.askedBy}
//                         </span>
//                       </div>
//                       <div className="flex items-center gap-2 text-sm text-gray-600">
//                         <Calendar size={14} />
//                         {formatDate(distribution.date)}
//                       </div>
//                     </div>

//                     {/* Reason */}
//                     <div className="mb-3">
//                       <span className="text-xs font-medium text-gray-500">
//                         Reason:
//                       </span>
//                       <p className="text-sm text-gray-700 mt-1">
//                         {distribution.reason}
//                       </p>
//                     </div>

//                     {/* Kits */}
//                     <div className="space-y-3">
//                       {distribution.kits.map((kit, kitIndex) => (
//                         <div
//                           key={kitIndex}
//                           className="bg-gray-50 rounded-lg p-3"
//                         >
//                           <div className="flex items-center justify-between mb-2">
//                             <span className="font-medium text-gray-800 text-sm">
//                               {kit._id.name}
//                             </span>
//                             <span className="text-xs bg-teal-100 text-teal-700 px-2 py-1 rounded-full">
//                               Qty: {kit.qty}
//                             </span>
//                           </div>

//                           {/* Subkits */}
//                           {kit.SUBKITS && kit.SUBKITS.length > 0 && (
//                             <div className="mt-2 pl-4 border-l-2 border-gray-300">
//                               <p className="text-xs text-gray-500 mb-2">
//                                 Subkits:
//                               </p>
//                               <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
//                                 {kit.SUBKITS.map((subkit, subkitIndex) => (
//                                   <div
//                                     key={subkitIndex}
//                                     className={`text-xs px-2 py-1 rounded-lg ${getSubjectColor(
//                                       subkit._id.name
//                                     )}`}
//                                   >
//                                     <span className="font-medium">
//                                       {subkit._id.name}
//                                     </span>
//                                     <span className="ml-1">×{subkit.qty}</span>
//                                   </div>
//                                 ))}
//                               </div>
//                             </div>
//                           )}
//                         </div>
//                       ))}
//                     </div>

//                     {/* Footer */}
//                     <div className="mt-3 pt-3 border-t border-gray-200 text-xs text-gray-500">
//                       Created: {formatDate(distribution.createdAt)}
//                     </div>
//                   </CardContent>
//                 </Card>
//               ))}
//             </div>
//           </CardContent>
//         </Card>
//       )}

//       {/* No Data Messages */}
//       {distributionData &&
//         distributionData.kits.length === 0 &&
//         distributionData.subkits.length === 0 && (
//           <Card>
//             <CardContent className="p-8 text-center">
//               <Package size={48} className="mx-auto text-gray-300 mb-3" />
//               <p className="text-gray-500">
//                 No distribution data found for session year {sessionYear}
//               </p>
//             </CardContent>
//           </Card>
//         )}

//       {extraDistributionData && extraDistributionData.data.length === 0 && (
//         <Card>
//           <CardContent className="p-8 text-center">
//             <Users size={48} className="mx-auto text-gray-300 mb-3" />
//             <p className="text-gray-500">No extra distributions found</p>
//           </CardContent>
//         </Card>
//       )}
//     </div>
//   );
// };

// export default KitDistributionDetails;
