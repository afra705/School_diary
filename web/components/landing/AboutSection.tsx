import { CheckCircle2 } from "lucide-react";

const HIGHLIGHTS = [
  "Clear daily communication between teachers, students, and parents",
  "Strict backend role and parent-child ownership enforcement",
  "Clean, distraction-free design that works on any screen size",
];

export function AboutSection() {
  return (
    <section id="about" className="py-16 sm:py-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="rounded-3xl bg-white border border-[#FDE68A] shadow-sm p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <span className="inline-block rounded-full bg-[#FEF9C3] border border-[#FDE68A] px-3 py-1 text-xs font-semibold text-[#1F2937]">
              About School Diary
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1F2937]">
              Bridging the Classroom and Home Every Single Day
            </h2>
            <p className="text-sm sm:text-base text-[#6B7280] leading-relaxed">
              Traditional paper diaries get lost, and chat groups quickly become
              noisy. School Diary gives schools a single, structured home for
              daily class updates, attendance, leave requests, and student
              activities—so parents stay informed and teachers save time.
            </p>
          </div>

          <div className="lg:col-span-5 space-y-3 bg-[#FFFBEB] rounded-2xl border border-[#FDE68A] p-6">
            {HIGHLIGHTS.map((text) => (
              <div key={text} className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5" />
                <p className="text-sm font-medium text-[#1F2937]">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
