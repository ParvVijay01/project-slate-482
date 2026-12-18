const { default: mongoose } = require("mongoose");
const Kit = require("../../models/Kit");
const Student = require("../../models/Student");
const SubKits = require("../../models/SubKits");
const { parseDate } = require("../../helper/RollNumber");
const ExtraKitAssignments = require("../../models/ExtraKitAssignments");
const KitLogs = require("../../models/KitLogs");
const KitDemandLogs = require("../../models/KitDemandLogs");
const KitSet = require("../../models/KitSet");
const ExcelJS = require("exceljs");
const Challan = require("../../models/Challan");

// Create new kit
exports.createKit = async (req, res) => {
  try {
    const {
      name,
      description,
      totalQty,
      distribution,
      targetCourse,
      isModule,
      priority,
    } = req.body;

    // console.log(req.body);
    if (!name || totalQty == null || distribution == null) {
      return res
        .status(400)
        .json({ message: "Name/Quantity/Distribution Details are required." });
    }

    // console.log(typeof isModule);

    if (!targetCourse || !Array.isArray(targetCourse)) {
      return res
        .status(400)
        .json({ message: "isModule and TargetCourse is required." });
    }

    const newKit = new Kit({
      name,
      description,
      totalQty,
      distribution,
      isModule: isModule,
      targetCourse,
      priority: priority ?? 1,
      subkits: [],
    });

    const kitLog = new KitLogs({
      name,
      description,
      totalQty,
      date: parseDate(new Date()),
      notes: "N/A",
      action: "add",
    });
    // save a kit log here

    const [kits, _1, _2] = await Promise.all([
      newKit.save(),
      kitLog.save(),
      Kit.find(),
    ]);
    res.status(201).json(kits);
  } catch (err) {
    res.status(500).json({ message: "Error creating kit", error: err.message });
  }
};

// Get all kits
exports.getAllKits = async (req, res) => {
  try {
    const kits = await Kit.find().sort({ createdAt: -1 }).populate("subkits");
    res.status(200).json(kits);
  } catch (err) {
    res
      .status(500)
      .json({ message: "Error fetching kits", error: err.message });
  }
};
exports.getAllKitsHoodieAndThisrtOnly = async (req, res) => {
  try {
    const kits = await Kit.find({
      kitType: { $in: ["t-shirt", "hoodie", "basic-kit"] },
    })
      .sort({ createdAt: -1 })
      .populate("subkits");
    res.status(200).json(kits);
  } catch (err) {
    res
      .status(500)
      .json({ message: "Error fetching kits", error: err.message });
  }
};
exports.getAllKitsWithNoSubkits = async (req, res) => {
  try {
    const kits = await Kit.find({ subkits: [] })
      .sort({ createdAt: -1 })
      .populate("subkits");
    res.status(200).json(kits);
  } catch (err) {
    res
      .status(500)
      .json({ message: "Error fetching kits", error: err.message });
  }
};
exports.getAllKitsForSetCreation = async (req, res) => {
  try {
    const kits = await Kit.find({
      subkits: [],
      distributionEnabled: true,
      distribution: 1,
    }).sort({ totalQty: -1 });
    // console.log(kits);
    const sets = await KitSet.find();

    res.status(200).json({ kits: kits, sets: sets });
  } catch (err) {
    res
      .status(500)
      .json({ message: "Error fetching kits", error: err.message });
  }
};

// Get single kit by ID
exports.getKitById = async (req, res) => {
  try {
    const kit = await Kit.findById(req.params.id);
    if (!kit) return res.status(404).json({ message: "Kit not found" });
    res.status(200).json(kit);
  } catch (err) {
    res.status(500).json({ message: "Error fetching kit", error: err.message });
  }
};

// Update kit
exports.updateKit = async (req, res) => {
  try {
    const {
      name,
      totalQty,
      isModule,
      targetCourse,
      description,
      distribution,
      priority,
    } = req.body;

    if (!req.params.id) {
      return res.status(400).json({
        success: false,
        message: `Kit ID not provided`,
      });
    }

    const DIST = Number(distribution);

    if (!name) {
      return res.status(400).json({
        success: false,
        message: `Name or quantity not provided`,
      });
    }

    if (!targetCourse || !Array.isArray(targetCourse)) {
      return res.status(400).json({
        success: false,
        message: `Target Course is required`,
      });
    }

    const EXISTING_KIT = await Kit.findById(req.params.id);

    if (!EXISTING_KIT) {
      return res.status(400).json({
        success: false,
        message: `Kit Doest Exists`,
      });
    }

    // EXISTING_KIT.name = name;
    EXISTING_KIT.description = description;
    EXISTING_KIT.isModule = isModule;
    EXISTING_KIT.targetCourse = targetCourse;
    EXISTING_KIT.distribution = DIST;
    EXISTING_KIT.priority = priority ?? EXISTING_KIT.priority;

    await EXISTING_KIT.save();

    return res.status(200).json(EXISTING_KIT);
  } catch (err) {
    res.status(500).json({ message: "Error updating kit", error: err.message });
  }
};

// Delete kit
exports.deleteKit = async (req, res) => {
  try {
    return res.status(401).json({ message: "deletion not allowed" });
    const deletedKit = await Kit.findByIdAndDelete(req.params.id);
    await SubKits.deleteMany({ parentKit: req.params.id });
    if (!deletedKit) return res.status(404).json({ message: "Kit not found" });

    // Remove kit reference from all students
    await Student.updateMany(
      { kit: req.params.id },
      { $pull: { kit: req.params.id } },
    );

    res.status(200).json({ message: "Kit deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: "Error deleting kit", error: err.message });
  }
};

exports.assignKitToStudent = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const { kits } = req.body;
    const { studentId } = req.params;
    // console.dir(kits);

    if (!studentId) {
      return res.status(400).json({ message: "invalid student id" });
    }

    const student = await Student.findById(studentId).session(session);

    if (!student) {
      return res.status(400).json({ message: "student not found" });
    }

    if (!Array.isArray(kits) || kits.length < 1) {
      return res
        .status(400)
        .json({ message: "Kits array may be empty or invalid" });
    }

    // await Promise.all(
    // kits.map(async (kit) => {
    // get the kit _id

    for (const kit of kits) {
      const _id = kit._id;
      //* find that if kit is exists or not ?
      const KIT = await Kit.findById(_id).session(session); //2
      // if not, then return
      if (!KIT) return;

      // if kit contains subkits, and its and array with length > 0 theb,
      if (
        kit?.SUBKITS &&
        Array.isArray(kit?.SUBKITS) &&
        kit.SUBKITS.length > 0
      ) {
        //* loop through every subkit
        for (const s of kit.SUBKITS) {
          //* find that , that particular subkit exists in the db ?
          const SUB_KIT = await SubKits.findById(s._id).session(session); //3
          //* if not, then return
          if (!SUB_KIT) continue;
          // console.log(SUB_KIT, s);
          // console.log("sub-kit itme ", s);
          //^ if subkit exists, then check wether that subkit is alredy assigned to the student or not ?
          const isSubKitAlreadyExists = student.kits.some(
            (stuKit) =>
              Array.isArray(stuKit.SUBKITS) &&
              stuKit.SUBKITS.some(
                (skt) => skt._id.toString() === s._id.toString(),
              ),
          );

          //^ if student dont contains that subkit
          if (!isSubKitAlreadyExists) {
            //^ Update the subkit quantity
            SUB_KIT.totalQty = Number(SUB_KIT.totalQty) - Number(s.qty);
            // await SUB_KIT.save(); // 4
            //* update the parent quantity as well
            KIT.totalQty = Number(KIT.totalQty) - Number(s.qty);
            //* save the kit
            await Promise.all([
              KIT.save({ session }),
              SUB_KIT.save({ session }),
            ]); // 5
          }
        }
      } else {
        // req.body kit doent contains the subkits, thats why we are here
        //* check wether the kit is already assigned to student
        const isKitAlreadyExists = student.kits.find(
          (k) => k._id.toString() === _id.toString(),
        );
        // *if not, update the quantity
        if (!isKitAlreadyExists) {
          KIT.totalQty = Number(KIT.totalQty) - Number(kit.qty);
          await KIT.save({ session }); // 6
        }
      }
    }
    // })
    // );
    student.kits = [
      ...kits.map((k) => {
        // console.log(k, k?.SUBKITS?.length);
        return {
          ...k,
          qty: Array.isArray(k?.SUBKITS)
            ? k?.SUBKITS?.length == 0
              ? 1
              : k?.SUBKITS?.length
            : 1,
          // console.log();
        };
      }),
    ];

    student.whatsAppNumber = student?.whatsAppNumber
      ? student?.whatsAppNumber
      : "9999999999";

    student.formNumber = student?.formNumber ? student?.formNumber : 1;
    await student.save({ session }); // 7
    session.commitTransaction();
    return res.status(200).json({ message: "kits updated" });

    // res.json({ success: true, student: updated, kits });
  } catch (err) {
    session.abortTransaction();
    console.error(err);
    res.status(500).json({ error: "Server error" });
  } finally {
    await session.endSession();
  }
};

exports.createSubkits = async (req, res) => {
  try {
    const { kitId, totalQty, subkits } = req.body;
    if (!kitId) {
      return res.status(400).json({ message: "kitId is required." });
    }

    const isKit = await Kit.findById(kitId);
    // console.log(isKit);

    if (!isKit) {
      return res.status(404).json({
        success: false,
        message: "No Kit Found",
      });
    }

    // If no subkits sent
    if (!Array.isArray(subkits) || subkits.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Subkits array is required.",
      });
    }

    // Process each subkit
    const subKitIDs = await Promise.all(
      subkits.map(async (sk) => {
        if (!sk?.name) {
          throw new Error(`${sk?.name} is not a valid sub-kit name`);
        }

        // Check if subkit exists
        let existing = await SubKits.findOne({ name: sk.name.toLowerCase() });

        if (!existing) {
          // Create new subkit
          existing = await SubKits.create({
            name: sk.name.toLowerCase(),
            totalQty: sk.totalQty ?? 0,
            parentKit: isKit._id,
          });

          const kitLog = await KitLogs.create({
            name: sk.name.toLowerCase(),
            description: "adding new subkit",
            totalQty: sk.totalQty ?? 0,
            action: "add",
            date: new Date(),
            notes: "New sub kit Added",
          });
          // await kitLog.save();
        }

        return existing._id;
      }),
    );

    const updatedKit = await Kit.findByIdAndUpdate(
      kitId,
      {
        totalQty: totalQty,
        subkits: subKitIDs,
      },
      { new: true },
    ).populate("subkits");

    res.status(201).json({
      success: true,
      message: "Subkits added successfully",
      kit: updatedKit,
    });
  } catch (err) {
    console.log(err);

    res.status(500).json({
      message: "Error creating Sub-kit",
      error: err.message,
    });
  }
};

exports.deleteSubkit = async (req, res) => {
  try {
    return res.status(400).json({
      success: false,
      message: `deletion not allowed`,
    });
    const { subkitId } = req.params;
    if (!subkitId) {
      return res.status(400).json({
        success: false,
        message: `No Subkit ID Provided`,
      });
    }

    // 1. Check if subkit exists
    const subkit = await SubKits.findById(subkitId);
    if (!subkit) {
      return res.status(404).json({
        success: false,
        message: "Subkit not found",
      });
    }

    // 2. Delete subkit from SubKits collection
    await SubKits.findByIdAndDelete(subkitId);

    // 3. Remove this subkit ID from ALL kits that reference it
    await Kit.updateMany(
      { subkits: subkitId }, // find kits that contain this id
      { $pull: { subkits: subkitId } }, // remove it from the array
    );

    // 4. Respond
    return res.status(200).json({
      success: true,
      message: "Subkit deleted and removed from all kits",
      deletedSubkit: subkit,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Something went wrong: Error while deleting",
      error: error?.message || undefined,
    });
  }
};

