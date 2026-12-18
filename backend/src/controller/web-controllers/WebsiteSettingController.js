const { REDIS_CLIENT } = require("../../config/redis.config");
const { parseDate } = require("../../helper/RollNumber");
const { deleteFileFromS3Bucket } = require("../../middleware/cloudinary");
const WebsiteSetting = require("../../models/WebsiteSetting");

exports.updateBannerImages = async (req, res) => {
  try {
    const { public_id, url, action } = req.body;

    if (!public_id || !url) {
      return res.status(400).json({
        success: false,
        message: `Image Details are invalid`,
      });
    }

    if (!action) {
      return res.status(400).json({
        success: false,
        message: `action is undefiend`,
      });
    }

    let webisteSettingObject = await WebsiteSetting.findOne();

    if (!webisteSettingObject) {
      webisteSettingObject = new WebsiteSetting({
        bannerImages: [],
        cwsat: {
          currentExamDate: new Date("2025-12-28"),
          examTime: "10:00 AM",
          nextExamDate: new Date("2025-12-28"),
          formFees: 100,
        },
      });
      await webisteSettingObject.save();
    }

    const bannerImages = webisteSettingObject.bannerImages;
    // const bannerClone = structuredClone(bannerImages);

    if (action === "remove") {
      if (Array.isArray(bannerImages) && bannerImages.length > 0) {
        const newBannerImages = bannerImages.filter(
          (img) => img.public_id !== public_id,
        );
        if (newBannerImages.length !== bannerImages.length) {
          webisteSettingObject.bannerImages = newBannerImages;
          await webisteSettingObject.save();
          await deleteFileFromS3Bucket(public_id);
          return res.status(200).json({
            success: true,
            message: `Image Deleted From Bucket`,
          });
        } else {
          return res.status(400).json({
            success: false,
            message: `No Image with the public_id found`,
          });
        }
      } else {
        return res.status(400).json({
          success: false,
          message: `Banner Image Array is Empty`,
        });
      }
    } else if (action === "update") {
      if (Array.isArray(bannerImages) && bannerImages.length >= 5) {
        return res.status(400).json({
          success: false,
          message: `Unable to add new banner image, array is full?. Please delete one image to add new one`,
        });
      }

      const newImage = { public_id, url };
      bannerImages.push(newImage);
      webisteSettingObject.bannerImages = bannerImages;
      await webisteSettingObject.save();

      return res.status(200).json({
        success: true,
        message: "Image Saved",
        data: bannerImages,
      });
    } else {
      return res.status(400).json({
        success: false,
        message: `Invalid action variable`,
      });
    }
  } catch (error) {
    console.log(error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong: Unable to set banner image",
      error: error?.message || undefined,
    });
  }
};

exports.updateCWSATDetails = async (req, res) => {
  try {
    const { currentExamDate, examTime, nextExamDate, formFees } = req.body;

    if (!currentExamDate || !nextExamDate) {
      return res.status(400).json({
        success: false,
        message: `Invalid Exam Dates`,
      });
    }

    if (!examTime) {
      return res.status(400).json({
        success: false,
        message: `Invalid Exam Time`,
      });
    }

    const FORM_FEES = Number(formFees);
    const PARSED_EXAM_DATE = parseDate(currentExamDate);
    const PARSED_NEXT_EXAM_DATE = parseDate(nextExamDate);

    if (!PARSED_EXAM_DATE) {
      return res.status(400).json({
        success: false,
        message: "Invalid Exam Date",
      });
    }

    if (!PARSED_NEXT_EXAM_DATE) {
      return res.status(400).json({
        success: false,
        message: "Invalid Next Exam Date",
      });
    }

    if (isNaN(FORM_FEES)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Form Fees",
      });
    }

    let webisteSettingObject = await WebsiteSetting.findOne();

    if (!webisteSettingObject) {
      webisteSettingObject = new WebsiteSetting({
        bannerImages: [],
        cwsat: {
          currentExamDate: PARSED_EXAM_DATE,
          examTime: examTime,
          nextExamDate: PARSED_NEXT_EXAM_DATE,
          formFees: FORM_FEES,
        },
      });
      await webisteSettingObject.save();
      return res.status(200).json({
        success: true,
        message: "CWSAT Info Updated Successfully",
        data: webisteSettingObject,
      });
    }

    webisteSettingObject.cwsat.currentExamDate = PARSED_EXAM_DATE;
    webisteSettingObject.cwsat.nextExamDate = PARSED_NEXT_EXAM_DATE;
    webisteSettingObject.cwsat.examTime = examTime;
    webisteSettingObject.cwsat.formFees = FORM_FEES;

    await webisteSettingObject.save();

    return res.status(200).json({
      success: true,
      message: "CWSAT Info Updated Successfully",
      data: webisteSettingObject,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Something went wrong: While Updating CWSAT",
      error: error?.message || undefined,
    });
  }
};

