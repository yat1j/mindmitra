import { useApp } from "../app/AppContext";
import { tr } from "../lib/i18n";

export function AboutPage() {
  const { language } = useApp();

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <section className="pixel-card rounded-2xl p-6 sm:p-8 space-y-3">
        <h1 className="font-pixel text-2xl sm:text-3xl text-[#FDE68A]">
          {tr(language, "About MindMitra")}
        </h1>
        <p className="text-lg text-[#D8C7F2]">
          {tr(
            language,
            "MindMitra is a calm, accessible cognitive engagement platform featuring five activities: Sequence Safari, Focus Finder, Number Navigator, Word Connections, and Daily Life Planner."
          )}
        </p>
        <p className="text-base text-[#FFFDF7]">
          {tr(
            language,
            "Its adaptive engine adjusts question difficulty and topic variety gently to your own pace using your practice history, without harsh timers or clinical scoring."
          )}
        </p>
      </section>

      <section className="pixel-card rounded-2xl p-6 space-y-3">
        <h2 className="font-pixel text-lg text-[#FDE68A]">{tr(language, "How Activities & Modes Work")}</h2>
        <p className="text-base text-[#D8C7F2]">
          {tr(
            language,
            "You can choose Adaptive Practice (automatically tailored to your recent answers), Relaxed Practice (no timer), Timed Challenge (15s / 10s / 5s per-question countdowns with pause and resume), or Memory Study & Recall."
          )}
        </p>
      </section>

      <section className="pixel-card rounded-2xl p-6 space-y-3">
        <h2 className="font-pixel text-lg text-[#FDE68A]">{tr(language, "Privacy & Wellbeing")}</h2>
        <p className="text-base text-[#D8C7F2]">
          {tr(
            language,
            "MindMitra is an educational cognitive engagement platform. It is not a medical device and does not diagnose or treat medical conditions."
          )}
        </p>
      </section>
    </div>
  );
}
