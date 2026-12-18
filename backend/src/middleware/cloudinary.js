const cloudinary = require("cloudinary").v2;
const streamifier = require("streamifier");
const { s3 } = require("./S3Bucket");
const { PutObjectCommand, DeleteObjectCommand } = require("@aws-sdk/client-s3");

cloudinary.config({
  cloud_name: process.env.CLOUD_NAME,
  api_key: process.env.CLOUD_API_KEY,
  api_secret: process.env.CLOUD_API_SECRET,
});

const uploadToCloudinary = (buffer) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "careerwill",
        resource_type: "image",
        transformation: [
          { width: 500, height: 500, crop: "limit" },
          { quality: "auto" },
        ],
      },
      (error, result) => {
        if (error) {
          console.error("Cloudinary upload error:", error);
          return reject(error);
        }
        resolve({
          public_id: result.public_id,
          url: result.secure_url,
        });
      },
    );

    // ✅ Pipe the buffer here — outside the callback
    streamifier.createReadStream(buffer).pipe(stream);
  });
};

const uploadFileToS3Bucket = async (buffer, fileName, mimeType) => {
  try {
    const key = `${Date.now()}-${fileName}`;

    const uploadParams = {
      Bucket: "kotacareer",
      Key: `uploads/${key}`,
      Body: buffer,
      ContentType: mimeType,
      ACL: "public-read",
    };
    await s3.send(new PutObjectCommand(uploadParams));

    const fileUrl = `https://sina2s3.appextech.net/d3f12d05926147a984a0b6ef18015eff:kotacareer/uploads/${encodeURIComponent(
      key,
    )}`;

    // console.log("✅ File uploaded successfully:", fileUrl);
    const image = {
      public_id: uploadParams.Key,
      url: fileUrl,
    };
    return image;
  } catch (error) {
    console.error("❌ Error uploading to S3:", error);
    throw error;
  }
};

const uploadDocumentFileToS3Bucket = async (
  buffer,
  fileName,
  filetype,
  emp_id,
  mimeType,
) => {
  try {
    const key = `${Date.now()}-${filetype}-${emp_id}`;

    const uploadParams = {
      Bucket: "kotacareer",
      Key: `uploads/emp_docs/${key}`,
      Body: buffer,
      ContentType: mimeType,
      ACL: "public-read",
    };
    await s3.send(new PutObjectCommand(uploadParams));

    const fileUrl = `https://sina2s3.appextech.net/d3f12d05926147a984a0b6ef18015eff:kotacareer/uploads/emp_docs/${encodeURIComponent(
      key,
    )}`;

    // console.log("✅ File uploaded successfully:", fileUrl);
    const image = {
      public_id: uploadParams.Key,
      url: fileUrl,
    };
    return image;
  } catch (error) {
    console.error("❌ Error uploading to S3:", error);
    throw error;
  }
};

const uploadPDFFileToS3Bucket = async (buffer, fileName, mimeType) => {
  try {
    const key = `${Date.now()}-pdf`;

    const uploadParams = {
      Bucket: "kotacareer",
      Key: `uploads/pdfs/${key}`,
      Body: buffer,
      ContentType: mimeType,
      ACL: "public-read",
    };
    await s3.send(new PutObjectCommand(uploadParams));

    const fileUrl = `https://sina2s3.appextech.net/d3f12d05926147a984a0b6ef18015eff:kotacareer/uploads/pdfs/${encodeURIComponent(
      key,
    )}`;

    // console.log("✅ File uploaded successfully:", fileUrl);
    const image = {
      public_id: uploadParams.Key,
      url: fileUrl,
    };
    return image;
  } catch (error) {
    console.error("❌ Error uploading to S3:", error);
    throw error;
  }
};

const deleteFileFromS3Bucket = async (public_id) => {
  try {
    if (!public_id) throw new Error("public_id (S3 Key) is required");

    const deleteParams = {
      Bucket: "kotacareer",
      Key: public_id, // e.g. "uploads/1700000000000-image.png"
    };

    await s3.send(new DeleteObjectCommand(deleteParams));
    // console.log(response);

    return { success: true, message: "File deleted successfully" };
  } catch (error) {
    console.error("❌ Error deleting from S3:", error);
    throw error;
  }
};

module.exports = {
  uploadToCloudinary,
  cloudinary,
  uploadFileToS3Bucket,
  deleteFileFromS3Bucket,
  uploadDocumentFileToS3Bucket,
  uploadPDFFileToS3Bucket,
};