exports.updateSubkit = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { subkitId } = req.params;
    const { name, totalQty } = req.body;

    // Basic validation
    if (!subkitId) {
      return res.status(400).json({
        success: false,
        message: "No Subkit ID Provided",
      });
    }

    // allow totalQty = 0
    if (name == null || totalQty == null) {
      return res.status(400).json({
        success: false,
        message: "Name and totalQty are required",
      });
    }

    const QTY = Number(totalQty);
    if (isNaN(QTY)) {
      return res.status(400).json({
        success: false,
        message: "Invalid totalQty",
      });
    }

    // Fetch existing subkit
    const oldSubkit = await SubKits.findById(subkitId).session(session);
    if (!oldSubkit) {
      return res.status(404).json({
        success: false,
        message: "Subkit not found",
      });
    }

    const prevQty = Number(oldSubkit.totalQty);
    const parentKitId = oldSubkit.parentKit;
    const cleanName = name.toLowerCase().trim();

    // Duplicate check (transaction-safe)
    const isDuplicate = await SubKits.findOne({
      parentKit: parentKitId,
      name: cleanName,
      _id: { $ne: subkitId },
    }).session(session);

    if (isDuplicate) {
      await session.abortTransaction();
      return res.status(409).json({
        success: false,
        message: "Subkit name already exists under this kit",
      });
    }

    // Update subkit
    const updatedSubkit = await SubKits.findByIdAndUpdate(
      subkitId,
      {
        // name: cleanName,
        totalQty: QTY,
      },
      { new: true, session },
    );

    const kitLog = new KitLogs({
      name: cleanName,
      description: "updating subkit qty",
      totalQty: QTY,
      action: QTY > 0 ? "add" : "remove",
      date: new Date(),
      notes: "New Module Added",
    });
    await kitLog.save();

    // Fetch parent kit
    const parentKit = await Kit.findById(parentKitId).session(session);
    if (!parentKit) {
      throw new Error("Parent kit not found");
    }

    // Recalculate parent kit quantity safely
    const prevKitTotal = Number(parentKit.totalQty) || 0;
    const newKitQty = prevKitTotal - prevQty + QTY;

    if (newKitQty < 0) {
      throw new Error("Parent kit quantity cannot be negative");
    }

    parentKit.totalQty = newKitQty;
    await parentKit.save({ session });

    // Save kit log if quantity changed
    if (prevQty !== QTY) {
      await KitLogs.create(
        [
          {
            name: cleanName,
            description:
              QTY > prevQty
                ? "Subkit quantity increased"
                : "Subkit quantity decreased",
            totalQty: QTY,
            notes: `Prev subkit QTY: ${prevQty} || Updated subkit QTY: ${QTY}`,
            kitId: parentKitId,
            subkitId: subkitId,
          },
        ],
        { session },
      );
    }

    // Commit transaction
    await session.commitTransaction();

    return res.status(200).json({
      success: true,
      message: "Subkit updated successfully",
      subkit: updatedSubkit,
      parentKit,
    });
  } catch (error) {
    await session.abortTransaction();
    return res.status(500).json({
      success: false,
      message: "Something went wrong while updating subkit",
      error: error.message,
    });
  } finally {
    session.endSession();
  }
};

exports.assignKitToStudentV2 = async (req, res) => {
  //& getting session
  const session = await mongoose.startSession();
  //& starting transaction
  session.startTransaction();

  try {
    const { studentId, email } = req.params;
    const { kits } = req.body;

    // if()

    //& checking studentId and kits array
    if (!studentId || !Array.isArray(kits) || kits.length === 0) {
      return res.status(400).json({ message: "Invalid input" });
    }

    //& checking is student exists in the DB ?
    const student = await Student.findById(studentId).session(session);
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    //& loop through every received kit
    for (const kitInput of kits) {
      const kitId = kitInput._id; // & get the kit id
      if (!kitId) continue; //& !kitid then continue

      const kit = await Kit.findById(kitId).session(session); //& find kit by id
      if (!kit) continue; //& if kit not found then continue

      let studentKit = student.kits.find(
        (k) => k._id.toString() === kitId.toString(),
      ); //& fetch the same kit from the student kits

      let totalKitDelta = 0; //& overall kit quantity need to be updated
      const updatedSubkits = []; //& total subkits need to be adjusted in the sutdent kits->subkit

      //& check if the receivedkit contains any new subkits ?
      if (Array.isArray(kitInput.SUBKITS) && kitInput.SUBKITS.length > 0) {
        for (const s of kitInput.SUBKITS) {
          //& loop through every subkit of a kit (parentkit)

          const newQty = Number(s.qty || 1); //& get the new quantity of the subkit that is need to be adjusted
          const subkitId = s._id; //& id of the subkit that is need to be adjusted

          //& fetch the subkit from studentKit (fetched earlier: 579)
          let existingSubkit = studentKit?.SUBKITS?.find(
            (sk) => sk._id.toString() === subkitId.toString(),
          );

          //& if subkit exists
          if (existingSubkit) {
            //& delta variable to determine how much quantity need to be adjusted from the subkit
            const delta = newQty - existingSubkit.qty;
            //& is > 0 then
            if (delta > 0) {
              //& find the subkit
              const subkit = await SubKits.findById(subkitId).session(session);
              //& check the stocks
              if (!subkit || subkit.totalQty < delta) {
                throw new Error(
                  `Insufficient kit stock : subkit.totalQty < delta ${subkit?.totalQty < delta} ${subkit?.totalQty}  " < " + ${delta}`,
                );
              }

              //& update the subkit qty
              await SubKits.updateOne(
                { _id: subkitId },
                { $inc: { totalQty: -delta } },
                { session },
              );

              existingSubkit.qty = newQty; //* updating existing subkit qty of the student's kits
              totalKitDelta += delta; //* updating total qty need to be adjusted in the parent kit
            }
          } else {
            //& subkit not exists
            //& find the subkit by id
            const subkit = await SubKits.findById(subkitId).session(session);
            //& check inventry stocks
            if (!subkit || subkit.totalQty < newQty) {
              throw new Error(
                `Insufficient kit stock : subkit.totalQty < newQty ${subkit?.totalQty < newQty} ${subkit?.totalQty}  " < " + ${newQty}`,
              );
            }

            //& update the subkit qty
            await SubKits.updateOne(
              { _id: subkitId },
              { $inc: { totalQty: -newQty } },
              { session },
            );

            //& push the subkit to the student kits->subkit array
            updatedSubkits.push({
              _id: subkitId,
              qty: newQty,
              date: new Date(),
              distributedBy: email?.trim()?.toLowerCase() || "SYSTEM",
            });

            //& update the parent kit qty delta variable
            totalKitDelta += newQty;
          }
        }
      } else {
        //& if not subkits exists , then only update the parent kit qty
        //! update only when not existed before
        if (!studentKit || studentKit.qty < kit.distribution) {
          totalKitDelta = Number(kitInput.qty || 1);
        }
      }

      if (totalKitDelta === 0) continue;
      // console.log(kit);
      // console.log(totalKitDelta);

      if (kit.totalQty < totalKitDelta) {
        throw new Error(
          `Insufficient kit stock ${kit?.totalQty < totalKitDelta} ${kit?.totalQty}  " < " + ${totalKitDelta}`,
        );
      }

      //& update the parent kit qty
      await Kit.updateOne(
        { _id: kitId },
        { $inc: { totalQty: -totalKitDelta } },
        { session },
      );

      if (studentKit) {
        studentKit.qty += totalKitDelta;
        studentKit.SUBKITS.push(...updatedSubkits);
      } else {
        student.kits.push({
          _id: kitId,
          qty: totalKitDelta,
          distributedBy: email?.trim()?.toLowerCase() || "SYSTEM",
          SUBKITS: updatedSubkits,
          date: new Date(),
        });
      }
    }

    student.formNumber = student.formNumber ?? new Date().getTime();
    await student.save({ session });
    await session.commitTransaction();

    return res.status(200).json({
      success: true,
      message: "Kits updated successfully",
    });
  } catch (err) {
    await session.abortTransaction();
    return res.status(500).json({
      message: "Kit assignment failed",
      error: err.message,
    });
  } finally {
    session.endSession();
  }
};

exports.extraKitAssignment = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { askedBy, reason, date } = req.params;
    const { kits } = req.body;

    if (!askedBy || !reason || !date) {
      return res.status(400).json({
        success: false,
        message: "Invalid inputs",
      });
    }

    const parsedDate = parseDate(date);
    if (!parsedDate) {
      return res.status(400).json({
        success: false,
        message: "Invalid Date",
      });
    }

    if (!Array.isArray(kits) || kits.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid kits input",
      });
    }

    for (const kitInput of kits) {
      const kitId = kitInput._id;
      if (!kitId) continue;

      const kit = await Kit.findById(kitId).session(session);
      if (!kit) continue;

      let totalKitDelta = 0;

      // Handle subkits
      if (Array.isArray(kitInput.SUBKITS) && kitInput.SUBKITS.length > 0) {
        for (const s of kitInput.SUBKITS) {
          const subkitId = s._id;
          const qty = Number(s.qty || 1);

          const subkit = await SubKits.findById(subkitId).session(session);
          if (!subkit || subkit.totalQty < qty) {
            throw new Error("Insufficient subkit stock");
          }

          await SubKits.updateOne(
            { _id: subkitId },
            { $inc: { totalQty: -qty } },
            { session },
          );

          totalKitDelta += qty;
        }
      } else {
        totalKitDelta = Number(kitInput.qty || 1);
      }

      if (totalKitDelta === 0) continue;

      if (kit.totalQty < totalKitDelta) {
        throw new Error("Insufficient kit stock");
      }

      await Kit.updateOne(
        { _id: kitId },
        { $inc: { totalQty: -totalKitDelta } },
        { session },
      );
    }

    const extraAssignment = new ExtraKitAssignments({
      askedBy,
      reason,
      date: parsedDate,
      kits,
    });

    await extraAssignment.save({ session });
    await session.commitTransaction();

    return res.status(200).json({
      success: true,
      message: "Extra kits assigned successfully",
    });
  } catch (err) {
    await session.abortTransaction();
    return res.status(500).json({
      success: false,
      message: "Kit assignment failed",
      error: err.message,
    });
  } finally {
    session.endSession();
  }
};

