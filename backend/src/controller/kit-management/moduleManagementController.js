const { default: mongoose } = require("mongoose");
const Kit = require("../../models/Kit");
const KitLogs = require("../../models/KitLogs");
const SubKits = require("../../models/SubKits");
const Student = require("../../models/Student");
const KitSet = require("../../models/KitSet");
const Fee = require("../../models/Fee");

const createError = (message, code) => {
  const err = new Error(message);
  err.code = code;
  return err;
};

exports.createModule = async (req, res) => {
  try {
    const {
      name,
      description,
      totalQty,
      distribution,
      targetCourse,
      targetBatch,
      medium,
      moduleSubject,
      kitType,
    } = req.body;

    //  validations
    const NAME = name?.trim()?.toLowerCase();
    const TOTAL_QTY = Number(totalQty);
    const DISTRIBUTION = Number(distribution);
    const MODULE_SUBJECT = moduleSubject?.trim()?.toLowerCase();
    const MEDIUM = medium?.trim()?.toLowerCase();

    if (!NAME || !DISTRIBUTION || !MODULE_SUBJECT || !MEDIUM) {
      return res.status(400).json({
        success: false,
        message: `Invalid NAME/QTY/DISTRIBUTION/MODULE SUBJECT`,
      });
    }

    // course and batch validation
    if (!Array.isArray(targetCourse) || !Array.isArray(targetBatch)) {
      return res.status(400).json({
        success: false,
        message: `Invalid targetCourse/targetBatch`,
      });
    }

    if (
      ![0, 1, 2].includes(DISTRIBUTION) ||
      !["english", "hindi", "english + hindi"].includes(MEDIUM) ||
      ![
        "physics",
        "chemistry",
        "biology",
        "p+c+b",
        "p+c",
        "p+b",
        "c+b",
        "c+m",
        "common",
      ].includes(MODULE_SUBJECT)
    ) {
      return res.status(400).json({
        success: false,
        message: `Invalid DISTRIBUTION/MEDIUM/MODULE SUBJECT`,
      });
    }

    if (
      !kitType ||
      !kitType?.trim() ||
      ![
        "module",
        "t-shirt",
        "hoodie",
        "other",
        "bottle",
        "umbrella",
        "bag",
        "basic-kit",
      ].includes(kitType?.trim()?.toLowerCase())
    ) {
      return res.status(400).json({
        success: false,
        message: `Invalid kitType`,
      });
    }

    // if()

    const [isKIT, isSubKit] = await Promise.all([
      Kit.findOne({ name: NAME }),
      SubKits.findOne({ name: NAME }),
    ]);

    if (isKIT || isSubKit) {
      return res.status(400).json({
        success: false,
        message: `Kit/Subkt Already Exists with that name`,
      });
    }

    // save the kit object
    const kit = new Kit({
      name: NAME,
      description,
      totalQty: TOTAL_QTY,
      distribution: DISTRIBUTION,
      isModule: false,
      targetCourse,
      targetBatch,
      medium: MEDIUM,
      moduleSubject: MODULE_SUBJECT,
      kitType,
    });

    await kit.save();
    // const kitLog = new KitLogs({
    //   name: NAME,
    //   description: description,
    //   totalQty: TOTAL_QTY,
    //   action: "add",
    //   date: new Date(),
    //   notes: "New Module Added",
    // });
    // await kitLog.save();

    return res.status(201).json({
      success: true,
      message: "kit have been created",
      data: kit,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Creating module ",
      error: error.message,
    });
  }
};

