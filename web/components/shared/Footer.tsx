import Link from "next/link";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="bg-white border-t border-[#FDE68A]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-3">
            <Logo href="/" />
            <p className="text-sm text-[#6B7280] max-w-md leading-relaxed">
              School Diary is a modern student digital diary platform that
              keeps administrators, teachers, students, parents, and activity
              coordinators connected every school day.
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[#1F2937]">Navigation</h3>
            <ul className="space-y-2 text-sm text-[#6B7280]">
              <li>
                <Link href="/#top" className="hover:text-[#1F2937]">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/#how-it-works" className="hover:text-[#1F2937]">
                  How It Works
                </Link>
              </li>
              <li>
                <Link href="/#about" className="hover:text-[#1F2937]">
                  About
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-[#1F2937]">
                  Login
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-[#1F2937]">
                  Get Started
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[#1F2937]">Features</h3>
            <ul className="space-y-2 text-sm text-[#6B7280]">
              <li>
                <Link href="/#features" className="hover:text-[#1F2937]">
                  Student &amp; Class Management
                </Link>
              </li>
              <li>
                <Link href="/#features" className="hover:text-[#1F2937]">
                  Daily Digital Diary
                </Link>
              </li>
              <li>
                <Link href="/#features" className="hover:text-[#1F2937]">
                  Attendance Tracking
                </Link>
              </li>
              <li>
                <Link href="/#features" className="hover:text-[#1F2937]">
                  Homework &amp; Study Planner
                </Link>
              </li>
              <li>
                <Link href="/#features" className="hover:text-[#1F2937]">
                  Results &amp; Activities
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-amber-100 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6B7280]">
          <p>&copy; 2026 School Diary. All rights reserved.</p>
          <p>Built for connected, organized school communities.</p>
        </div>
      </div>
    </footer>
  );
}