exports.getCWSATDetails = async (req, res) => {
  try {
    const WEB_SETTINGS = await WebsiteSetting.findOne();

    if (!WEB_SETTINGS) {
      throw new Error("No Website setting object found");
    }

    // const CWSAT = WEB_SETTINGS.cwsat;

    return res.status(200).json({
      success: true,
      message: "Fetched successfully",
      data: WEB_SETTINGS.cwsat,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Something went wrong: while fetching CWSAT details",
      error: error?.message || undefined,
    });
  }
};

exports.getBannerImages = async (req, res) => {
  try {
    //  check data in redis
    const CACHE_KEY = "web_settings";
    // const WEB_SETTINGS = "web_settings"
    const WEB_SETTINGS_CACHE = await REDIS_CLIENT.get(CACHE_KEY);

    const WEB_SETTING_OBJECTS = JSON.parse(WEB_SETTINGS_CACHE);

    // console.log(WEB_SETTING_OBJECTS.bannerImages);

    if (WEB_SETTING_OBJECTS) {
      const image_obj_array = Array.isArray(WEB_SETTING_OBJECTS.bannerImages)
        ? WEB_SETTING_OBJECTS.bannerImages
        : [];
      const bannerImages = image_obj_array.map((img) => img.url);
      return res.status(200).json({
        success: true,
        message: "Fetched successfully",
        data: {
          img: bannerImages,
          settings: WEB_SETTING_OBJECTS,
          source: "redis cache",
        },
      });
    }

    const WEB_SETTINGS = await WebsiteSetting.findOne();

    if (!WEB_SETTINGS) {
      throw new Error("No Website setting object found");
    }

    const IMAGES = WEB_SETTINGS.bannerImages;

    if (!IMAGES) {
      return res.status(400).json({
        success: false,
        message: `Banner Images is undefiend`,
      });
    }

    let image_url = [];
    if (Array.isArray(IMAGES) && IMAGES.length > 0) {
      image_url = IMAGES.map((img) => img.url);
    }

    // console.log(WEB_SETTINGS);
    const CACHE_OBJECT = WEB_SETTINGS.toObject();
    // delete CACHE_OBJECT.bannerImages;

    // const CWSAT = WEB_SETTINGS.cwsat;
    await REDIS_CLIENT.set(CACHE_KEY, JSON.stringify(CACHE_OBJECT), {
      EX: 86400, // 24 hours
    });

    return res.status(200).json({
      success: true,
      message: "Fetched successfully",
      data: { img: image_url, settings: WEB_SETTINGS, source: "database" },
    });
  } catch (error) {
    console.log(error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong: while fetching CWSAT details",
      error: error?.message || undefined,
    });
  }
};

exports.updateOnlinePaymentButtonForAdmissionForm = async (req, res) => {
  try {
    const { showoOnlinePaymentButton } = req.body;
    if (showoOnlinePaymentButton === undefined) {
      return res.status(400).json({
        success: false,
        message: `showoOnlinePaymentButton is undefiend`,
      });
    }

    console.log(typeof showoOnlinePaymentButton);

    if (typeof showoOnlinePaymentButton != "boolean") {
      return res.status(400).json({
        success: false,
        message: `invalid type `,
      });
    }

    let webisteSettingObject = await WebsiteSetting.findOneAndUpdate(
      {},
      {
        $set: {
          admissionForm: {
            showoOnlinePaymentButton: true,
          },
        },
      },
      {
        upsert: true,
        new: true,
      },
    );

    // console.log(webisteSettingObject);

    if (!webisteSettingObject) {
      return res.status(404).json({
        success: false,
        message: "Website setting not found",
      });
    }

    // webisteSettingObject.admissionForm.showoOnlinePaymentButton =
    //   showoOnlinePaymentButton;

    // await webisteSettingObject.save();

    return res.status(200).json({
      success: true,
      message: "Website setting updated successfully",
      data: webisteSettingObject,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Error While! unable to update payment button status ",
      error: error.message,
    });
  }
};
