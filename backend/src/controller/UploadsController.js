const fs = require("fs");
const path = require("path");

const UPLOADS_DIR = path.join(__dirname, "../uploads");

// GET /api/uploads/count
const getUploadsCount = async (req, res) => {
  try {
    const files = fs.readdirSync(UPLOADS_DIR);

    // Filter out any sub-directories — count only files
    const fileList = files.filter((file) => {
      const fullPath = path.join(UPLOADS_DIR, file);
      return fs.statSync(fullPath).isFile();
    });

    return res.status(200).json({
      success: true,
      message: `There are ${fileList.length} file(s) in the uploads folder.`,
      count: fileList.length,
      files: fileList,
    });
  } catch (error) {
    console.error("Error reading uploads directory:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to read uploads directory.",
      error: error.message,
    });
  }
};

// DELETE /api/uploads/delete-all
const deleteAllUploads = async (req, res) => {
  try {
    const files = fs.readdirSync(UPLOADS_DIR);

    // Filter only files (skip sub-directories)
    const fileList = files.filter((file) => {
      const fullPath = path.join(UPLOADS_DIR, file);
      return fs.statSync(fullPath).isFile();
    });

    if (fileList.length === 0) {
      return res.status(200).json({
        success: true,
        message: "No files found in the uploads folder. Nothing to delete.",
        deletedCount: 0,
      });
    }

    const errors = [];

    fileList.forEach((file) => {
      try {
        fs.unlinkSync(path.join(UPLOADS_DIR, file));
      } catch (err) {
        console.error(`Failed to delete file "${file}":`, err.message);
        errors.push({ file, error: err.message });
      }
    });

    const deletedCount = fileList.length - errors.length;

    if (errors.length > 0) {
      return res.status(207).json({
        success: false,
        message: `Deleted ${deletedCount} file(s), but failed to delete ${errors.length} file(s).`,
        deletedCount,
        failedCount: errors.length,
        errors,
      });
    }

    return res.status(200).json({
      success: true,
      message: `Successfully deleted all ${deletedCount} file(s) from the uploads folder.`,
      deletedCount,
    });
  } catch (error) {
    console.error("Error deleting uploads:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete files from uploads directory.",
      error: error.message,
    });
  }
};

module.exports = {
  getUploadsCount,
  deleteAllUploads,
};
