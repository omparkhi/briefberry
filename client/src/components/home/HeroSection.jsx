import { WebsiteInput } from "./WebsiteInput.jsx";
import { SocialProof } from "./SocialProof.jsx";


export function HeroSection() {
  return (
    <section className="relative z-10 mx-auto max-w-container px-5 pb-20 pt-14 text-center sm:px-gutter md:pt-20 lg:pb-28 lg:pt-[96px] mt-10">
      <h1 className="mx-auto max-w-[1080px] font-heading text-[2.25rem] leading-[1.08] tracking-[-0.03em] text-heading sm:text-[3rem]">
        Your AI sales &amp; marketing agent finds
        <br className="hidden lg:inline" />{" "}
        <span className="whitespace-nowrap text-brand">high-intent buyers</span>{" "}
        for you.
      </h1>

      <p className="mx-auto mt-6 max-w-[600px] text-body text-secondary lg:mt-5">
        Enter your website. Briefberry learns your business and helps you reach
        the right buyers at the right time across email and social.
      </p>

      <div className="mt-10 lg:mt-12">
        <WebsiteInput />
      </div>

      <SocialProof />
    </section>
  );
}

export default HeroSection;