exports.updateModule = async (req, res) => {
  try {
    const {
      distribution,
      targetCourse,
      targetBatch,
      medium,
      moduleSubject,
      kitType,
    } = req.body;
    const { id } = req.params;

    // console.log(id);

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: `invalid kit id`,
      });
    }

    //  validations
    const DISTRIBUTION = Number(distribution);
    const MODULE_SUBJECT = moduleSubject?.trim()?.toLowerCase();
    const MEDIUM = medium?.trim()?.toLowerCase();

    if (![0, 1, 2].includes(DISTRIBUTION) || !MODULE_SUBJECT || !MEDIUM) {
      return res.status(400).json({
        success: false,
        message: `Invalid DISTRIBUTION/MODULE SUBJECT/MEDIUM`,
      });
    }

    // course and batch validation
    if (!Array.isArray(targetCourse) || !Array.isArray(targetBatch)) {
      return res.status(400).json({
        success: false,
        message: `Invalid targetCourse/targetBatch`,
      });
    }

    if (
      ![0, 1, 2].includes(DISTRIBUTION) ||
      !["english", "hindi", "english + hindi"].includes(MEDIUM) ||
      ![
        "x  ",
        "chemistry",
        "biology",
        "p+c+b",
        "p+c",
        "p+b",
        "c+b",
        "c+m",
        "na",
      ].includes(MODULE_SUBJECT)
    ) {
      return res.status(400).json({
        success: false,
        message: `Invalid DISTRIBUTION/MEDIUM/MODULE SUBJECT`,
      });
    }

    if (
      !kitType ||
      !kitType?.trim() ||
      ![
        "module",
        "t-shirt",
        "hoodie",
        "other",
        "bottle",
        "umbrella",
        "bag",
        "basic-kit",
      ].includes(kitType?.trim()?.toLowerCase())
    ) {
      return res.status(400).json({
        success: false,
        message: `Invalid kitType`,
      });
    }

    // everything is ok here
    const kit = await Kit.findById(id);
    kit.distribution = DISTRIBUTION;
    kit.targetCourse = targetCourse;
    kit.targetBatch = targetBatch;
    kit.medium = MEDIUM;
    kit.kitType = kitType;
    // kit.moduleSubject
    kit.moduleSubject = MODULE_SUBJECT;
    await kit.save();

    return res.status(200).json({
      success: true,
      message: "kit Has been updated",
      data: kit,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Updating module ",
      error: error.message,
    });
  }
};

exports.updateModuleKitQty = async (req, res) => {
  try {
    const { kitId, quantity, action } = req.body;
    // const { kitId } = req.params;
    const QTY = Number(quantity);
    const ACTION = action?.trim()?.toLowerCase();

    if (!kitId || !mongoose.Types.ObjectId.isValid(kitId)) {
      return res.status(400).json({
        success: false,
        message: `invalid kit id`,
      });
    }

    if (!QTY || QTY < 0) {
      return res.status(400).json({
        success: false,
        message: `invalid quantity`,
      });
    }

    if (!actiom || !["add", "remove"].includes(ACTION)) {
      return res.status(400).json({
        success: false,
        message: `invalid action type`,
      });
    }

    const kit = await Kit.findById(kitId);
    if (!kit) {
      return res.status(400).json({
        success: false,
        message: `kit not found`,
      });
    }

    kit.totalQty = ACTION === "add" ? kit.totalQty + QTY : kit.totalQty - QTY;
    await kit.save();
    // save the log now
    const kitLog = new KitLogs({
      name: kit.name,
      description: kit.description,
      totalQty: QTY,
      action: ACTION === "add" ? "add" : "remove",
      date: new Date(),
      notes: "Module Quantity Updated",
    });
    await kitLog.save();

    return res.status(200).json({
      success: true,
      message: "Kit Quantity Updated",
      data: {
        kit,
        kitLog,
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! Updating Module Quantity ",
      error: error.message,
    });
  }
};

exports.distributeModuleToStudent = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { rollNo, distributedBy } = req.params;
    const { modules } = req.body;

    const ROLL_NO = Number(rollNo);
    if (!distributedBy) {
      throw createError("Invalid Distributed By", 400);
    }

    if (!ROLL_NO || isNaN(ROLL_NO)) {
      throw createError("Invalid Roll Number", 400);
    }

    if (!Array.isArray(modules) || modules.length === 0) {
      throw createError("Invalid Modules Array", 400);
    }

    const MODULES_IDS = [...new Set(modules.map((m) => m._id))].map((id) => {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        throw createError(`Invalid Kit ID ${id}`, 400);
      }

      return new mongoose.Types.ObjectId(id);
    });

    // fetch all the modules
    const MODULES = await Kit.find({
      _id: { $in: MODULES_IDS },
      totalQty: { $gt: 0 },
    }).session(session);

    // validate all modules are exists
    if (MODULES_IDS.length !== MODULES.length) {
      throw createError(`Some Kits Are Not Exists or Out Of Stock`, 400);
    }
    // fetch students kits and kit details
    const STUDENT = await Student.findOne({
      rollNo: ROLL_NO,
    }).session(session);
    // .populate({
    //   path: "kits",
    //   populate: {
    //     path: "subkits",
    //   },
    // })
    // .session(session);

    if (!STUDENT) {
      throw createError("Student Not Found", 400);
    }

    let NEW_ASSIGNED_MODULES = [];
    let OUT_OF_STOCK_MODULES = [];

    for (const MODULE of MODULES) {
      // check module is exists or not
      if (
        !STUDENT.kits.some(
          (kit) => kit._id.toString() === MODULE._id.toString(),
        )
      ) {
        const updatedKit = await Kit.findOneAndUpdate(
          {
            _id: MODULE._id,
            totalQty: { $gt: 0 },
          },
          {
            $inc: { totalQty: -1 },
          },
          {
            new: true,
            session,
          },
        );

        if (!updatedKit) {
          // if (!updatedKit) {
          throw createError(`Module ${MODULE?.name} is out of stock`, 400);
          // }
        } else {
          // module not exits
          const NEW_MODULE = {
            _id: MODULE._id,
            date: new Date(),
            qty: 1,
            distributedBy,
            subkits: [],
          };

          NEW_ASSIGNED_MODULES.push(NEW_MODULE);
        }
      }
    }

    STUDENT.kits.push(...NEW_ASSIGNED_MODULES);
    await STUDENT.save({ session });

    await session.commitTransaction();

    return res.status(200).json({
      message: "modules assigned",
      data: { STUDENT, OUT_OF_STOCK_MODULES, NEW_ASSIGNED_MODULES },
    });
  } catch (error) {
    // console.log(error);
    await session.abortTransaction();
    res.status(error?.code ?? 500).json({
      success: false,
      message: error?.message || "Error While! Adding Modules ",
      error: error?.message,
    });
  } finally {
    session.endSession();
  }
};

