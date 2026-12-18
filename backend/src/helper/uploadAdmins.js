const { connectDB, closeDBConnection } = require("../config/mongoDB");
const User = require("../models/User");
// require("dotenv").config();
const admins = [];

const addAdmins = async () => {
  await connectDB(); // Ensure you have a function to connect to your database
  try {
    for (const admin of admins) {
      const existingAdmin = await User.findOne({ email: admin.email });
      if (!existingAdmin) {
        const newAdmin = new User(admin);
        await newAdmin.save();
        console.log(`Admin ${admin.username} added successfully.`);
      } else {
        console.log(`Admin with email ${admin.email} already exists.`);
      }
    }
  } catch (error) {
    console.error("Error adding admins:", error);
  } finally {
    // Ensure you close the database connection if needed
    // await closeDBConnection(); // Uncomment if you have a function to close the connection
    closeDBConnection();
    console.log("Admin upload process completed.");
    process.exit(0); // Exit the process after adding admins
  }
};

addAdmins();
