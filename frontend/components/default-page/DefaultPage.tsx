"use client ";
import React, { useState, useEffect } from "react";
import { useAppSelector } from "../redux/hooks";
import { RootState } from "../redux/store";

export default function DefaultPage() {
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const getGreeting = () => {
    const hour = currentTime.getHours();

    if (hour >= 5 && hour < 12) {
      return "Good Morning";
    } else if (hour >= 12 && hour < 17) {
      return "Good Afternoon";
    } else if (hour >= 17 && hour < 22) {
      return "Good Evening";
    } else {
      return "Good Night";
    }
  };

  const formatDate = () => {
    const options = {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    };
    return currentTime.toLocaleDateString("en-US", options as any);
  };

  const formatTime = () => {
    return currentTime.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  const USER = useAppSelector((state: RootState) => state.auth);
  // console.log(USER);

  const fixCasing = (str: string): string => {
    let fixedname = "";
    for (let word of str?.split(" ")) {
      let fixedWord = word.charAt(0).toUpperCase() + word.slice(1);
      fixedname += fixedWord + " ";
    }
    // console.log(fixedname);

    return fixedname;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-6">
      <div className="bg-white rounded-2xl shadow-2xl p-12 max-w-2xl w-full">
        <div className="text-center space-y-6">
          <div className="inline-block p-4 bg-indigo-100 rounded-full">
            <svg
              className="w-16 h-16 text-indigo-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
              />
            </svg>
          </div>

          <div>
            <h1 className="text-5xl font-bold text-gray-800 mb-2">
              {getGreeting()}!
            </h1>
            <h3 className="text-3xl font-bold text-brand-n  mb-2">
              {fixCasing(USER.username)}
            </h3>
            <p className="text-2xl text-gray-600">Welcome to Admin Panel</p>
          </div>

          <div className="pt-6 border-t border-gray-200">
            <p className="text-lg text-gray-700 font-medium">{formatDate()}</p>
            <p className="text-3xl font-mono font-bold text-indigo-600 mt-2">
              {formatTime()}
            </p>
          </div>

          <div className="pt-6">
            <p className="text-gray-500 italic">Have a productive day ahead!</p>
          </div>
        </div>
      </div>
    </div>
  );
}