exports.createModuleKitSet = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const {
      name,
      setCode,
      targetCourse,
      targetBatch,
      medium,
      kits,
      subject,
      // itemQuantity,
    } = req.body;

    const NAME = name?.trim()?.toLowerCase();
    const SET_CODE = Number(setCode);
    const MEDIUM = medium?.trim()?.toLowerCase();
    const SUBJECT = subject?.trim()?.toLowerCase();
    // const ITEMS_QTY = Number(itemQuantity);

    //  validations NAME setCode and Medium
    if (!NAME || !SET_CODE || !MEDIUM || !SUBJECT) {
      throw createError("Invalid NAME/SET CODE/MEDIUM/ITEMS QTY/SUBJECT", 400);
    }

    if (
      !Array.isArray(targetCourse) ||
      !Array.isArray(targetBatch) ||
      !Array.isArray(kits) ||
      kits.length === 0 ||
      !["english", "hindi", "english + hindi"].includes(MEDIUM)
    ) {
      throw createError(`Invalid targetCourse/targetBatch/MEDIUM/kits`, 400);
    }

    if (
      ![
        "physics",
        "chemistry",
        "biology",
        "p+c+b",
        "p+c",
        "p+b",
        "c+b",
        "c+m",
        "common",
      ].includes(SUBJECT)
    ) {
      throw createError(`Invalid Set Subject`, 400);
    }

    // kit ids of sent kit
    const KIT_IDS = [...new Set([...kits.map((k) => k.kit)])].map((setItem) => {
      if (!mongoose.Types.ObjectId.isValid(setItem)) {
        throw createError(`Invalid Kit ID ${setItem}`, 400);
      } else {
        return new mongoose.Types.ObjectId(setItem);
      }
    });

    // count is there any kit having qty less than ITEMS_QTY
    // const kitCount = await Kit.countDocuments({
    //   _id: { $in: KIT_IDS },
    // }).session(session);

    // if (kitCount !== KIT_IDS.length) {
    //   throw createError("Some Kits Not Found", 400);
    // }

    // create a set now first validate the name or setCode
    const isNameExists = await KitSet.findOne({
      $or: [{ name: NAME }, { setCode: SET_CODE }],
    }).session(session);

    // console.log(isNameExists);

    if (isNameExists) {
      throw createError("Kit Set Name/Code Already Exists", 400);
    }

    // create set
    const kitSet = new KitSet({
      name: NAME,
      setCode: SET_CODE,
      targetCourse,
      targetBatch,
      medium: MEDIUM,
      totalDistributed: 0,
      subject: SUBJECT,
      kits: KIT_IDS.map((kit) => {
        return {
          kit: kit,
          // quantity: ITEMS_QTY,
        };
      }),
    });

    await kitSet.save({ session });
    // now update the kit quantity
    // const result = await Kit.updateMany(
    //   {
    //     _id: { $in: KIT_IDS },
    //     totalQty: { $gte: ITEMS_QTY },
    //   },
    //   {
    //     $inc: { totalQty: -ITEMS_QTY },
    //   },
    //   { session },
    // );

    // if (result.modifiedCount !== KIT_IDS.length) {
    //   throw createError("Some Kits Are Low In Stock", 400);
    // }
    // create kit log here
    // for (K_ID of KIT_IDS) {
    //   const kit = await Kit.findById(K_ID);

    //   const kitLog = await KitLogs.create(
    //     [
    //       {
    //         name: kit.name,
    //         description: `${ITEMS_QTY} - ${kit.name} Added To Set of ${NAME}`,
    //         totalQty: ITEMS_QTY,
    //         action: "add-to-set",
    //         date: new Date(),
    //         notes: "Kit Set Added",
    //       },
    //     ],
    //     { session },
    //   );

    //   // await kitLog.save({ session });
    // }

    await session.commitTransaction();
    return res.status(201).json({
      success: true,
      message: "Kit Set Created",
      data: { kitSet },
    });
  } catch (error) {
    console.log(error);
    await session.abortTransaction();
    return res.status(error?.code ?? 500).json({
      success: false,
      message: error?.message ?? "Error While! Creating Kit Set ",
      error: error?.message,
    });
  } finally {
    session.endSession();
  }
};

