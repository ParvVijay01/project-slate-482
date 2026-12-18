"use client";
import React, { useEffect } from "react";

const NAV_ARRAY = [
  { name: "Student Info", href: "#basic-info" },
  { name: "Meta Info", href: "#meta-info" },
  { name: "Address & Contact", href: "#address-contact" },
  { name: "Batch & Status", href: "#batch-status" },
  { name: "Parent Info", href: "#parent-info" },
];

const QuickNavigations = () => {
  // Optional: smooth scroll polyfill / library
  useEffect(() => {
    const links = document.querySelectorAll('a[href^="#"]');
    links.forEach((link) =>
      link.addEventListener("click", (e) => {
        e.preventDefault();
        const target = document.querySelector(link.getAttribute("href")!);
        target?.scrollIntoView({ behavior: "smooth", block: "start" });
      })
    );
  }, []);

  return (
    <nav className="mt-4 flex justify-center border-b border-gray-200">
      <ul className="flex space-x-4">
        {NAV_ARRAY.map((navItem) => (
          <li key={navItem.href}>
            <a
              className="font-bold text-gray-500 hover:text-gray-700"
              href={navItem.href}
            >
              {navItem.name}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
};

export default QuickNavigations;