exports.getKitDistributionBySessionYear = async (req, res) => {
  try {
    const { sessionYear } = req.params;

    if (!sessionYear) {
      return res.status(400).json({
        success: false,
        message: "sessionYear is required",
      });
    }

    const kits = await Student.aggregate([
      /* =====================
         MATCH SESSION
      ===================== */
      {
        $match: {
          sessionYear: sessionYear.toLowerCase(),
        },
      },

      /* =====================
         UNWIND KITS
      ===================== */
      { $unwind: "$kits" },

      /* =====================
         UNWIND SUBKITS (OPTIONAL)
      ===================== */
      {
        $unwind: {
          path: "$kits.SUBKITS",
          preserveNullAndEmptyArrays: true,
        },
      },

      /* =====================
         GROUP KIT + SUBKIT
      ===================== */
      {
        $group: {
          _id: {
            kitId: "$kits._id",
            subkitId: "$kits.SUBKITS._id",
          },
          kitQty: { $sum: "$kits.qty" },
          subkitQty: { $sum: "$kits.SUBKITS.qty" },
        },
      },

      /* =====================
         GROUP BY KIT
      ===================== */
      {
        $group: {
          _id: "$_id.kitId",
          distributedQty: { $first: "$kitQty" },
          subkits: {
            $push: {
              _id: "$_id.subkitId",
              distributedQty: "$subkitQty",
            },
          },
        },
      },

      /* =====================
         LOOKUP KIT DETAILS
      ===================== */
      {
        $lookup: {
          from: "kits",
          localField: "_id",
          foreignField: "_id",
          as: "kit",
        },
      },
      { $unwind: "$kit" },

      /* =====================
         LOOKUP SUBKIT DETAILS
      ===================== */
      {
        $lookup: {
          from: "subkits",
          localField: "subkits._id",
          foreignField: "_id",
          as: "subkitDetails",
        },
      },

      /* =====================
         MAP SUBKIT NAMES
      ===================== */
      {
        $addFields: {
          subkits: {
            $map: {
              input: "$subkits",
              as: "s",
              in: {
                _id: "$$s._id",
                distributedQty: "$$s.distributedQty",
                name: {
                  $let: {
                    vars: {
                      match: {
                        $arrayElemAt: [
                          {
                            $filter: {
                              input: "$subkitDetails",
                              cond: {
                                $eq: ["$$this._id", "$$s._id"],
                              },
                            },
                          },
                          0,
                        ],
                      },
                    },
                    in: "$$match.name",
                  },
                },
              },
            },
          },
        },
      },

      /* =====================
         CLEAN EMPTY SUBKITS
      ===================== */
      {
        $project: {
          _id: 1,
          name: "$kit.name",
          distributedQty: 1,
          subkits: {
            $filter: {
              input: "$subkits",
              cond: {
                $and: [
                  { $ne: ["$$this._id", null] },
                  { $gt: ["$$this.distributedQty", 0] },
                ],
              },
            },
          },
        },
      },
    ]);

    /* =====================
       TOTAL CALCULATIONS
    ===================== */
    const totalKitsDistributed = kits.reduce(
      (sum, k) => sum + k.distributedQty,
      0,
    );

    const totalSubkitsDistributed = kits.reduce(
      (sum, k) => sum + k.subkits.reduce((s, sk) => s + sk.distributedQty, 0),
      0,
    );

    return res.status(200).json({
      success: true,
      sessionYear,
      totals: {
        totalKitsDistributed,
        totalSubkitsDistributed,
      },
      kits,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch kit distribution",
      error: error.message,
    });
  }
};

exports.getExtraKitAssignments = async (req, res) => {
  try {
    const data = await ExtraKitAssignments.find()
      .sort({ date: -1, createdAt: -1 })
      .populate({
        path: "kits._id",
        select: "name",
      })
      .populate({
        path: "kits.SUBKITS._id",
        select: "name",
      });

    return res.status(200).json({
      success: true,
      count: data.length,
      data,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch extra kit assignments",
      error: err.message,
    });
  }
};

exports.returnKit = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { oldKit } = req.body;
    const { rollNo } = req.params;

    const ROLL_NUMBER = Number(rollNo);
    if (isNaN(ROLL_NUMBER)) {
      throw new Error("Invalid roll number");
    }

    // console.log(oldKit, req.body);

    if (!oldKit || !oldKit._id || !oldKit.qty) {
      throw new Error("Invalid OldKit Details");
    }

    //! Process the oldkit first
    //  locate kit in the db (if not, throw error and abort transaction)
    const KIT_IN_DB = await Kit.findById(oldKit._id).session(session);
    if (!KIT_IN_DB) {
      throw new Error("Kit not exists in the db");
    }

    const STUDENT = await Student.findOne({ rollNo: ROLL_NUMBER }).session(
      session,
    );
    if (!STUDENT) {
      throw new Error("student not found");
    }
    // const STUDENT_KITS = STUDENT.kits;
    // check student have that kit or not
    const STUDENT_KIT = STUDENT.kits.find(
      (kit) => kit._id.toString() === oldKit._id.toString(),
    );

    if (!STUDENT_KIT) {
      throw new Error("Invalid return, student dont have that kit");
    }

    if (Number(STUDENT_KIT.qty) !== Number(oldKit.qty)) {
      throw new Error("Returned kit quantity mismatch");
    }

    //& Student contain that kit now
    //  check is there any subkits
    let parentDelta = 0;
    if (Array.isArray(oldKit.subkits) && oldKit.subkits.length > 0) {
      // loop through every subkit oldKit.subkits ✅
      for (const sk of oldKit.subkits) {
        const subKitID = sk._id;

        //& check is reassign is the same subkit ?
        // const isReplacingSame = newKit.subkits.some(
        //   (s_k) => s_k._id.toString() === subKitID.toString()
        // );
        // if (isReplacingSame) {
        //   throw new Error("Replacing the same kit ");
        // }

        //& locate subkit in db ✅
        const DB_SUBKIT = await SubKits.findById(subKitID).session(session);
        if (!DB_SUBKIT) {
          //if not exist => throw error and abort transaction ✅
          throw new Error("Subkit Not Found In The DB");
        }

        // Check that subkit is exists in the student collection
        const STUDENT_SUBKIT = STUDENT_KIT.SUBKITS.find(
          (sk) => sk._id.toString() === subKitID.toString(),
        );

        // No, not exits, throw error and abort transaction
        if (!STUDENT_SUBKIT) {
          throw new Error("Student Doen't Have That Subkit");
        }

        if (Number(sk.qty) !== Number(STUDENT_SUBKIT.qty)) {
          throw new Error(
            "Retured Quantity Is Not Equal To  Assigned Quantity",
          );
        }
        //
        DB_SUBKIT.totalQty += sk.qty;
        parentDelta += sk.qty;
        const NEW_SUBKITS = STUDENT_KIT.SUBKITS.filter(
          (sk) => sk._id.toString() !== subKitID.toString(),
        );
        STUDENT_KIT.SUBKITS = NEW_SUBKITS;
        STUDENT_KIT.qty -= sk.qty;

        await DB_SUBKIT.save({ session });
        // log //  create a log
        await KitLogs.create(
          [
            {
              name: `${KIT_IN_DB.name}/${DB_SUBKIT.name}`,
              description: `Returned ${sk.qty} ${DB_SUBKIT.name} subkits of kit ${KIT_IN_DB.name}`,
              totalQty: sk.qty, // number
              date: new Date(), // Date object
              notes: "ADD", // or "RETURN"
            },
          ],
          { session },
        );
      }
    } else {
      // no subkits
      throw new Error("No Subkits Found Nothing to Replace");
    }

    if (STUDENT_KIT.qty === 0) {
      STUDENT.kits = STUDENT.kits.filter(
        (k) => k._id.toString() !== oldKit._id.toString(),
      );
    }

    // await STUDENT.save();
    KIT_IN_DB.totalQty += parentDelta;
    await KIT_IN_DB.save({ session });
    await STUDENT.save({ session });

    await session.commitTransaction();

    return res.status(200).json({
      success: true,
      message: "Kit Returned",
      date: STUDENT.kits,
    });

    /*
      1. locate kit in the db (if not, throw error and abort transaction) ✅
      2. check student have that kit or not (if not, throw error and abort transaction)  ✅
      3. check is there any subkits
          A: Yes ✅
            i:   loop through every subkit oldKit.subkits ✅
            ii:  locate subkit in db ✅
            iii: if not exist => throw error and abort transaction ✅
            iv:  if exists
                  - Check that subkit is exists in the student collection ✅
                    a.) No, not exits, throw error and abort transaction  ✅
                    b.) Yes, Exists
                        - Update the subkit qty (increment total removed value) ✅
                        - update the parentQty delta variable ✅
                        - Remove subkit from the student kit/subkit ✅
                        - update the totalParent kit qty ✅
                        - save the Kit, Subkit and student
          // B: No
          //         - update the kit qty (increment total removed value)
          //         - remove the kit from student 
          //         - save kit and student
      */

    //* Process new kits ()
    // let NEW_SUBKITS = [];
    // let updateParentDelta = 0;
    // if (Array.isArray(newKit.subkits) && newKit.subkits.length > 0) {
    //   for (const nsk of newKit.subkits) {
    //     const subKitID = nsk._id.toString();
    //     //& locate subkit in db ✅
    //     const DB_SUBKIT = await SubKits.findById(subKitID).session(session);
    //     if (!DB_SUBKIT) {
    //       //if not exist => throw error and abort transaction ✅
    //       throw new Error("Subkit Not Found In The DB");
    //     }

    //     // Check that subkit is exists in the student collection
    //     const STUDENT_SUBKIT = STUDENT_KIT.SUBKITS.find(
    //       (sk) => sk._id.toString() === subKitID.toString()
    //     );

    //     // No, not exits, throw error and abort transaction (if item is already assigned then why reassign)
    //     if (STUDENT_SUBKIT) {
    //       throw new Error("Student Do Have That Subkit");
    //     }

    //     if (DB_SUBKIT.totalQty < nsk.qty) {
    //       throw new Error("Insufficient Subkit Stock");
    //     }

    //     DB_SUBKIT.totalQty -= nsk.qty;
    //     await DB_SUBKIT.save({ session });

    //     updateParentDelta += nsk.qty;
    //     const NEW_SK = { _id: subKitID, qty: nsk.qty, date: new Date() };
    //     NEW_SUBKITS.push(NEW_SK);
    //   }
    // } else {
    //   throw new Error("No New Kits To Replace");
    // }

    // STUDENT_KIT.SUBKITS.push(...NEW_SUBKITS);
    // STUDENT_KIT.qty += updateParentDelta;
    // KIT_IN_DB.totalQty -= updateParentDelta;
    // await KIT_IN_DB.save({ session });
    // await STUDENT.save({ session });

    /*
      1. locate kit in the db (if not, throw error and abort transaction) ✅
      2. check student have that kit or not  ✅
          A: YES student have that kit ✅
            B. check is there any subkits in the newKits ✅
            a: Yes
              i:   loop through every subkit ✅
              ii:  locate subkit in db ✅
              iii: if not exist => throw error and abort transaction ✅
              iv:  if exists
                    - Check that subkit is exists in the student collection ✅
                    a.) Yes exits, throw error and abort transaction ✅
                    b.) No, Not exits
                    - Update the subkit qty (decrement total assigned value) ✅
                    - update the parentQty delta variable (decrease) ✅
                    - add these subkit to the student kit/subkit ✅
                    - update the totalParent kit qty in student and Kit  ✅
                    - save the Kit, Subkit and student ✅
            b: No
                    throw error and abort transaction (no point here)
            B:  throw error and abort transaction (this condition not required)

    
    */
  } catch (error) {
    console.log(error);
    await session.abortTransaction();

    return res.status(500).json({
      success: false,
      message: "Error While! returning and reassigning the kits ",
      error: error.message,
    });
  } finally {
    await session.endSession();
  }
};