exports.updateSetQuantity = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { setCode, quantity } = req.body;
    const SET_CODE = Number(setCode);
    const QTY = Number(quantity);
    throw createError("Invalid Operation", 401);

    if (isNaN(SET_CODE) || isNaN(QTY) || SET_CODE <= 0 || QTY <= 0) {
      throw createError("Invalid Set Code/Quantity", 400);
    }

    await session.withTransaction(async () => {
      // check if any of the kit are less in qty
      const result = await KitSet.aggregate([
        {
          $match: {
            setCode: SET_CODE,
          },
        },
        {
          $unwind: "$kits",
        },
        {
          $lookup: {
            from: "kits",
            localField: "kits.kit",
            foreignField: "_id",
            as: "kitDetails",
          },
        },
        {
          $unwind: "$kitDetails",
        },
        {
          $match: {
            "kitDetails.totalQty": {
              $lt: QTY,
            },
          },
        },
        {
          $count: "lowStockCount",
        },
      ]).session(session);

      if (result.length > 0) {
        throw createError(
          `${result[0].lowStockCount} kits are low in stock`,
          400,
        );
      }

      const kitSet = await KitSet.findOneAndUpdate(
        {
          setCode: SET_CODE,

          // kits: {
          //   $elemMatch: {
          //     quantity: { $gt: 0 },
          //   },
          // },
        },
        {
          $inc: { "kits.$[].quantity": QTY },
        },
        {
          new: true,
          session,
        },
      ).populate("kits.kit");
      if (!kitSet) {
        throw createError("Kit Set Not Found", 400);
      }

      // reduce the parent kit qty
      for (const kit of kitSet.kits) {
        const updatedKit = await Kit.findOneAndUpdate(
          {
            _id: kit.kit._id,
            totalQty: { $gte: QTY },
          },
          {
            $inc: { totalQty: -QTY },
          },
          {
            new: true,
            session,
          },
        );

        if (!updatedKit) {
          throw createError(
            `${kit.kit.name} does not have sufficient stock`,
            400,
          );
        }
        // create kit log
        const kitLog = new KitLogs({
          name: kit.kit.name,
          description: `${QTY} - ${kit.kit.name} Added To Set of ${kitSet.name}`,
          totalQty: QTY,
          action: "add-to-set",
          date: new Date(),
          notes: "Kit Set Added",
        });
        await kitLog.save({ session });
      }
    });
    return res.status(200).json({
      success: true,
      message: "Kit Set Quantity Updated",
      // data: { kitSet },
    });
  } catch (error) {
    console.log(error);
    res.status(error?.code ?? 500).json({
      success: false,
      message: error?.message ?? "Error While!  ",
      error: error.message,
    });
  } finally {
    session.endSession();
  }
};

