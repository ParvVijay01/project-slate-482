"use client";

const UnderConstruction = () => {
  return (
    <div className="min-h-screen flex flex-col justify-center items-center bg-gray-100 text-center px-4">
      <h1 className="text-4xl md:text-5xl font-bold text-gray-800 mb-4">
        🚧 Under Construction 🚧
      </h1>
      <p className="text-lg text-gray-600 mb-6">
        We’re working hard to bring you something amazing. Please check back
        soon!
      </p>
      {/* <div className="flex items-center justify-center">
        <div className="w-16 h-16 border-4 border-gray-300 border-t-blue-600 rounded-full animate-spin"></div>
      </div> */}
      <p className="mt-8 text-sm text-gray-500">
        © {new Date().getFullYear()} Careerwill Kota
      </p>
    </div>
  );
};

export default UnderConstruction;