exports.assignKit = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { newKit } = req.body;
    const { rollNo } = req.params;

    const ROLL_NUMBER = Number(rollNo);
    if (isNaN(ROLL_NUMBER)) {
      throw new Error("Invalid roll number");
    }

    if (
      !newKit ||
      !newKit._id ||
      !Array.isArray(newKit.subkits) ||
      newKit.subkits.length === 0
    ) {
      throw new Error("Invalid NewKit Details");
    }

    // 1️⃣ Fetch Kit
    const KIT_IN_DB = await Kit.findById(newKit._id).session(session);
    if (!KIT_IN_DB) {
      throw new Error("Kit not found in database");
    }

    // 2️⃣ Fetch Student
    const STUDENT = await Student.findOne({ rollNo: ROLL_NUMBER }).session(
      session,
    );
    if (!STUDENT) {
      throw new Error("Student not found");
    }

    // 3️⃣ Prepare subkits FIRST (important)
    const ASSIGNED_SUBKITS = [];
    let parentDelta = 0;

    for (const nsk of newKit.subkits) {
      if (!nsk._id || !nsk.qty || nsk.qty <= 0) {
        throw new Error("Invalid subkit data");
      }

      const subKitID = nsk._id.toString();

      const DB_SUBKIT = await SubKits.findById(subKitID).session(session);
      if (!DB_SUBKIT) {
        throw new Error("Subkit not found in database");
      }

      // Check duplicates across ALL kits (safety)
      const ALREADY_HAS = STUDENT.kits.some((k) =>
        k.SUBKITS?.some((sk) => sk._id.toString() === subKitID),
      );
      if (ALREADY_HAS) {
        throw new Error(`Student already has subkit ${DB_SUBKIT.name}`);
      }

      if (DB_SUBKIT.totalQty < nsk.qty) {
        throw new Error(`Insufficient stock for subkit ${DB_SUBKIT.name}`);
      }

      if (KIT_IN_DB.name === "t-shirt") {
        STUDENT.tShirtSize = DB_SUBKIT.name;
      }
      // Deduct stock
      DB_SUBKIT.totalQty -= nsk.qty;
      await DB_SUBKIT.save({ session });

      ASSIGNED_SUBKITS.push({
        _id: subKitID,
        qty: nsk.qty,
        date: new Date(),
      });

      parentDelta += nsk.qty;

      // Log
      await KitLogs.create(
        [
          {
            name: `${KIT_IN_DB.name}/${DB_SUBKIT.name}`,
            description: `Assigned ${nsk.qty} ${DB_SUBKIT.name} subkits to student ${STUDENT.rollNo}`,
            totalQty: nsk.qty,
            date: new Date(),
            notes: `${ROLL_NUMBER}`,
            action: "return",
          },
        ],
        { session },
      );
    }

    // 4️⃣ Resolve or create parent kit
    let STUDENT_KIT = STUDENT.kits.find(
      (k) => k._id.toString() === newKit._id.toString(),
    );

    if (!STUDENT_KIT) {
      STUDENT.kits.push({
        _id: newKit._id,
        qty: parentDelta,
        SUBKITS: ASSIGNED_SUBKITS,
        date: new Date(),
      });
    } else {
      STUDENT_KIT.SUBKITS.push(...ASSIGNED_SUBKITS);
      STUDENT_KIT.qty += parentDelta;
    }

    // 5️⃣ Update parent kit stock
    if (KIT_IN_DB.totalQty < parentDelta) {
      throw new Error("Insufficient parent kit stock");
    }

    KIT_IN_DB.totalQty -= parentDelta;
    await KIT_IN_DB.save({ session });

    await STUDENT.save({ session });

    // 6️⃣ Commit
    await session.commitTransaction();

    return res.status(200).json({
      success: true,
      message: "Kit Assigned Successfully",
      data: STUDENT.kits,
    });
  } catch (error) {
    console.error(error);

    if (session.inTransaction()) {
      await session.abortTransaction();
    }

    return res.status(400).json({
      success: false,
      message: error.message,
    });
  } finally {
    await session.endSession();
  }
};

exports.updateKitQuantity = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const {
      onlyParent,
      parentId,
      parentName,
      subkitId,
      subkitName,
      SKqty,
      Pqty,
      date,
    } = req.body;

    if (!parentId || Pqty == null) {
      throw new Error("Invalid ParentId or Qty");
    }

    const PARENT_KIT = await Kit.findById(parentId).session(session);
    const KIT_DEMAND = await KitDemandLogs.findOne({ parentId }).session(
      session,
    );

    if (!PARENT_KIT) {
      throw new Error("Parent Kit Not Found");
    }

    if (onlyParent) {
      const P_QTY = parseInt(Pqty);
      if (isNaN(P_QTY)) {
        throw new Error("Invalid Qty");
      }

      if (PARENT_KIT.totalQty + P_QTY < 0) {
        throw new Error("Parent kit quantity cannot be negative");
      }

      PARENT_KIT.totalQty = PARENT_KIT.totalQty + P_QTY;
      await PARENT_KIT.save({ session });

      await KitLogs.create(
        [
          {
            name: `${PARENT_KIT.name}`,
            description: `add ${P_QTY}  ${PARENT_KIT.name}`,
            totalQty: P_QTY,
            date: date ? new Date(date) : new Date(),
            notes: "ADD",
            // studentRollNo: null,
            // studentId: null,
            action: P_QTY > 0 ? "add" : "remove",
          },
        ],
        { session },
      );
      //! update the kitDemandLogs
      if (KIT_DEMAND) {
        KIT_DEMAND.parentQty =
          KIT_DEMAND.parentQty - P_QTY < 1 ? 0 : KIT_DEMAND.parentQty - P_QTY;
        await KIT_DEMAND.save({ session });
      }
      await session.commitTransaction();

      return res.status(200).json({
        success: true,
        message: "Kit Details are updated",
        data: PARENT_KIT,
      });
    } else {
      if (!subkitId || SKqty == null) {
        throw new Error("Invalid subkit id or qty");
      }

      const SK_QTY = parseInt(SKqty);
      if (isNaN(SK_QTY)) {
        throw new Error("Invalid Qty");
      }

      const SUBKIT = await SubKits.findById(subkitId).session(session);
      if (!SUBKIT) {
        throw new Error("No Subkit found");
      }
      if (SUBKIT.totalQty + SK_QTY < 0 || PARENT_KIT.totalQty + SK_QTY < 0) {
        throw new Error("Kit quantity cannot be negative");
      }
      SUBKIT.totalQty = SUBKIT.totalQty + SK_QTY;
      PARENT_KIT.totalQty = PARENT_KIT.totalQty + SK_QTY;
      await SUBKIT.save({ session });
      await PARENT_KIT.save({ session });
      await KitLogs.create(
        [
          {
            name: `${SUBKIT.name}`,
            description: `add ${SK_QTY} ${SUBKIT.name}/${PARENT_KIT.name}`,
            totalQty: SK_QTY,
            date: date ? new Date(date) : new Date(),
            notes: "ADD",
            action: SK_QTY > 0 ? "add" : "remove",
          },
        ],
        { session },
      );
      //* Update the KitDemandLogs
      if (KIT_DEMAND) {
        const isSubkitDemand = KIT_DEMAND.subkits.find(
          (sk) => sk.subkitId.toString() === subkitId.toString(),
        );
        if (isSubkitDemand) {
          isSubkitDemand.qty -= SK_QTY;
          KIT_DEMAND.parentQty =
            KIT_DEMAND.parentQty - SK_QTY < 1
              ? 0
              : KIT_DEMAND.parentQty - SK_QTY;
          if (isSubkitDemand.qty < 1) {
            KIT_DEMAND.subkits = KIT_DEMAND.subkits.filter(
              (sk) => sk.subkitId.toString() !== subkitId.toString(),
            );
          }
          await KIT_DEMAND.save({ session });
        }
      }
      await session.commitTransaction();
      return res.status(200).json({
        success: true,
        message: "Kit details are updated",
        data: PARENT_KIT,
      });
    }
  } catch (error) {
    // console.log(error);
    await session.abortTransaction();
    return res.status(500).json({
      success: false,
      message: "Something went wrong: unable to update qty",
      error: error?.message || undefined,
    });
  } finally {
    await session.endSession();
  }
};

exports.addKitDemand = async (req, res) => {
  try {
    const { onlyParent, parentId, parentName, parentQty, subkit } = req.body;

    if (onlyParent) {
      return res.status(400).json({
        success: false,
        message: "Only Parent Cant be updated",
        data: null,
      });
    }

    if (!parentId || !subkit || parentQty == null || !parentName) {
      return res.status(400).json({
        success: false,
        message: `Invalid ParentId/Subkit/ParentQty/parentName`,
      });
    }

    if (!subkit?.subkitId || subkit?.qty == null || !subkit?.subkitName) {
      return res.status(400).json({
        success: false,
        message: `Invalid Subkit Details`,
      });
    }
    const PARENT_QTY = parseInt(parentQty);
    const SK_QTY = parseInt(subkit?.qty);

    if (isNaN(PARENT_QTY) || isNaN(SK_QTY)) {
      return res.status(400).json({
        success: false,
        message: `Invalid Qty's`,
      });
    }

    const [KIT_IN_DB, SUBKIT_IN_DB] = await Promise.all([
      Kit.findById(parentId),
      SubKits.findById(subkit?.subkitId),
    ]);

    if (!KIT_IN_DB) {
      return res.status(404).json({
        success: false,
        message: "Kit not found",
      });
    }
    if (!SUBKIT_IN_DB) {
      return res.status(404).json({
        success: false,
        message: "SubKit not found",
      });
    }

    const KIT_DEMAND = await KitDemandLogs.findOne({ parentId: parentId });

    if (KIT_DEMAND) {
      const isSubkit = KIT_DEMAND.subkits.find(
        (sk) => sk.subkitId.toString() === subkit?.subkitId.toString(),
      );

      if (isSubkit) {
        isSubkit.qty = isSubkit.qty + SK_QTY;
        // await isSubkit.save();
      } else {
        KIT_DEMAND.subkits.push({
          subkitName: subkit?.subkitName,
          subkitId: subkit?.subkitId,
          qty: SK_QTY,
        });
      }
      KIT_DEMAND.parentQty += PARENT_QTY;
      await KIT_DEMAND.save();
    } else {
      await KitDemandLogs.create({
        parentName: parentName,
        parentId: parentId,
        parentQty: PARENT_QTY,
        subkits: [
          {
            subkitName: subkit?.subkitName,
            subkitId: subkit?.subkitId,
            qty: SK_QTY,
          },
        ],
      });
    }
    return res.status(200).json({
      success: true,
      message: "Kit Demand Added",
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! setting demand ",
      error: error.message,
    });
  }
};
exports.getDemandData = async (req, res) => {
  try {
    const DEMANDS = await KitDemandLogs.find()
      // select ONLY fields that exist in KitDemandLogs schema
      .select("parentName parentQty parentId subkits createdAt updatedAt")

      // populate parent kit with selected fields
      .populate({
        path: "parentId",
        select: "name totalQty",
      })

      // populate subkits
      .populate({
        path: "subkits.subkitId",
        select: "name totalQty date",
      })

      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      message: "",
      data: DEMANDS,
    });
  } catch (error) {
    console.error("Error fetching demand data:", error);
    return res.status(500).json({
      success: false,
      message: "Error while getting demand data",
      error: error.message,
    });
  }
};

exports.getStudentKitsBySessionYear = async (req, res) => {
  try {
    const { sessionYear } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    if (!sessionYear) {
      return res.status(400).json({
        success: false,
        message: "rollNumber is required",
      });
    }

    const filter = { sessionYear: sessionYear };

    const [students, total] = await Promise.all([
      Student.find(filter)
        .select("name rollNo batch course kits")
        .populate({
          path: "kits._id",
          select: "name totalQty",
        })
        .populate({
          path: "kits.SUBKITS._id",
          select: "name totalQty",
        })
        .skip(skip)
        .limit(limit)
        .sort({ createdAt: -1 })
        .lean(),

      Student.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      message: "",
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      data: students,
    });
  } catch (error) {
    console.error("Error fetching student kits:", error);
    return res.status(500).json({
      success: false,
      message: "Error while fetching student kits",
      error: error.message,
    });
  }
};

/**
 * 📦 Export Kit and SubKit Inventory to Excel
 * Fetches all kits and subkits with their total and remaining quantities
 *
 * @route GET /api/kits/export-inventory
 * @returns Excel file download with kit inventory details
 */