exports.assignSetToStudent = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { rollNo, setId, distributedBy } = req.body;
    const SET_ID = Number(setId);
    const ROLL_NO = Number(rollNo);
    if (isNaN(SET_ID) || isNaN(ROLL_NO)) {
      throw createError("Invalid Set Id/Roll No", 400);
    }

    await session.withTransaction(async () => {
      const STUDENT = await Student.findOne({
        rollNo: ROLL_NO,
      })
        .populate({
          path: "kits._id",
        })
        .populate({
          path: "kits.SUBKITS._id",
        })
        .session(session);

      if (!STUDENT) {
        throw createError("Student Not Found", 400);
      }

      // ^ Fetching the set using set  code
      const kitSet = await KitSet.findOne({
        setCode: SET_ID,
      })
        .populate("kits.kit")
        .session(session);

      //& Validate set exists or not
      if (!kitSet) {
        throw createError("Kit Set Not Found", 400);
      }

      //^ check wether this student has alredy assigned any of the kit of kitset
      const assignedKitIds = new Set(STUDENT.kits.map((k) => k._id.toString()));

      const isKitAlreadySubmitted = kitSet.kits.some((setKit) =>
        assignedKitIds.has(setKit.kit._id.toString()),
      );

      if (isKitAlreadySubmitted) {
        throw createError(
          "Student Has Been Assined Full Set/Some Kits From The Set Previouly, Please Assign Kit Manually",
          400,
        );
      }

      // check all the kits in the set have proper stock
      const items_not_in_stock = await Kit.countDocuments({
        _id: {
          $in: kitSet.kits.map((k) => k.kit._id),
        },
        totalQty: { $lt: 1 },
      });

      if (items_not_in_stock || items_not_in_stock > 0) {
        throw createError("Some items of set are out of stock", 424);
      }

      // assign kits to student
      let newKitsForStudent = [];
      //  kitSet.kits.map((setKit) => {
      //   return {
      //     _id: setKit.kit._id,
      //     qty: 1,
      //     date: new Date(),
      //     distributedBy,
      //     SUBKITS: null,
      //   };
      // });

      for (const setKit of kitSet.kits) {
        const student_new_kit_from_set = {
          _id: setKit.kit._id,
          qty: 1,
          date: new Date(),
          distributedBy,
          SUBKITS: null,
        };
        newKitsForStudent.push(student_new_kit_from_set);
        const update = await Kit.findOneAndUpdate(
          { _id: setKit.kit._id, totalQty: { $gt: 0 } },
          {
            $inc: {
              totalQty: -1,
            },
          },
          {
            session,
          },
        );
        if (!update) {
          throw createError("Some Kits Are Low In Stock", 424);
        }
      }

      STUDENT.kits.push(...newKitsForStudent);
      await KitSet.findOneAndUpdate(
        { setCode: SET_ID },
        { $inc: { totalDistributed: 1 } },
        { session },
      );

      // update the quantity of each kit in the subkit
      // const updatedKitSet = await KitSet.findOneAndUpdate(
      //   {
      //     setCode: SET_ID,
      //     kits: {
      //       $not: {
      //         $elemMatch: {
      //           quantity: { $lte: 0 },
      //         },
      //       },
      //     },
      //   },
      //   {
      //     $inc: {
      //       "kits.$[].quantity": -1,
      //     },
      //   },
      //   {
      //     new: true,
      //     session,
      //   },
      // );
      // if (!updatedKitSet) {
      //   throw createError("Some Kits Are Low In Stock", 400);
      // }

      // if (updatedKits.modifiedCount !== kitSet.kits.length) {
      //   throw createError("Some Kits Are Low In Stock", 400);
      // }
      STUDENT.formNumber = STUDENT.formNumber ?? new Date().getTime();
      await STUDENT.save({ session });

      // kitSet.kits.forEach((kitToAssign) => {
      //   const kitId = kitToAssign.kit._id;
      //   const kitQuantity = kitToAssign.quantity;
      // })
    });

    return res.status(200).json({
      success: true,
      message: "Kits Have Been Assigned To Student",
      // data:
    });

    // const { kits } = req.body;
  } catch (error) {
    console.log(error);
    res.status(error?.code ?? 500).json({
      success: false,
      message: error?.message ?? "Error While! Assiging KitSet to Student ",
      error: error.message,
    });
  }
};

