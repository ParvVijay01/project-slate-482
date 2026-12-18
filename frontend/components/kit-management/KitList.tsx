import React, { useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Blocks,
  CopyPlus,
  FolderPlus,
  Package,
  Save,
  Trash2,
} from "lucide-react";
import { KitItem, subKitItem } from "@/types/kits";
import { deleteKit, deleteSubKit, manageSubkits } from "@/server/server";
import toast from "react-hot-toast";
import AlertSubmitter from "@/server/confirmAlert";

type Props = {
  kitItems: KitItem[]; // fetched kit items
  setKitItems: React.Dispatch<React.SetStateAction<KitItem[]>>;
  setRefetch: React.Dispatch<React.SetStateAction<number>>; // to trigger refetch in parent
};

const KitList = ({ kitItems, setKitItems, setRefetch }: Props) => {
  // subkit addition state
  const [addSubKitItem, setAddSubKitItem] = React.useState<KitItem | null>(
    null,
  );

  const nameRef = useRef<HTMLInputElement>(null);
  const qtyRef = useRef<HTMLInputElement>(null);

  const handleDeleteKit = async (kitId: string) => {
    if (!kitId) {
      toast.error("Invalid kit ID");
      return;
    }
    try {
      await AlertSubmitter(
        "Confirm Delete",
        "Are you sure you want to delete this kit? This action cannot be undone.",
        kitId,
        deleteKit,
      );
      setKitItems((prevItems) =>
        prevItems.filter((item) => item._id !== kitId),
      );
      toast.success("Kit deleted successfully");
    } catch (error) {
      console.error("Error deleting kit:", error);
      toast.error("Failed to delete kit. Please try again.");
    }
  };

  const handleSubItemAdd = () => {
    const enteredName = nameRef.current?.value?.trim().toLowerCase();
    const enteredQty = Number(qtyRef.current?.value);

    if (
      !enteredName ||
      !enteredQty ||
      Number.isNaN(enteredQty) ||
      enteredQty <= 0
    ) {
      toast.error("Please enter both sub-kit name and quantity");
      return;
    }

    const isNameExisting = addSubKitItem?.subkits?.some(
      (sk) => sk.name.trim().toLowerCase() === enteredName,
    );

    if (isNameExisting) {
      toast.error("Sub-kit name already exists");
      return;
    }

    setAddSubKitItem((prev) => {
      if (!prev) return prev;

      const prevSubkits = prev.subkits ?? [];

      const newSubkit: subKitItem = {
        _id: `tmp_${Date.now()}_${Math.random()}`,
        name: enteredName, // normalized
        totalQty: enteredQty,
        parentKit: prev._id,
      };

      const subkits = [...prevSubkits, newSubkit];

      const totalQty = subkits.reduce((sum, sk) => sum + sk.totalQty, 0);

      const updated: KitItem = {
        ...prev, // IMPORTANT — keep all other fields
        subkits,
        totalQty,
      };

      if (nameRef.current) nameRef.current.value = "";
      if (qtyRef.current) qtyRef.current.value = "";

      return updated;
    });
  };

  // console.log(addSubKitItem);

  const handleDeleteSubKit = async (index: number, kitId?: string) => {
    if (!kitId?.startsWith("tmp_")) {
      try {
        await AlertSubmitter(
          "Confirm Delete",
          "Are you sure you want to delete this sub-kit? This action cannot be undone.",
          kitId,
          deleteSubKit,
        );
        toast.success("Sub-kit deleted successfully");
      } catch (error) {
        console.error("Error deleting sub-kit:", error);
        toast.error("Failed to delete sub-kit. Please try again.");
        return;
      }
    }

    setAddSubKitItem((prev) => {
      if (!prev) return prev;

      const subkits = prev.subkits ?? [];

      // Remove item
      const updatedSubkits = subkits.filter((_, i) => i !== index);

      // Recalculate totalQty
      const totalQty = updatedSubkits.reduce(
        (sum, sk) => sum + (sk.totalQty || 0),
        0,
      );

      // Return fully valid KitItem
      return {
        ...prev,
        subkits: updatedSubkits,
        totalQty,
      };
    });
  };

  const saveItems = async () => {
    try {
      const response = await AlertSubmitter(
        "Confirm Save",
        "Are you sure you want to save the changes to this kit and its sub-kits?",
        {
          kitId: addSubKitItem?._id,
          totalQty: addSubKitItem?.totalQty,
          subkits: addSubKitItem?.subkits,
        },
        manageSubkits,
      );

      setRefetch((prev) => prev + 1);
      console.log("response after adding subkits", response);
      toast.success("Kit items saved successfully");
    } catch (error) {
      console.error("Error saving kit items:", error);
      toast.error("Failed to save kit items. Please try again.");
    }
  };

  return (
    <div
      className={` ${
        addSubKitItem
          ? "grid grid-cols-2"
          : "lg:grid grid-cols-1 flex flex-row gap-3 flex-wrap"
      } gap-8`}
    >
      <Card className="bg-white  border border-teal-100  transition-shadow duration-300">
        <CardHeader className="bg-gradient-to-r from-teal-50 to-cyan-50 border-b border-teal-100">
          <CardTitle className="flex items-center gap-3 text-teal-800">
            <div className="p-2 bg-teal-100 rounded-lg">
              <Package className="h-6 w-6 text-teal-600" />
            </div>
            Inventory
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="space-y-4  overflow-y-auto">
            {kitItems.length === 0 ? (
              <div className="text-center py-8">
                <Package className="h-12 w-12 text-teal-300 mx-auto mb-4" />
                <p className="text-teal-600 font-medium">No kit items found</p>
                <p className="text-gray-500 text-sm">
                  Add your first kit item to get started
                </p>
              </div>
            ) : (
              kitItems.map((item) => (
                <div
                  key={item._id}
                  className="group p-4 border border-teal-100 rounded-xl hover:border-teal-300 hover:shadow-md transition-all duration-300 bg-gradient-to-r from-white to-teal-50/30"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="font-semibold text-teal-800 text-lg mb-1">
                        {item?.name?.toUpperCase()}
                      </div>
                      <div className="text-gray-600 text-sm leading-relaxed">
                        {item.description || "No description provided"}
                      </div>
                    </div>
                    <button
                      className=" p-2 text-blue-500 hover:text-blue-700 hover:bg-red-50 rounded-lg transition-all duration-300 transform hover:scale-110"
                      onClick={() => {
                        setAddSubKitItem(JSON.parse(JSON.stringify(item)));
                        // console.log("handle click", item);
                      }}
                      title="Add Sub-Kit item"
                    >
                      {/* <CopyPlus /> */}
                      <CopyPlus color="green" className="w-5 h-5" />
                    </button>
                    {/* <button
                      className=" p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-all duration-300 transform hover:scale-110"
                      onClick={() => handleDeleteKit(item._id)}
                      title="Delete kit item"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button> */}
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Adding subkit items */}
      {addSubKitItem && (
        <Card className="bg-white  border border-teal-100  transition-shadow duration-300">
          <CardHeader className="bg-gradient-to-r from-blue-200 to-cyan-50 border-b border-teal-100 flex flex-row gap-2 justify-between items-center">
            <CardTitle className="flex items-center gap-3 text-teal-800">
              <div className="p-2 bg-blue-300 rounded-lg">
                {/* <Blocks /> */}
                <Blocks className="h-6 w-6 text-blue-600" />
              </div>
              Edit{" "}
              {addSubKitItem?.name
                ? addSubKitItem.name.charAt(0).toUpperCase() +
                  addSubKitItem.name.slice(1)
                : "N/A"}
            </CardTitle>
            <div className="flex flex-row justify-center items-center gap-4 py-2">
              <button
                className="flex flex-row gap-4 border p-2 text-green-500 hover:text-green-700 hover:bg-green-50 rounded-lg transition-all duration-300 transform hover:scale-110"
                onClick={() => saveItems()}
                title="Delete kit item"
              >
                <Save className="w-5 h-5" /> Save
              </button>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            <div className="space-y-4 max-h-96 overflow-y-auto">
              {/* {addSubKitItem?.subkits?.length === 0 ? ( */}
              <div className="text-center py-8 bg-blue-50 border border-blue-100 px-2 rounded-lg">
                <div className="flex-1 flex flex-row gap-2">
                  <input
                    ref={nameRef}
                    type="text"
                    className="w-[65%] ps-2 border border-gray-300 rounded-lg outline-teal-400 px-3 py-3"
                    placeholder="sub-kit name"
                  />
                  <input
                    type="number"
                    // disabled
                    ref={qtyRef}
                    className="max-w-[40%] border border-gray-300 rounded-lg outline-teal-400 px-3 py-3"
                    placeholder="sub-kit quantity"
                  />
                  <button
                    type="submit"
                    className="flex flex-row gap-4 border p-2 bg-blue-100 text-blue-500 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-all duration-300 transform hover:scale-110"
                    onClick={handleSubItemAdd}
                    title="Add Sub-Kit item"
                  >
                    {/* <CopyPlus /> */}
                    <CopyPlus color="blue" className="w-5 h-5" />
                  </button>
                </div>
              </div>
              {/* ) : ( */}
              {addSubKitItem?.subkits?.map((item, index) => (
                <div
                  key={item?._id}
                  className="group p-4 border border-teal-100 rounded-xl hover:border-teal-300 hover:shadow-md transition-all duration-300 bg-gradient-to-r from-white to-teal-50/30"
                >
                  <div className="flex justify-between items-start flex-row gap-4">
                    {/* <form action="" className="flex flex-row gap-4"> */}
                    <div className="flex-1 flex flex-row gap-2">
                      <input
                        disabled
                        type="text"
                        value={addSubKitItem?.subkits![index]?.name ?? "N/A"}
                        className="w-[65%] ps-2 border border-gray-300 rounded-lg outline-teal-400 px-3 py-3"
                        placeholder="sub-kit name"
                      />
                      <input
                        type="number"
                        disabled
                        className="max-w-[40%] border border-gray-300 rounded-lg outline-teal-400 px-3 py-3"
                        placeholder="sub-kit quantity"
                        value={
                          addSubKitItem?.subkits![index]?.totalQty ?? "N/A"
                        }
                      />
                    </div>
                    {/* 
                    <button
                      className="flex items-center  flex-row gap-4 border p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-all duration-300 transform hover:scale-110"
                      onClick={() => handleDeleteSubKit(index, item?._id)}
                      title="Delete kit item"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button> */}
                    {/* </form> */}
                  </div>
                </div>
              ))}
              {/* // )} */}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default KitList;