exports.exportKitInventory = async (req, res) => {
  try {
    const kits = await Kit.find({}).populate("subkits").lean();

    if (!kits || kits.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No kits found",
      });
    }

    const ExcelJS = require("exceljs");
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Kit Inventory");

    // Columns
    worksheet.columns = [
      { header: "Type", key: "type", width: 12 },
      { header: "Kit Name", key: "kitName", width: 35 },
      { header: "SubKit Name", key: "subKitName", width: 35 },
      { header: "Remaining Qty", key: "remainingQty", width: 18 },
    ];

    // Build rows (NO calculations)
    kits.forEach((kit) => {
      // Kit row
      worksheet.addRow({
        type: "Kit",
        kitName: kit.name || "N/A",
        subKitName: "",
        remainingQty: kit.totalQty || 0,
      }).font = { bold: true };

      // Subkits rows
      if (kit.subkits?.length) {
        kit.subkits.forEach((subKit) => {
          worksheet.addRow({
            type: "SubKit",
            kitName: "",
            subKitName: subKit.name || "N/A",
            remainingQty: subKit.totalQty || 0,
          });
        });
      }
    });

    // Header styling
    worksheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    worksheet.getRow(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF4472C4" },
    };

    worksheet.views = [{ state: "frozen", ySplit: 1 }];

    const filename = `Kit_Inventory_${new Date().toISOString().split("T")[0]}.xlsx`;

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Export failed",
      error: error.message,
    });
  }
};

/**
 * 📦 Export Extra Kit Assignments to Excel
 * Fetches all extra kit assignments within a date range and exports to Excel
 *
 * @route GET /api/kits/export-extra-assignments
 * @query startDate - Start date (YYYY-MM-DD format)
 * @query endDate - End date (YYYY-MM-DD format)
 * @returns Excel file download with extra kit assignment details
 */
exports.exportExtraKitAssignments = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    // ✅ Validate date inputs
    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: "Both startDate and endDate are required",
      });
    }

    // Parse and validate dates
    const START = new Date(startDate);
    const END = new Date(endDate);
    END.setHours(23, 59, 59, 999); // Include entire end date

    if (isNaN(START) || isNaN(END)) {
      return res.status(400).json({
        success: false,
        message: "Invalid date format. Use YYYY-MM-DD",
      });
    }

    if (START > END) {
      return res.status(400).json({
        success: false,
        message: "startDate cannot be after endDate",
      });
    }

    // ✅ Fetch extra kit assignments within date range
    const assignments = await ExtraKitAssignments.find({
      date: { $gte: START, $lte: END },
    })
      .populate("kits._id", "name description totalQty")
      .populate("kits.SUBKITS._id", "name totalQty")
      .lean();

    if (!assignments || assignments.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No extra kit assignments found in the specified date range",
      });
    }

    // ✅ Process records and flatten for Excel
    const processedRecords = [];

    assignments.forEach((assignment) => {
      assignment.kits.forEach((kit) => {
        // Add main kit entry
        processedRecords.push({
          assignmentDate: assignment.date,
          askedBy: assignment.askedBy,
          reason: assignment.reason,
          type: "Kit",
          itemName: kit._id?.name || "N/A",
          itemQty: kit.qty || 0,
          itemDate: kit.date,
          subKitName: "",
          subKitQty: "",
          subKitDate: "",
          createdAt: assignment.createdAt,
        });

        // Add subkit entries if present
        if (kit.SUBKITS && kit.SUBKITS.length > 0) {
          kit.SUBKITS.forEach((subKit) => {
            processedRecords.push({
              assignmentDate: assignment.date,
              askedBy: assignment.askedBy,
              reason: assignment.reason,
              type: "SubKit",
              itemName: kit._id?.name || "N/A",
              itemQty: kit.qty || 0,
              itemDate: kit.date,
              subKitName: `  └─ ${subKit._id?.name || "N/A"}`,
              subKitQty: subKit.qty || 0,
              subKitDate: subKit.date,
              createdAt: assignment.createdAt,
            });
          });
        }
      });
    });

    // ✅ Handle case where no records found
    if (processedRecords.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No assignment records found",
      });
    }

    // ✅ Create Excel workbook
    const ExcelJS = require("exceljs");
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Extra Kit Assignments");

    // Define columns
    worksheet.columns = [
      { header: "Assignment Date", key: "assignmentDate", width: 18 },
      { header: "Asked By", key: "askedBy", width: 20 },
      { header: "Reason", key: "reason", width: 30 },
      { header: "Type", key: "type", width: 10 },
      { header: "Kit Name", key: "itemName", width: 25 },
      { header: "Kit Qty", key: "itemQty", width: 10 },
      { header: "Kit Date", key: "itemDate", width: 18 },
      { header: "SubKit Name", key: "subKitName", width: 30 },
      { header: "SubKit Qty", key: "subKitQty", width: 12 },
      { header: "SubKit Date", key: "subKitDate", width: 18 },
      { header: "Created At", key: "createdAt", width: 18 },
    ];

    // ✅ Add rows with formatted data
    processedRecords.forEach((record) => {
      const row = worksheet.addRow({
        assignmentDate: formatDateIST(record.assignmentDate),
        askedBy: record.askedBy,
        reason: record.reason,
        type: record.type,
        itemName: record.itemName,
        itemQty: record.itemQty,
        itemDate: formatDateIST(record.itemDate),
        subKitName: record.subKitName,
        subKitQty: record.subKitQty,
        subKitDate: formatDateIST(record.subKitDate),
        createdAt: formatDateIST(record.createdAt),
      });

      // Style Kit rows (bold)
      if (record.type === "Kit") {
        row.font = { bold: true };
        row.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFE8F4F8" }, // Light blue background for kits
        };
      }
    });

    // ✅ Style the header row
    worksheet.getRow(1).font = {
      bold: true,
      size: 12,
      color: { argb: "FFFFFFFF" },
    };
    worksheet.getRow(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF4472C4" }, // Dark blue
    };

    // ✅ Freeze header row
    worksheet.views = [{ state: "frozen", xSplit: 0, ySplit: 1 }];

    // ✅ Set response headers for Excel download
    const safeStartDate = START.toISOString().split("T")[0];
    const safeEndDate = END.toISOString().split("T")[0];
    const filename = `Extra_Kit_Assignments_${safeStartDate}_to_${safeEndDate}.xlsx`;

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

    // ✅ Write to response stream
    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error("Export Extra Kit Assignments Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to export extra kit assignments",
      error: error.message,
    });
  }
};

/**
 * 📦 Export Kit Demand Logs to Excel
 * Fetches all kit demand logs within a date range and exports to Excel
 *
 * @route GET /api/kits/export-demand-logs
 * @query startDate - Start date (YYYY-MM-DD format)
 * @query endDate - End date (YYYY-MM-DD format)
 * @returns Excel file download with kit demand log details
 */
exports.exportKitDemandLogs = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    // ✅ Validate date inputs
    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: "Both startDate and endDate are required",
      });
    }

    // Parse and validate dates
    const START = new Date(startDate);
    const END = new Date(endDate);
    END.setHours(23, 59, 59, 999); // Include entire end date

    if (isNaN(START) || isNaN(END)) {
      return res.status(400).json({
        success: false,
        message: "Invalid date format. Use YYYY-MM-DD",
      });
    }

    if (START > END) {
      return res.status(400).json({
        success: false,
        message: "startDate cannot be after endDate",
      });
    }

    // ✅ Fetch kit demand logs within date range
    const demandLogs = await KitDemandLogs.find({
      createdAt: { $gte: START, $lte: END },
    })
      .populate("parentId", "name description totalQty")
      .populate("subkits.subkitId", "name totalQty")
      .lean();

    if (!demandLogs || demandLogs.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No kit demand logs found in the specified date range",
      });
    }

    // ✅ Process records and flatten for Excel
    const processedRecords = [];

    demandLogs.forEach((log) => {
      // Add parent kit entry
      processedRecords.push({
        type: "Kit",
        parentName: log.parentName || log.parentId?.name || "N/A",
        parentQty: log.parentQty || 0,
        subkitName: "",
        subkitQty: "",
        subkitDate: "",
        totalSubkits: log.subkits ? log.subkits.length : 0,
        createdAt: log.createdAt,
        updatedAt: log.updatedAt,
      });

      // Add subkit entries if present
      if (log.subkits && log.subkits.length > 0) {
        log.subkits.forEach((subkit) => {
          processedRecords.push({
            type: "SubKit",
            parentName: log.parentName || log.parentId?.name || "N/A",
            parentQty: log.parentQty || 0,
            subkitName: `  └─ ${subkit.subkitName || subkit.subkitId?.name || "N/A"}`,
            subkitQty: subkit.qty || 0,
            subkitDate: subkit.date,
            totalSubkits: "",
            createdAt: log.createdAt,
            updatedAt: log.updatedAt,
          });
        });
      }
    });

    // ✅ Handle case where no records found
    if (processedRecords.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No demand log records found",
      });
    }

    // ✅ Create Excel workbook
    const ExcelJS = require("exceljs");
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Kit Demand Logs");

    // Define columns
    worksheet.columns = [
      { header: "Type", key: "type", width: 10 },
      { header: "Parent Kit Name", key: "parentName", width: 30 },
      { header: "Parent Qty", key: "parentQty", width: 12 },
      { header: "SubKit Name", key: "subkitName", width: 35 },
      { header: "SubKit Qty", key: "subkitQty", width: 12 },
      { header: "SubKit Date", key: "subkitDate", width: 18 },
      { header: "Total SubKits", key: "totalSubkits", width: 15 },
      { header: "Created At", key: "createdAt", width: 18 },
      { header: "Updated At", key: "updatedAt", width: 18 },
    ];

    // ✅ Add rows with formatted data
    processedRecords.forEach((record) => {
      const row = worksheet.addRow({
        type: record.type,
        parentName: record.parentName,
        parentQty: record.parentQty,
        subkitName: record.subkitName,
        subkitQty: record.subkitQty,
        subkitDate: formatDateIST(record.subkitDate),
        totalSubkits: record.totalSubkits,
        createdAt: formatDateIST(record.createdAt),
        updatedAt: formatDateIST(record.updatedAt),
      });

      // Style Kit rows (bold)
      if (record.type === "Kit") {
        row.font = { bold: true };
        row.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFE8F4F8" }, // Light blue background for kits
        };
      }
    });

    // ✅ Style the header row
    worksheet.getRow(1).font = {
      bold: true,
      size: 12,
      color: { argb: "FFFFFFFF" },
    };
    worksheet.getRow(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF4472C4" }, // Dark blue
    };

    // ✅ Freeze header row
    worksheet.views = [{ state: "frozen", xSplit: 0, ySplit: 1 }];

    // ✅ Set response headers for Excel download
    const safeStartDate = START.toISOString().split("T")[0];
    const safeEndDate = END.toISOString().split("T")[0];
    const filename = `Kit_Demand_Logs_${safeStartDate}_to_${safeEndDate}.xlsx`;

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

    // ✅ Write to response stream
    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error("Export Kit Demand Logs Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to export kit demand logs",
      error: error.message,
    });
  }
};

// ✅ Helper function to format dates in IST
function formatDateIST(date) {
  if (!date) return "N/A";

  try {
    const d = new Date(date);
    if (isNaN(d)) return "N/A";

    // Convert to IST (UTC+5:30)
    const istOffset = 5.5 * 60 * 60 * 1000;
    const istDate = new Date(d.getTime() + istOffset);

    return istDate.toISOString().replace("T", " ").substring(0, 19);
  } catch (error) {
    return "N/A";
  }
}

/**
 * 📦 Export Distributed Kits by Session Year and Kit ID
 * Fetches all students in a session year who have been assigned a specific kit
 * and exports the distribution details to Excel
 *
 * @route GET /api/kit/export-distributed-kits
 * @query sessionYear - Session year (required)
 * @query kitId - Kit ID to filter (required)
 * @returns Excel file download with distributed kit details
 */