// send only those kits which are freshly assigned
// if a kit which is sent is alredy exists in the students kits array then assigment will not be saved
exports.assignKitManualy = async (req, res) => {
  const session = await mongoose.startSession();
  const { rollNo, kits, distributedBy } = req.body;

  const ROLL_NUMBER = Number(rollNo);
  let UPDATED_STUDENT = null;

  if (!ROLL_NUMBER || isNaN(ROLL_NUMBER)) {
    throw createError("Invalid Roll Number", 400);
  }

  if (!Array.isArray(kits) || kits.length === 0) {
    throw createError("Invalid Kits Array", 400);
  }

  if (!distributedBy) {
    throw createError("Invalid Distributer Email", 400);
  }

  try {
    await session.withTransaction(async () => {
      // fetch the student
      const STUDENT = await Student.findOne({
        rollNo: ROLL_NUMBER,
      })
        .populate({
          path: "kits._id",
        })
        .populate({
          path: "kits.SUBKITS._id",
        })
        .session(session);

      if (!STUDENT) {
        throw createError("Student Not Found", 404);
      }

      const KIT_IDS = [...new Set(kits.map((k) => k._id))].map((id) => {
        if (!mongoose.Types.ObjectId.isValid(id)) {
          throw createError(`Invalid Kit ID ${id}`, 400);
        }

        return new mongoose.Types.ObjectId(id);
      });
      // check if these kit are out of stock or not
      const kitCount = await Kit.countDocuments({
        _id: { $in: KIT_IDS },
        totalQty: { $gt: 0 },
      }).session(session);

      if (kitCount !== KIT_IDS.length) {
        throw createError("Some Kits Are Out Of Stock", 400);
      }

      // check any of the kit is already distributed to the student or not
      const assignedKitIds = new Set(STUDENT.kits.map((k) => k._id.toString()));

      const isKitAlreadySubmitted = KIT_IDS.some((kitId) =>
        assignedKitIds.has(kitId.toString()),
      );

      if (isKitAlreadySubmitted) {
        throw createError(
          "Student Already Has One Or More Of The Selected Kits",
          400,
        );
      }

      // assign kit here
      const NEW_ASSIGNED_KITS = [];
      for (const KIT_ID of KIT_IDS) {
        const KIT = await Kit.findOneAndUpdate(
          {
            _id: KIT_ID,
            totalQty: { $gt: 0 },
          },
          {
            $inc: { totalQty: -1 },
          },
          {
            new: true,
            session,
          },
        );

        if (!KIT) {
          throw createError("Kit is out of stock", 400);
        } else {
          const NEW_KIT = {
            _id: KIT._id,
            date: new Date(),
            qty: 1,
            distributedBy,
            subkits: [],
          };

          NEW_ASSIGNED_KITS.push(NEW_KIT);
        }
      }

      STUDENT.kits.push(...NEW_ASSIGNED_KITS);
      await STUDENT.save({ session });
      UPDATED_STUDENT = await Student.findById(STUDENT._id)
        .populate({
          path: "kits",
          populate: {
            path: "subkits",
          },
        })
        .session(session);
    });

    return res.status(200).json({
      success: true,
      message: "Kit Assigned To Student",
      data: { student: UPDATED_STUDENT },
    });
  } catch (error) {
    console.log(error);
    res.status(error?.code ?? 500).json({
      success: false,
      message: error?.message ?? "Error While! Assigning Kits To Student",
      error: error.message,
    });
  } finally {
    await session.endSession();
  }
};

exports.returnKitItem = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const { rollNo, kitId } = req.body;
    const ROLL_NO = Number(rollNo);
    if (!ROLL_NO || isNaN(ROLL_NO)) {
      throw createError("Invalid Roll Number", 400);
    }

    if (!mongoose.Types.ObjectId.isValid(kitId)) {
      throw createError("Invalid Kit Id", 400);
    }
    const KIT_ID = new mongoose.Types.ObjectId(kitId);

    // check wehter the kit is assined to student
    const STUDENT = await Student.findOneAndUpdate(
      {
        rollNo: ROLL_NO,
        "kits._id": KIT_ID,
      },
      {
        $pull: {
          kits: {
            _id: KIT_ID,
          },
        },
      },
      {
        new: true,
        session,
      },
    );

    const UPDATED_KIT = await Kit.findByIdAndUpdate(
      KIT_ID,
      {
        $inc: { totalQty: 1 },
      },
      { session: session, new: true },
    );

    const kitLog = new KitLogs({
      name: UPDATED_KIT?.name,
      description: "returned the kit item",
      totalQty: 1,
      action: "return",
      date: new Date(),
      notes: `${UPDATED_KIT?.name} returned by ${rollNo} `,
    });
    await kitLog.save();

    if (!STUDENT) {
      throw createError("Student Not Found Or Kit Not Assigned", 400);
    }

    await session.commitTransaction();

    return res.status(200).json({
      success: true,
      message: "Kit Returned",
      data: STUDENT,
    });
  } catch (error) {
    console.log(error);
    await session.abortTransaction();
    res.status(error?.code ?? 500).json({
      success: false,
      message: error?.message ?? "Error While! Replacing Kit ",
      error: error.message,
    });
  } finally {
    await session.endSession();
  }
};

