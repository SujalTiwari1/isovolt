import { copy } from "@/lib/copy";

// Placeholder until the home page is built in milestone 3.
export default function HomePage() {
  return (
    <section className="bg-yellow">
      <div className="mx-auto max-w-[1240px] px-6 py-16">
        <h1 className="max-w-[12em] text-[clamp(36px,4.4vw,58px)] leading-[1.06] font-extrabold tracking-[-0.02em] text-balance">
          {copy.home.title}
        </h1>
        <p className="mt-5 max-w-[32em] text-[19px]">{copy.home.intro}</p>
      </div>
    </section>
  );
}