exports.exportDistributedKitsBySessionAndKitId = async (req, res) => {
  try {
    const { sessionYear, kitId } = req.query;

    // ✅ Validate inputs
    if (!sessionYear) {
      return res.status(400).json({
        success: false,
        message: "sessionYear is required",
      });
    }

    if (!kitId) {
      return res.status(400).json({
        success: false,
        message: "kitId is required",
      });
    }

    // ✅ Validate kitId format
    if (!mongoose.Types.ObjectId.isValid(kitId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid kitId format",
      });
    }

    // ✅ Fetch students with the specific kit in the given session year
    const students = await Student.find({
      sessionYear: sessionYear,
      "kits._id": kitId,
    })
      .select("name rollNo mobileNumber course batch kits")
      .populate({
        path: "kits._id",
        select: "name description totalQty",
      })
      .populate({
        path: "kits.SUBKITS._id",
        select: "name totalQty",
      })
      .lean();

    if (!students || students.length === 0) {
      return res.status(404).json({
        success: false,
        message: `No students found in session ${sessionYear} with kit ID ${kitId}`,
      });
    }

    // ✅ Process records and flatten for Excel
    const processedRecords = [];

    students.forEach((student) => {
      // Find the specific kit in the student's kits array
      const targetKit = student.kits.find(
        (k) => k._id && k._id._id.toString() === kitId.toString(),
      );

      if (!targetKit) return; // Skip if kit not found (shouldn't happen due to query)

      // Add main kit entry
      processedRecords.push({
        studentName: student.name || "N/A",
        rollNo: student.rollNo || "N/A",
        mobile: student.mobileNumber || "N/A",
        course: student.course || "N/A",
        batch: student.batch || "N/A",
        type: "Kit",
        kitName: targetKit._id?.name || "N/A",
        kitQty: targetKit.qty || 0,
        kitDate: targetKit.date,
        subKitName: "",
        subKitQty: "",
        subKitDate: "",
      });

      // Add subkit entries if present
      if (targetKit.SUBKITS && targetKit.SUBKITS.length > 0) {
        targetKit.SUBKITS.forEach((subKit) => {
          processedRecords.push({
            studentName: student.name || "N/A",
            rollNo: student.rollNo || "N/A",
            mobile: student.mobileNumber || "N/A",
            course: student.course || "N/A",
            batch: student.batch || "N/A",
            type: "SubKit",
            kitName: targetKit._id?.name || "N/A",
            kitQty: targetKit.qty || 0,
            kitDate: targetKit.date,
            subKitName: `${subKit._id?.name?.toUpperCase() || "N/A"}`,
            subKitQty: subKit.qty || 0,
            subKitDate: subKit.date,
            distributedBy: subKit?.distributedBy || "N/A",
          });
        });
      }
    });

    // ✅ Handle case where no records found
    if (processedRecords.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No distribution records found",
      });
    }

    // ✅ Create Excel workbook
    const ExcelJS = require("exceljs");
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Distributed Kits");

    // Define columns
    worksheet.columns = [
      { header: "Roll No", key: "rollNo", width: 12 },
      { header: "Student Name", key: "studentName", width: 25 },
      // { header: "Mobile", key: "mobile", width: 15 },
      { header: "Course", key: "course", width: 15 },
      { header: "Batch", key: "batch", width: 12 },
      // { header: "Type", key: "type", width: 10 },
      { header: "Kit Name", key: "kitName", width: 25 },
      { header: "Kit Qty", key: "kitQty", width: 10 },
      { header: "Kit Date", key: "kitDate", width: 18 },
      { header: "SubKit Name", key: "subKitName", width: 30 },
      { header: "SubKit Qty", key: "subKitQty", width: 12 },
      { header: "SubKit Date", key: "subKitDate", width: 12 },
      { header: "Distributed By", key: "distributedBy", width: 30 },
    ];

    // ✅ Add rows with formatted data
    processedRecords.forEach((record) => {
      const row = worksheet.addRow({
        rollNo: record.rollNo,
        studentName: record.studentName,
        course: record.course,
        batch: record.batch,
        kitName: record.kitName,
        kitQty: record.kitQty,
        kitDate: new Date(record.kitDate).toDateString(),
        subKitName: record.subKitName,
        subKitQty: record.subKitQty,
        subKitDate: new Date(record.subKitDate).toDateString(),
        distributedBy: record.distributedBy,
      });

      // Style Kit rows (bold)
      if (record.type === "Kit") {
        row.font = { bold: true };
        row.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFE8F4F8" }, // Light blue background for kits
        };
      }
    });

    // ✅ Style the header row
    worksheet.getRow(1).font = {
      bold: true,
      size: 12,
      color: { argb: "FFFFFFFF" },
    };
    worksheet.getRow(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF4472C4" }, // Dark blue
    };

    // ✅ Freeze header row
    worksheet.views = [{ state: "frozen", xSplit: 0, ySplit: 1 }];

    // ✅ Set response headers for Excel download
    const timestamp = new Date().toISOString().split("T")[0];
    const filename = `Distributed_Kits_${sessionYear}_${timestamp}.xlsx`;

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

    // ✅ Write to response stream
    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error("Export Distributed Kits Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to export distributed kits",
      error: error.message,
    });
  }
};

exports.fixInvalidKitAssignments = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const {
      batchName,
      parentKitId,
      invalidChildKit,
      correctChildKit,
      updateCount,
    } = req.body;

    if (
      !batchName ||
      !parentKitId ||
      !invalidChildKit ||
      !correctChildKit ||
      !updateCount
    ) {
      throw new Error("Please send all required fields");
    }

    // 1️⃣ Get LIMITED roll numbers
    const students = await Student.aggregate(
      [
        {
          $match: {
            batch: batchName.trim().toUpperCase(),
          },
        },
        { $unwind: "$kits" },
        {
          $match: {
            "kits._id": new mongoose.Types.ObjectId(parentKitId),
          },
        },
        { $unwind: "$kits.SUBKITS" },
        {
          $match: {
            "kits.SUBKITS._id": new mongoose.Types.ObjectId(invalidChildKit),
          },
        },
        { $group: { _id: "$rollNo" } },
        { $limit: Number(updateCount) },
        { $project: { _id: 0, rollNo: "$_id" } },
      ],
      { session },
    );

    if (!students.length) {
      throw new Error("No students found");
    }

    const rollNos = students.map((s) => s.rollNo);

    // 2️⃣ Update ONLY those roll numbers
    const result = await Student.updateMany(
      {
        rollNo: { $in: rollNos },
        "kits._id": parentKitId,
        "kits.SUBKITS._id": invalidChildKit,
      },
      {
        $set: {
          "kits.$[kit].SUBKITS.$[subkit]._id": correctChildKit,
        },
      },
      {
        arrayFilters: [
          { "kit._id": parentKitId },
          { "subkit._id": invalidChildKit },
        ],
        session,
      },
    );

    await session.commitTransaction();

    return res.status(200).json({
      success: true,
      updatedCount: result.modifiedCount,
      rollNos,
      message: "Invalid kit assignments fixed (limited)",
    });
  } catch (error) {
    await session.abortTransaction();
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  } finally {
    session.endSession();
  }
};

// Export distributed kits/subkits by batch and session year
exports.exportDistributedKitsByBatch = async (req, res) => {
  try {
    const { sessionYear, batchName } = req.query;

    // console.log("sessionYear", sessionYear);
    // console.log("batchName", batchName);
    // Validate required parameters
    if (!sessionYear || !batchName) {
      return res.status(400).json({
        success: false,
        message: "sessionYear and batchName are required query parameters",
      });
    }

    // Fetch ALL students from the specified batch and session year (with or without kits)

    const students = await Student.find({
      batch: batchName.trim().toUpperCase(),
      sessionYear: sessionYear.trim().toLowerCase(),
      kits: { $exists: true, $not: { $size: 0 } },
    })
      .select("name rollNo batch sessionYear course email kits")
      .populate({
        path: "kits._id",
        select: "name description totalQty isModule targetCourse",
      })
      .populate({
        path: "kits.SUBKITS._id",
        select: "name totalQty",
      })
      .lean({ virtuals: true });

    // console.dir(students);
    // console.dir(students, { depth: null });

    if (!students || students.length === 0) {
      return res.status(404).json({
        success: false,
        message: `No students found for batch "${batchName}" in session year "${sessionYear}"`,
      });
    }

    // Build distribution records
    const distributionRecords = [];

    students.forEach((student) => {
      if (student.kits && student.kits.length > 0) {
        // Student has kits - add each kit and its subkits
        student.kits.forEach((kit) => {
          distributionRecords.push({
            rollNo: student.rollNo || "N/A",
            studentName: student.name || "N/A",
            email: student.email || "N/A",
            course: student.course || "N/A",
            batch: student.batch || "N/A",
            sessionYear: student.sessionYear || "N/A",
            type: "Kit",
            itemName: kit._id.name || "N/A",
            description: kit._id.description || "N/A",
            itemType: "Main Kit",
            targetCourse: kit._id.targetCourse || "N/A",
            isModule: kit._id.isModule ? "Yes" : "No",
            distribution: kit._id.distribution || 0,
            totalQty: kit.qty || 0,
            date: kit.date || 0,
          });

          // Add subkits if they exist
          if (kit.SUBKITS && kit.SUBKITS.length > 0) {
            kit.SUBKITS.forEach((subkit) => {
              distributionRecords.push({
                rollNo: student.rollNo || "N/A",
                studentName: student.name || "N/A",
                email: student.email || "N/A",
                course: student.course || "N/A",
                batch: student.batch || "N/A",
                sessionYear: student.sessionYear || "N/A",
                type: "SubKit",
                itemName: `  └─ ${subkit._id.name || "N/A"}`,
                description: "",
                itemType: "SubKit",
                targetCourse: "",
                isModule: "",
                distribution: "",
                totalQty: subkit.qty || 0,
                date: subkit.date || 0,
              });
            });
          }
        });
      } else {
        // Student has NO kits - add a single row indicating no kit assigned
        distributionRecords.push({
          rollNo: student.rollNo || "N/A",
          studentName: student.name || "N/A",
          email: student.email || "N/A",
          course: student.course || "N/A",
          batch: student.batch || "N/A",
          sessionYear: student.sessionYear || "N/A",
          type: "No Kit",
          itemName: "No Kit Assigned",
          description: "",
          itemType: "",
          targetCourse: "",
          isModule: "",
          distribution: "",
          totalQty: "",
          date: "",
        });
      }
    });

    // Create Excel workbook
    const ExcelJS = require("exceljs");
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Distributed Kits");

    // Define columns (removed Mobile Number)
    worksheet.columns = [
      { header: "Roll No", key: "rollNo", width: 12 },
      { header: "Student Name", key: "studentName", width: 25 },
      // { header: "Email", key: "email", width: 25 },
      { header: "Course", key: "course", width: 15 },
      { header: "Batch", key: "batch", width: 15 },
      { header: "Session Year", key: "sessionYear", width: 15 },
      { header: "Type", key: "type", width: 10 },
      { header: "Item Name", key: "itemName", width: 35 },
      // { header: "Description", key: "description", width: 30 },
      // { header: "Item Type", key: "itemType", width: 12 },
      // { header: "Target Course", key: "targetCourse", width: 15 },
      // { header: "Is Module", key: "isModule", width: 12 },
      // { header: "Distribution", key: "distribution", width: 12 },
      { header: "Total Qty", key: "totalQty", width: 12 },
      { header: "Date", key: "date", width: 12 },
    ];

    // Add rows with formatted data
    distributionRecords.forEach((record) => {
      const row = worksheet.addRow({
        rollNo: record.rollNo,
        studentName: record.studentName,
        // email: record.email,
        course: record.course,
        batch: record.batch,
        sessionYear: record.sessionYear,
        type: record.type,
        itemName: record.itemName,
        // description: record.description,
        // itemType: record.itemType,
        // targetCourse: record.targetCourse,
        // isModule: record.isModule,
        // distribution: record.distribution,
        totalQty: record.totalQty,
        totalQty: record.totalQty,
        date: record.date ? new Date(record.date).toDateString() : "N/A",
      });

      // Style kit rows (bold with light blue background)
      if (record.type === "Kit") {
        row.font = { bold: true };
        row.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFE8F4F8" }, // Light blue background
        };
      } else if (record.type === "No Kit") {
        // Style "No Kit" rows with a light red/orange background
        row.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFFDE7E7" }, // Light red background
        };
      }
    });

    // Style the header row
    worksheet.getRow(1).font = {
      bold: true,
      size: 12,
      color: { argb: "FFFFFFFF" },
    };
    worksheet.getRow(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF4472C4" }, // Dark blue
    };

    // Freeze header row
    worksheet.views = [{ state: "frozen", xSplit: 0, ySplit: 1 }];

    // Set response headers for Excel download
    const timestamp = new Date().toISOString().split("T")[0];
    const filename = `Distributed_Kits_${batchName}_${sessionYear}_${timestamp}.xlsx`;

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

    // Write to response stream
    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error("Export Distributed Kits By Batch Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to export distributed kits",
      error: error.message,
    });
  }
};