// controller to assign t-shirt and hoodie
exports.assignStudentTShirt = async (req, res) => {
  const session = await mongoose.startSession();
  const { tshirtId, qty, rollNo, distributedBy } = req.body;

  const ROLL_NO = Number(rollNo);
  const QUANTITY = Number(qty);
  let UPDATED_STUDENT = null;

  if (
    !ROLL_NO ||
    isNaN(ROLL_NO) ||
    !QUANTITY ||
    isNaN(QUANTITY) ||
    !mongoose.Types.ObjectId.isValid(tshirtId)
  ) {
    throw createError("Invalid Roll Number/T-Shirt Id/Quantity", 400);
  }

  if (!distributedBy) {
    throw createError("Invalid Distributer Email", 400);
  }
  try {
    await session.withTransaction(async () => {
      const STUDENT = await Student.findOne({
        rollNo: ROLL_NO,
      })
        .populate({
          path: "kits._id",
        })
        .populate({
          path: "kits.SUBKITS._id",
        })
        .session(session);

      if (!STUDENT) {
        throw createError("Student Not Found", 404);
      }

      const existingKit = STUDENT.kits.find(
        (kit) => kit?._id?._id?.toString() === tshirtId,
      );
      const prev_qty_assigned = existingKit?.qty ?? 0;
      // update the inventory
      const UPDATE_QTY =
        QUANTITY > prev_qty_assigned ? QUANTITY - prev_qty_assigned : QUANTITY;

      // check wether the kti is exists and in stock
      const KIT = await Kit.findOne({
        _id: new mongoose.Types.ObjectId(tshirtId),
        totalQty: { $gt: UPDATE_QTY },
      }).session(session);

      if (!KIT) {
        throw createError("Kit Not Found Or Out Of Stock", 400);
      }

      if (existingKit) {
        existingKit.qty = QUANTITY;
        existingKit.distributedBy = distributedBy;
        existingKit.date = new Date();
      } else {
        const KIT_OBJECT = {
          _id: KIT._id,
          date: new Date(),
          qty: QUANTITY,
          distributedBy: distributedBy,
          subkits: [],
        };
        STUDENT.kits.push(KIT_OBJECT);
      }

      // STUDENT.kits.push(KIT_OBJECT);
      await STUDENT.save({ session });
      UPDATED_STUDENT = STUDENT;

      const updated_kit = await Kit.findOneAndUpdate(
        {
          _id: KIT._id,
          totalQty: { $gt: UPDATE_QTY },
        },
        {
          $inc: { totalQty: -UPDATE_QTY },
        },
        {
          new: true,
          session,
        },
      );

      if (!updated_kit) {
        throw createError("Kit Out Of Stock", 400);
      }

      //
    });
    return res.status(200).json({
      success: true,
      message: "",
      data: { student: UPDATED_STUDENT },
    });
  } catch (error) {
    console.log(error);
    res.status(error.code ?? 500).json({
      success: false,
      message: error?.message ?? "Error While! Updating T-Shirts To Students ",
      error: error.message,
    });
  } finally {
    await session.endSession();
  }
};

// controller to update all new fields to the existing kits
exports.updateAllNewFieldsToKits = async (req, res) => {
  try {
    const kits = await Kit.updateMany(
      {},
      {
        $set: {
          // targetCourse: "achiever",
          // targetBatch: "maza-1a",
          // medium: "english",
          // moduleSubject: "na",
          // kitType: "other",
          // bg_color: "#ffffff",
          newKit: false,
        },
      },
    );

    return res.status(200).json({
      success: true,
      message: "kit updated",
      data: kits,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! updating details ",
      error: error.message,
    });
  }
};

