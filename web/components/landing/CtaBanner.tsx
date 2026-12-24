import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function CtaBanner() {
  return (
    <section className="py-12 sm:py-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="rounded-3xl bg-[#FACC15] border border-[#EAB308]/50 px-6 py-12 sm:px-12 text-center space-y-5 shadow-sm">
          <h2 className="text-2xl sm:text-4xl font-bold text-[#1F2937]">
            Make Every School Day Count.
          </h2>
          <p className="text-sm sm:text-base text-[#1F2937]/80 max-w-xl mx-auto">
            Join School Diary to bring clarity, accountability, and calm
            organization to your school community.
          </p>
          <div>
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-xl bg-[#1F2937] hover:bg-slate-800 text-white font-semibold px-6 py-3 text-sm transition-colors shadow-sm"
            >
              Get Started Today
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