// Delete ExtraKitAssignment by ID with optional restock
exports.deleteExtraKitAssignment = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { id } = req.params;
    const { restock } = req.query;

    // Validate ID
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid ExtraKitAssignment ID",
      });
    }

    // Find the extra kit assignment
    const assignment = await ExtraKitAssignments.findById(id).session(session);

    if (!assignment) {
      await session.abortTransaction();
      return res.status(404).json({
        success: false,
        message: "ExtraKitAssignment not found",
      });
    }

    // If restock is true, restore the kit quantities
    if (restock === "true" || restock === true) {
      if (Array.isArray(assignment.kits) && assignment.kits.length > 0) {
        for (const kitData of assignment.kits) {
          const kitId = kitData._id;

          // Handle subkits restock
          if (Array.isArray(kitData.SUBKITS) && kitData.SUBKITS.length > 0) {
            for (const subkitData of kitData.SUBKITS) {
              const subkitId = subkitData._id;
              const qty = Number(subkitData.qty || 1);

              // Add back subkit quantity
              await SubKits.updateOne(
                { _id: subkitId },
                { $inc: { totalQty: qty } },
                { session },
              );
            }

            // Calculate total quantity to restore for kit
            let totalKitQtyToRestore = 0;
            for (const subkitData of kitData.SUBKITS) {
              totalKitQtyToRestore += Number(subkitData.qty || 1);
            }

            // Add back kit quantity
            await Kit.updateOne(
              { _id: kitId },
              { $inc: { totalQty: totalKitQtyToRestore } },
              { session },
            );
          } else {
            // If no subkits, restore the kit quantity directly
            const qty = Number(kitData.qty || 1);
            await Kit.updateOne(
              { _id: kitId },
              { $inc: { totalQty: qty } },
              { session },
            );
          }
        }
      }
    }

    // Delete the extra kit assignment
    await ExtraKitAssignments.findByIdAndDelete(id, { session });

    await session.commitTransaction();

    return res.status(200).json({
      success: true,
      message:
        restock === "true" || restock === true
          ? "ExtraKitAssignment deleted and kits restocked successfully"
          : "ExtraKitAssignment deleted successfully",
    });
  } catch (err) {
    await session.abortTransaction();
    return res.status(500).json({
      success: false,
      message: "Failed to delete ExtraKitAssignment",
      error: err.message,
    });
  } finally {
    session.endSession();
  }
};