// constroller to see kit update entries
exports.getEntryDetails = async (req, res) => {
  try {
    const { kitId, page, limit, startDate, endDate } = req.body;
    const KIT_ID = new mongoose.Types.ObjectId(kitId);
    const PAGE = Number(page);
    const LIMIT = Number(limit);
    const START_DATE = new Date(startDate);
    const END_DATE = new Date(endDate);
    if (
      !KIT_ID ||
      !mongoose.Types.ObjectId.isValid(KIT_ID) ||
      isNaN(PAGE) ||
      isNaN(LIMIT) ||
      !START_DATE ||
      !END_DATE
    ) {
      return res.status(400).json({
        success: false,
        message: `invalid query parameters`,
      });
    }

    START_DATE.setHours(0, 0, 0, 0);
    END_DATE.setHours(23, 59, 59, 999);

    const KIT = await Kit.findById(KIT_ID);

    if (!KIT) {
      return res.status(404).json({
        success: false,
        message: "No Kits Found",
      });
    }

    const KIT_LOGS = await KitLogs.find({
      name: KIT.name,
      date: {
        $gte: START_DATE,
        $lte: END_DATE,
      },
      actions: {
        $in: ["add", "remove", "add-to-set"],
      },
    })
      .skip((PAGE - 1) * LIMIT)
      .limit(LIMIT);

    return res.status(200).json({
      success: true,
      message: "details fetched",
      data: KIT_LOGS,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: error?.message ?? "Error While! Fetching Data ",
      error: error.message,
    });
  }
};

exports.getStudentAndDistributableKits = async (req, res) => {
  try {
    const { rollNo } = req.query;

    if (!rollNo) {
      return res.status(400).json({ message: "Roll number is required" });
    }

    const [student, fees] = await Promise.all([
      Student.findOne({
        rollNo: rollNo,
        status: "ACTIVE",
        batch: { $ne: "NONE" },
      }).populate("kits"),
      Fee.findOne({ studentRollNo: rollNo }),
    ]);

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    if (!fees) {
      return res.status(404).json({
        message: "Student fee details not found",
      });
    }

    const paid = Number(fees.paidAmount);
    const total = Number(fees.finalFees);

    // If paid < 50%, check green card permission
    if (paid < total * 0.5) {
      const isGreen = await GreenCards.findOne({
        rollNo: student.rollNo,
        allowedFor: "KITS",
      });

      if (!isGreen) {
        return res.status(400).json({
          message:
            "Student has paid less than 50% of fees and is not eligible for kit.",
        });
      }
    }

    // fetch kits that can be distributed to the student
    const distributable_kits = await Kit.find({
      // totalQty: { $gt: 1 },
      targetCourse: student?.course?.toLowerCase(),
      // targetBatch: student?.batch?.toUpperCase(),
      medium: { $in: [student?.medium?.toLowerCase(), "english + hindi"] },
      distributionEnabled: true,
    }).sort({ totalQty: -1 });

    return res.status(200).json({ student, distributable_kits });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      message: "Server error",
    });
  }
};

exports.getStudentAndDistributableSets = async (req, res) => {
  try {
    const { rollNo } = req.query;

    if (!rollNo) {
      return res.status(400).json({ message: "Roll number is required" });
    }

    const [student, fees] = await Promise.all([
      Student.findOne({
        rollNo: rollNo,
        status: "ACTIVE",
        batch: { $ne: "NONE" },
      }).populate("kits"),
      Fee.findOne({ studentRollNo: rollNo }),
    ]);

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    if (!fees) {
      return res.status(404).json({
        message: "Student fee details not found",
      });
    }

    const paid = Number(fees.paidAmount);
    const total = Number(fees.finalFees);

    // If paid < 50%, check green card permission
    if (paid < total * 0.5) {
      const isGreen = await GreenCards.findOne({
        rollNo: student.rollNo,
        allowedFor: "KITS",
      });

      if (!isGreen) {
        return res.status(400).json({
          message:
            "Student has paid less than 50% of fees and is not eligible for kit.",
        });
      }
    }

    // fetch kits that can be distributed to the student
    const distributable_sets = await KitSet.find({
      // totalQty: { $gt: 1 },
      targetCourse: student?.course?.toLowerCase(),
      // targetBatch: student?.batch?.toUpperCase(),
      medium: { $in: [student?.medium?.toLowerCase(), "english + hindi"] },
      enableDistribution: true,
    })
      .populate("kits.kit")
      .sort({ totalQty: -1 });

    return res.status(200).json({ student, distributable_sets });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      message: "Server error",
    });
  }
};

// controller to export excel report