exports.getExtraKitAssignmentTotals = async (req, res) => {
  try {
    // Step 1: aggregate totals per kit and per subkit from ExtraKitAssignments
    const kitTotals = await ExtraKitAssignments.aggregate([
      { $unwind: "$kits" },
      {
        $group: {
          _id: "$kits._id",
          totalQtyDistributed: { $sum: "$kits.qty" },
          subkits: { $push: "$kits.SUBKITS" },
        },
      },
      // flatten subkit arrays
      {
        $addFields: {
          subkits: {
            $reduce: {
              input: "$subkits",
              initialValue: [],
              in: { $concatArrays: ["$$value", "$$this"] },
            },
          },
        },
      },
      { $unwind: { path: "$subkits", preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: {
            kitId: "$_id",
            subkitId: "$subkits._id",
          },
          totalQtyDistributed: { $first: "$totalQtyDistributed" },
          subkitQty: { $sum: "$subkits.qty" },
        },
      },
      {
        $group: {
          _id: "$_id.kitId",
          totalQtyDistributed: { $first: "$totalQtyDistributed" },
          subkits: {
            $push: {
              $cond: [
                { $ifNull: ["$_id.subkitId", false] },
                {
                  subkitId: "$_id.subkitId",
                  totalQtyDistributed: "$subkitQty",
                },
                "$$REMOVE",
              ],
            },
          },
        },
      },
    ]);

    // Step 2: populate kit names and subkit names
    const kitIds = kitTotals.map((k) => k._id).filter(Boolean);
    const allSubkitIds = kitTotals.flatMap((k) =>
      k.subkits.map((s) => s.subkitId).filter(Boolean),
    );

    const [kits, subkits] = await Promise.all([
      Kit.find({ _id: { $in: kitIds } }, { name: 1 }).lean(),
      SubKits.find({ _id: { $in: allSubkitIds } }, { name: 1 }).lean(),
    ]);

    const kitNameMap = Object.fromEntries(
      kits.map((k) => [k._id.toString(), k.name]),
    );
    const subkitNameMap = Object.fromEntries(
      subkits.map((s) => [s._id.toString(), s.name]),
    );

    const data = kitTotals.map((k) => ({
      kitId: k._id,
      kitName: kitNameMap[k._id?.toString()] || "Unknown",
      totalQtyDistributed: k.totalQtyDistributed,
      subkits: k.subkits.map((s) => ({
        subkitId: s.subkitId,
        subkitName: subkitNameMap[s.subkitId?.toString()] || "Unknown",
        totalQtyDistributed: s.totalQtyDistributed,
      })),
    }));

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("Error fetching extra kit assignment totals:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

exports.exportExtraKitAssignmentsByKitId = async (req, res) => {
  try {
    const { kitId } = req.params;

    if (!kitId || !mongoose.Types.ObjectId.isValid(kitId)) {
      return res.status(400).json({
        success: false,
        message: "Valid kitId param is required",
      });
    }

    const objectKitId = new mongoose.Types.ObjectId(kitId);

    // Fetch all assignments that contain this kit
    const assignments = await ExtraKitAssignments.find({
      "kits._id": objectKitId,
    })
      .populate("kits._id", "name")
      .populate("kits.SUBKITS._id", "name")
      .lean();

    if (!assignments || assignments.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No extra kit assignments found for this kit",
      });
    }

    // Collect the kit name from first match
    let kitName = "Unknown";

    const rows = [];

    assignments.forEach((assignment) => {
      assignment.kits
        .filter(
          (k) =>
            k._id?._id?.toString() === kitId || k._id?.toString() === kitId,
        )
        .forEach((kit) => {
          if (kit._id?.name) kitName = kit._id.name;

          // One row per assignment for the kit itself
          rows.push({
            assignmentDate: assignment.date
              ? new Date(assignment.date).toDateString()
              : "",
            askedBy: assignment.askedBy || "",
            reason: assignment.reason || "",
            type: "Kit",
            kitName: kit._id?.name || kitName,
            kitQty: kit.qty || 0,
            subkitName: "",
            subkitQty: "",
            createdAt: assignment.date
              ? new Date(assignment.date).toDateString()
              : "",
          });

          // One row per subkit
          if (kit.SUBKITS && kit.SUBKITS.length > 0) {
            kit.SUBKITS.forEach((subkit) => {
              rows.push({
                assignmentDate: assignment.date
                  ? new Date(assignment.date).toDateString()
                  : "",
                askedBy: assignment.askedBy || "",
                reason: assignment.reason || "",
                type: "SubKit",
                kitName: kit._id?.name || kitName,
                kitQty: kit.qty || 0,
                subkitName: `  └─ ${subkit._id?.name || "N/A"}`,
                subkitQty: subkit.qty || 0,
                createdAt: assignment.date
                  ? new Date(assignment.date).toDateString()
                  : "",
              });
            });
          }
        });
    });

    const ExcelJS = require("exceljs");
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet(`Extra Dist - ${kitName}`);

    worksheet.columns = [
      { header: "Assignment Date", key: "assignmentDate", width: 20 },
      { header: "Asked By", key: "askedBy", width: 22 },
      { header: "Reason", key: "reason", width: 32 },
      { header: "Type", key: "type", width: 10 },
      { header: "Kit Name", key: "kitName", width: 25 },
      { header: "Kit Qty", key: "kitQty", width: 10 },
      { header: "SubKit Name", key: "subkitName", width: 30 },
      { header: "SubKit Qty", key: "subkitQty", width: 12 },
      { header: "Created At", key: "createdAt", width: 20 },
    ];

    rows.forEach((record) => {
      const row = worksheet.addRow(record);
      if (record.type === "Kit") {
        row.font = { bold: true };
        row.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFE8F4F8" },
        };
      }
    });

    worksheet.getRow(1).eachCell((cell) => {
      cell.font = { bold: true, size: 12, color: { argb: "FFFFFFFF" } };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF4472C4" },
      };
    });

    worksheet.views = [{ state: "frozen", xSplit: 0, ySplit: 1 }];

    const timestamp = new Date().toISOString().split("T")[0];
    const safeKitName = kitName.replace(/[^a-zA-Z0-9_-]/g, "_");
    const filename = `Extra_Dist_${safeKitName}_${timestamp}.xlsx`;

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error("Error exporting extra kit assignments by kit id:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

exports.updateSubkitPriority = async (req, res) => {
  try {
    const subkits = await SubKits.updateMany({}, { $set: { priority: 0 } });
    res.status(200).json({
      subkits,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Updating subkit priority ",
      error: error.message,
    });
  }
};

/**
 * GET /kits/kit-log-entries
 * Query params: startDate, endDate, kitName (or "ALL"), page, limit
 *
 * Returns:
 *  - kitSummary : array of { name, totalAddedQty } for every matched kit
 *                 (only actions "add" | "add-to-set" are summed)
 *  - entries    : paginated KitLogs docs within the date range
 *  - pagination : { page, limit, total, totalPages }
 */
exports.getKitLogEntries = async (req, res) => {
  try {
    const { startDate, endDate, kitName, page = 1, limit = 20 } = req.query;

    const PAGE = Math.max(1, parseInt(page));
    const LIMIT = Math.min(100, Math.max(1, parseInt(limit)));
    const SKIP = (PAGE - 1) * LIMIT;

    // ── Date range filter ────────────────────────────────────────────────
    const dateFilter = {};
    if (startDate) {
      const start = new Date(startDate);
      if (isNaN(start)) {
        return res
          .status(400)
          .json({ success: false, message: "Invalid startDate" });
      }
      start.setHours(0, 0, 0, 0);
      dateFilter.$gte = start;
    }
    if (endDate) {
      const end = new Date(endDate);
      if (isNaN(end)) {
        return res
          .status(400)
          .json({ success: false, message: "Invalid endDate" });
      }
      end.setHours(23, 59, 59, 999);
      dateFilter.$lte = end;
    }

    // ── Name filter ──────────────────────────────────────────────────────
    const isAll = !kitName || kitName.trim().toUpperCase() === "ALL";
    const nameFilter = isAll ? {} : { name: kitName.trim().toLowerCase() };

    // ── Base match for all queries ───────────────────────────────────────
    const baseMatch = {
      ...nameFilter,
      ...(Object.keys(dateFilter).length ? { date: dateFilter } : {}),
    };

    // ── 1. Kit summary: total qty for "add" / "add-to-set" actions ───────
    const kitSummary = await KitLogs.aggregate([
      {
        $match: {
          ...nameFilter,
          action: { $in: ["add", "add-to-set"] },
        },
      },
      {
        $group: {
          _id: "$name",
          totalAddedQty: { $sum: "$totalQty" },
        },
      },
      {
        $project: {
          _id: 0,
          name: "$_id",
          totalAddedQty: 1,
        },
      },
      { $sort: { name: 1 } },
    ]);

    // ── 3. Challan data — fetch all for the date range ───────────────────
    const challanFilter = Object.keys(dateFilter).length
      ? { date: dateFilter }
      : {};

    const allChallans = await Challan.find(challanFilter)
      .populate("kit", "name")
      .populate("subkit", "name")
      .lean();

    // Map challan docs to KitLog-shaped objects so they blend into entries
    const challanEntries = allChallans.map((challan) => ({
      _id:         challan._id,
      name:        challan.kit?.name ?? "-",
      subKitName:  challan.subkit?.name ?? "-",
      totalQty:    challan.quantity,
      date:        challan.date,
      action:      "add",
      notes:       "-",
      description: "-",
      // Challan-specific extras
      challanNumber:   challan.challanNumber,
      publishingPress: challan.publishingPress ?? "-",
      dateTimeIST:     challan.dateTimeIST,
      source:          "challan",
      createdAt:       challan.createdAt,
    }));

    // Fetch all KitLog entries (unpaginated) for merging
    const allKitLogs = await KitLogs.find(baseMatch)
      .sort({ date: -1, createdAt: -1 })
      .lean();

    // Tag KitLog entries with a source flag
    const taggedKitLogs = allKitLogs.map((e) => ({ ...e, source: "kitlog" }));

    // Merge, sort by date desc, then paginate
    const merged = [...taggedKitLogs, ...challanEntries].sort(
      (a, b) => new Date(b.date) - new Date(a.date),
    );

    const mergedTotal = merged.length;
    const entries     = merged.slice(SKIP, SKIP + LIMIT);

    return res.status(200).json({
      success: true,
      kitSummary,
      entries,
      pagination: {
        page: PAGE,
        limit: LIMIT,
        total: mergedTotal,
        totalPages: Math.ceil(mergedTotal / LIMIT),
      },
    });
  } catch (error) {
    console.error("getKitLogEntries error:", error);
    return res.status(500).json({
      success: false,
      message: "Error fetching kit log entries",
      error: error.message,
    });
  }
};

/**
 * GET /kits/v2/export-kit-log-entries
 * Query params: startDate, endDate
 *
 * Downloads an Excel sheet with one row per kit containing:
 *  Kit Name | Kit Type | Kit Subject | Kit Medium
 *  | Total Stock Entry (add+add-to-set in date range)
 *  | Total Stock Left (current Kit.totalQty)
 *  | Total Stock In Set (qty of kit reserved inside KitSets)
 *  | Total Items Distributed to Students
 *  | Total Extra Distributions
 */
exports.exportKitLogEntries = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    // ── Date range filter (applied only to KitLogs stock entries) ────────
    const dateFilter = {};
    if (startDate) {
      const start = new Date(startDate);
      if (isNaN(start)) {
        return res
          .status(400)
          .json({ success: false, message: "Invalid startDate" });
      }
      start.setHours(0, 0, 0, 0);
      dateFilter.$gte = start;
    }
    if (endDate) {
      const end = new Date(endDate);
      if (isNaN(end)) {
        return res
          .status(400)
          .json({ success: false, message: "Invalid endDate" });
      }
      end.setHours(23, 59, 59, 999);
      dateFilter.$lte = end;
    }

    const kitLogMatch = {
      action: { $in: ["add"] },
      totalQty: { $gt: 1 },
      ...(Object.keys(dateFilter).length ? { date: dateFilter } : {}),
    };

    // ── 1. All kits (master list) ─────────────────────────────────────────
    const allKits = await Kit.find({}).lean();

    // ── 2. Total stock entries per kit name (KitLogs) ─────────────────────
    const stockAgg = await KitLogs.aggregate([
      { $match: kitLogMatch },
      {
        $group: {
          _id: "$name",
          totalStockEntry: { $sum: "$totalQty" },
        },
      },
    ]);
    const stockMap = {};
    stockAgg.forEach((r) => {
      stockMap[r._id] = r.totalStockEntry;
    });

    // ── 3. Total items distributed to students (per kit _id) ─────────────
    //    Each student.kits entry: { _id: kitId, qty, SUBKITS[] }
    //    For kits with subkits we sum subkit qty; otherwise we use kit qty.
    const distributionAgg = await Student.aggregate([
      { $unwind: "$kits" },
      {
        $project: {
          kitId: "$kits._id",
          kitQty: "$kits.qty",
          subkitsCount: { $size: { $ifNull: ["$kits.SUBKITS", []] } },
          subkitsQty: {
            $sum: {
              $map: {
                input: { $ifNull: ["$kits.SUBKITS", []] },
                as: "sk",
                in: "$$sk.qty",
              },
            },
          },
        },
      },
      {
        $group: {
          _id: "$kitId",
          totalDistributed: {
            $sum: {
              $cond: [{ $gt: ["$subkitsCount", 0] }, "$subkitsQty", "$kitQty"],
            },
          },
        },
      },
    ]);
    const distributionMap = {};
    distributionAgg.forEach((r) => {
      distributionMap[r?._id?.toString()] = r?.totalDistributed;
    });

    // ── 4. Total extra distributions per kit _id ──────────────────────────
    const extraAgg = await ExtraKitAssignments.aggregate([
      { $unwind: "$kits" },
      {
        $group: {
          _id: "$kits._id",
          totalExtra: { $sum: "$kits.qty" },
        },
      },
    ]);
    const extraMap = {};
    extraAgg.forEach((r) => {
      extraMap[r._id.toString()] = r.totalExtra;
    });

    // ── 5. Total qty of each kit that is reserved inside KitSets ─────────
    //    KitSet.kits[] = [{ kit: ObjectId, quantity: Number }]
    //    Sum quantity across all sets for each kit _id.
    const allSets = await KitSet.find({}).lean();
    const setStockMap = {};
    allSets.forEach((set) => {
      (set.kits || []).forEach((item) => {
        const id = item.kit?.toString();
        if (!id) return;
        setStockMap[id] = (setStockMap[id] || 0) + (item.quantity || 0);
      });
    });

    // ── 5. Challan data (filtered by same date range) ─────────────────────
    const challanFilter = Object.keys(dateFilter).length
      ? { date: dateFilter }
      : {};

    const challans = await Challan.find(challanFilter)
      .populate("kit", "name")
      .populate("subkit", "name")
      .sort({ date: -1 })
      .lean();

    // ── 6. Build Excel (single sheet) ────────────────────────────────────
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "CareerWill System";
    workbook.created = new Date();

    const sheet = workbook.addWorksheet("Kit Log & Challans");

    // Unified columns: kit summary + challan fields
    sheet.columns = [
      { header: "Kit Name", key: "kitName", width: 28 },
      { header: "Kit Type", key: "kitType", width: 16 },
      { header: "Kit Subject", key: "kitSubject", width: 18 },
      { header: "Kit Medium", key: "kitMedium", width: 20 },
      { header: "Total Stock Entry", key: "totalStockEntry", width: 20 },
      { header: "Total Stock Left", key: "totalStockLeft", width: 18 },
      { header: "Total Stock In Set", key: "totalStockInSet", width: 22 },
      { header: "Total Distributed (Students)", key: "totalDistributed", width: 28 },
      { header: "Total Extra Distributions", key: "totalExtra", width: 26 },
      { header: "Sub-Kit Name", key: "subKitName", width: 28 },
      { header: "Challan Number", key: "challanNumber", width: 20 },
      { header: "Publishing Press", key: "publishingPress", width: 25 },
      { header: "Challan Qty", key: "challanQty", width: 14 },
      { header: "Date (IST)", key: "dateTimeIST", width: 24 },
    ];

    // ── Style header row ──────────────────────────────────────────────────
    const headerRow = sheet.getRow(1);
    headerRow.height = 22;
    headerRow.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1F4E79" } };
      cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
      cell.border = {
        top: { style: "thin" },
        left: { style: "thin" },
        bottom: { style: "thin" },
        right: { style: "thin" },
      };
    });

    // ── Section A: Kit Summary rows ───────────────────────────────────────
    allKits.forEach((kit, index) => {
      const kitIdStr = kit._id.toString();
      const kitName = (kit.name || "").toLowerCase();
      const bgColor = index % 2 === 0 ? "FFFFFFFF" : "FFF5F5F5";

      const row = sheet.addRow({
        kitName: kitName,
        kitType: kit.kitType || "N/A",
        kitSubject: kit.moduleSubject || "N/A",
        kitMedium: kit.medium || "N/A",
        totalStockEntry: stockMap[kitName] || 0,
        totalStockLeft: kit.totalQty || 0,
        totalStockInSet: setStockMap[kitIdStr] || 0,
        totalDistributed: distributionMap[kitIdStr] || 0,
        totalExtra: extraMap[kitIdStr] || 0,
        subKitName: "",
        challanNumber: "",
        publishingPress: "",
        challanQty: "",
        dateTimeIST: "",
      });

      row.height = 18;
      row.eachCell((cell) => {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bgColor } };
        cell.alignment = { vertical: "middle", horizontal: "left" };
        cell.border = {
          top: { style: "thin", color: { argb: "FFD1D5DB" } },
          left: { style: "thin", color: { argb: "FFD1D5DB" } },
          bottom: { style: "thin", color: { argb: "FFD1D5DB" } },
          right: { style: "thin", color: { argb: "FFD1D5DB" } },
        };
      });
    });

    // ── Blank separator row ───────────────────────────────────────────────
    sheet.addRow({});

    // ── Challan section header row ────────────────────────────────────────
    const challanSectionRow = sheet.addRow({
      kitName: "── CHALLAN DETAILS ──",
    });
    challanSectionRow.height = 20;
    challanSectionRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      if (colNumber > sheet.columnCount) return;
      cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF2563EB" } };
      cell.alignment = { vertical: "middle", horizontal: "center" };
      cell.border = {
        top: { style: "thin" },
        left: { style: "thin" },
        bottom: { style: "thin" },
        right: { style: "thin" },
      };
    });

    // ── Section B: Challan rows ───────────────────────────────────────────
    challans.forEach((challan, index) => {
      const bgColor = index % 2 === 0 ? "FFFFFFFF" : "FFF0F4FF";

      const row = sheet.addRow({
        kitName: challan.kit?.name ?? "-",
        kitType: "",
        kitSubject: "",
        kitMedium: "",
        totalStockEntry: "",
        totalStockLeft: "",
        totalStockInSet: "",
        totalDistributed: "",
        totalExtra: "",
        subKitName: challan.subkit?.name ?? "-",
        challanNumber: challan.challanNumber ?? "-",
        publishingPress: challan.publishingPress ?? "-",
        challanQty: challan.quantity,
        dateTimeIST: challan.dateTimeIST ?? "-",
      });

      row.height = 18;
      row.eachCell((cell) => {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bgColor } };
        cell.alignment = { vertical: "middle", horizontal: "center" };
        cell.border = {
          top: { style: "thin", color: { argb: "FFD1D5DB" } },
          left: { style: "thin", color: { argb: "FFD1D5DB" } },
          bottom: { style: "thin", color: { argb: "FFD1D5DB" } },
          right: { style: "thin", color: { argb: "FFD1D5DB" } },
        };
      });
    });

    // Freeze header row
    sheet.views = [{ state: "frozen", xSplit: 0, ySplit: 1 }];

    // ── 7. Stream response ────────────────────────────────────────────────
    const dateLabel = [
      startDate ? startDate.replace(/-/g, "") : "ALL",
      endDate ? endDate.replace(/-/g, "") : "ALL",
    ].join("_");

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=KIT_LOG_ENTRIES_${dateLabel}.xlsx`,
    );

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error("exportKitLogEntries error:", error);
    return res.status(500).json({
      success: false,
      message: "Error generating kit log entries Excel",
      error: error.message,
    });
  }
};
